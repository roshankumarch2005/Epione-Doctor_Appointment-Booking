import crypto from "crypto";
import nodemailer from "nodemailer";

function buildEmailContent({
  toEmail,
  recipientName = "Patient",
  doctorName = "Epione Clinician",
  speciality = "Consultation",
  slotDate,
  slotTime,
  consultUrl,
  senderNote = "",
}) {
  const readableDate = (slotDate || "").replace(/_/g, "/");
  const subject = `Epione Video Consultation Link — ${doctorName} (${readableDate}, ${slotTime})`;

  const textBody = [
    `Hello ${recipientName},`,
    "",
    `Your Epione consultation link with ${doctorName} (${speciality}) is ready.`,
    `Schedule: ${readableDate} at ${slotTime}`,
    senderNote ? `Note: ${senderNote}` : "",
    "",
    `Join Consultation Room: ${consultUrl}`,
    "",
    "This link is scoped directly to your appointment and valid for 24 hours.",
  ]
    .filter(Boolean)
    .join("\n");

  const htmlBody = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F8FAF9; padding:24px; color:#111C1A;">
    <div style="max-width:560px; margin:0 auto; background:#FFFFFF; border:1px solid #DCE4E0; border-radius:6px; padding:28px;">
      <p style="font-family:monospace; font-size:12px; letter-spacing:0.08em; text-transform:uppercase; color:#0D5C54; margin:0 0 8px 0;">
        EPIONE HEALTH · TELECONSULTATION INVITE
      </p>
      <h2 style="margin:0 0 12px 0; font-size:21px; color:#111C1A;">
        Join your session with ${doctorName}
      </h2>
      <p style="margin:0 0 16px 0; font-size:15px; color:#455653; line-height:1.55;">
        Hello ${recipientName}, use the direct link below to enter the Epione consultation room, share reports in chat, and connect over encrypted P2P video.
      </p>
      <div style="background:#EBF4F1; border:1px solid #CFE0DA; border-radius:4px; padding:12px 14px; font-size:14px; margin-bottom:18px;">
        <strong>Clinician:</strong> ${doctorName} (${speciality})<br/>
        <strong>Slot:</strong> ${readableDate} · ${slotTime}
        ${senderNote ? `<br/><strong>Note:</strong> ${senderNote}` : ""}
      </div>
      <a href="${consultUrl}" style="display:inline-block; background:#0D5C54; color:#FFFFFF; text-decoration:none; padding:12px 22px; border-radius:4px; font-size:14px; font-weight:600;">
        Open Consultation Room →
      </a>
      <p style="margin:18px 0 0 0; font-size:12px; color:#6E7F7C; word-break:break-all;">
        Direct link (valid 24h): ${consultUrl}
      </p>
    </div>
  </div>`;

  const gmailComposeUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    toEmail || "",
  )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;

  const mailtoUrl = `mailto:${encodeURIComponent(
    toEmail || "",
  )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(textBody)}`;

  return { subject, textBody, htmlBody, gmailComposeUrl, mailtoUrl };
}

function getVercelRelayUrl() {
  if (process.env.MAIL_RELAY_URL) {
    return process.env.MAIL_RELAY_URL.trim();
  }
  const envFrontend = (process.env.FRONTEND_URL || "").trim().replace(/\/+$/, "");
  if (envFrontend.startsWith("https://")) {
    return `${envFrontend}/api/relay-email`;
  }
  return "https://epione-frontend.vercel.app/api/relay-email";
}

async function sendViaVercelRelay({ toEmail, subject, textBody, htmlBody }) {
  const smtpPass = (process.env.SMTP_PASS || "").trim();
  const signingKey = (process.env.MAIL_RELAY_SECRET || smtpPass).trim();
  if (!signingKey) {
    throw new Error("Missing SMTP_PASS/MAIL_RELAY_SECRET for HTTPS relay");
  }

  const relayUrl = getVercelRelayUrl();
  const timestamp = String(Date.now());
  const payload = `${timestamp}:send:${toEmail}:${subject}`;
  const signature = crypto
    .createHmac("sha256", signingKey)
    .update(payload)
    .digest("hex");

  const res = await fetch(relayUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-relay-timestamp": timestamp,
      "x-relay-signature": signature,
    },
    body: JSON.stringify({
      action: "send",
      toEmail,
      subject,
      textBody,
      htmlBody,
    }),
    signal: AbortSignal.timeout(12000),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.message || `Vercel relay HTTP ${res.status}`);
  }
  return data;
}

async function sendViaDirectSmtp({ toEmail, subject, textBody, htmlBody }) {
  const port = Number(process.env.SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port,
    secure: port === 465,
    connectionTimeout: 7000,
    socketTimeout: 7000,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: toEmail,
    subject,
    text: textBody,
    html: htmlBody,
  });
}

/**
 * Dispatches consultation link via Resend HTTPS API (if RESEND_API_KEY is set),
 * Render-safe Vercel HTTPS-to-Gmail relay, direct Nodemailer SMTP, or Ethereal/compose fallback.
 */
export async function sendConsultationInviteEmail(params) {
  const { subject, textBody, htmlBody, gmailComposeUrl, mailtoUrl } =
    buildEmailContent(params);

  // 1. Resend HTTPS API (works even when outbound SMTP ports 465/587 are blocked)
  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.MAIL_FROM || "Epione Health <onboarding@resend.dev>",
          to: [params.toEmail],
          subject,
          html: htmlBody,
          text: textBody,
        }),
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) {
        const data = await res.json();
        return {
          deliveryMode: "resend",
          messageId: data.id,
          previewUrl: "",
          gmailComposeUrl,
          mailtoUrl,
        };
      }
    } catch (err) {
      console.warn("Resend dispatch skipped:", err?.message || err);
    }
  }

  // 2. Gmail/SMTP credentials: prefer HTTPS Vercel relay on Render (free tier blocks ports 25/465/587),
  //    or run direct Nodemailer locally with automatic failover to HTTPS relay on timeout.
  let smtpFailureReason = "";
  const hasSmtpCreds = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

  if (hasSmtpCreds) {
    const isRenderHost =
      process.env.RENDER === "true" || Boolean(process.env.RENDER_EXTERNAL_URL);

    if (isRenderHost) {
      try {
        const relayed = await sendViaVercelRelay({
          toEmail: params.toEmail,
          subject,
          textBody,
          htmlBody,
        });
        return {
          deliveryMode: "smtp",
          transport: relayed.transport || "vercel-https-relay",
          messageId: relayed.messageId || null,
          previewUrl: "",
          gmailComposeUrl,
          mailtoUrl,
        };
      } catch (relayErr) {
        smtpFailureReason = relayErr?.message || "HTTPS SMTP relay failed";
        console.warn("Vercel HTTPS relay failed on Render:", smtpFailureReason);
      }
    } else {
      try {
        const info = await sendViaDirectSmtp({
          toEmail: params.toEmail,
          subject,
          textBody,
          htmlBody,
        });
        return {
          deliveryMode: "smtp",
          transport: "direct-smtp",
          messageId: info.messageId,
          previewUrl: "",
          gmailComposeUrl,
          mailtoUrl,
        };
      } catch (directErr) {
        smtpFailureReason = directErr?.message || "Direct SMTP failed";
        console.warn("Direct SMTP failed, retrying via Vercel HTTPS relay:", smtpFailureReason);
        try {
          const relayed = await sendViaVercelRelay({
            toEmail: params.toEmail,
            subject,
            textBody,
            htmlBody,
          });
          return {
            deliveryMode: "smtp",
            transport: relayed.transport || "vercel-https-relay",
            messageId: relayed.messageId || null,
            previewUrl: "",
            gmailComposeUrl,
            mailtoUrl,
          };
        } catch (relayErr) {
          smtpFailureReason = `${smtpFailureReason}; relay: ${relayErr?.message || "failed"}`;
        }
      }
    }

    return {
      deliveryMode: "compose-fallback",
      messageId: null,
      previewUrl: "",
      gmailComposeUrl,
      mailtoUrl,
      fallbackReason: smtpFailureReason,
    };
  }

  // 3. Dev preview fallback: Ethereal SMTP (with short timeout) or direct Gmail/Mailto compose
  try {
    const testAccount = await Promise.race([
      nodemailer.createTestAccount(),
      new Promise((_, rej) =>
        setTimeout(() => rej(new Error("Ethereal timeout")), 6000),
      ),
    ]);

    const transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      connectionTimeout: 6000,
      socketTimeout: 6000,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: `Epione Health <${testAccount.user}>`,
      to: params.toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });

    return {
      deliveryMode: "ethereal-preview",
      messageId: info.messageId,
      previewUrl: nodemailer.getTestMessageUrl(info) || "",
      gmailComposeUrl,
      mailtoUrl,
    };
  } catch (err) {
    return {
      deliveryMode: "compose-fallback",
      messageId: null,
      previewUrl: "",
      gmailComposeUrl,
      mailtoUrl,
      fallbackReason: err.message,
    };
  }
}
