import crypto from "crypto";
import nodemailer from "nodemailer";

function buildRelaySignature(secret, { timestamp, action, toEmail, subject }) {
  const payload = `${timestamp}:${action}:${toEmail}:${subject}`;
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  if (a.length !== b.length || a.length === 0) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res
      .status(405)
      .json({ success: false, message: "Method Not Allowed" });
  }

  const smtpUser = (process.env.SMTP_USER || "").trim();
  const smtpPass = (process.env.SMTP_PASS || "").trim();
  const signingKey = (process.env.MAIL_RELAY_SECRET || smtpPass).trim();

  if (!smtpUser || !smtpPass || !signingKey) {
    return res.status(503).json({
      success: false,
      message: "Email relay SMTP credentials not configured on Vercel",
    });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ success: false, message: "Invalid JSON" });
    }
  }
  body = body || {};

  const action = body.action === "verify" ? "verify" : "send";
  const toEmail = typeof body.toEmail === "string" ? body.toEmail.trim() : "";
  const subject = typeof body.subject === "string" ? body.subject : "";
  const textBody = typeof body.textBody === "string" ? body.textBody : "";
  const htmlBody = typeof body.htmlBody === "string" ? body.htmlBody : "";

  const timestamp = String(req.headers["x-relay-timestamp"] || "");
  const signature = String(req.headers["x-relay-signature"] || "");
  const parsedTs = Number(timestamp);

  if (!parsedTs || Math.abs(Date.now() - parsedTs) > 120000) {
    return res.status(401).json({
      success: false,
      message: "Expired or missing relay timestamp",
    });
  }

  const expectedSig = buildRelaySignature(signingKey, {
    timestamp,
    action,
    toEmail,
    subject,
  });

  if (!safeEqualHex(signature, expectedSig)) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized email relay request",
    });
  }

  const smtpHost = (process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const smtpPort = Number(process.env.SMTP_PORT || 465);

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    connectionTimeout: 8000,
    socketTimeout: 8000,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    if (action === "verify") {
      await transporter.verify();
      return res.status(200).json({
        success: true,
        verified: true,
        host: smtpHost,
        port: smtpPort,
      });
    }

    if (!toEmail || !subject) {
      return res.status(400).json({
        success: false,
        message: "Missing recipient email or subject",
      });
    }

    const info = await transporter.sendMail({
      from: (process.env.MAIL_FROM || `Epione Health <${smtpUser}>`).trim(),
      to: toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });

    return res.status(200).json({
      success: true,
      deliveryMode: "smtp",
      transport: "vercel-https-relay",
      messageId: info.messageId,
    });
  } catch (err) {
    console.error("Vercel SMTP relay error:", err);
    return res.status(502).json({
      success: false,
      message: err?.message || "SMTP relay dispatch failed",
    });
  }
}
