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

/**
 * Dispatches consultation link via Resend HTTPS API (if RESEND_API_KEY is set),
 * SMTP/Gmail via Nodemailer (if SMTP_USER & SMTP_PASS are set), or Ethereal preview / compose fallback.
 */
export async function sendConsultationInviteEmail(params) {
  const { subject, textBody, htmlBody, gmailComposeUrl, mailtoUrl } =
    buildEmailContent(params);

  // 1. Resend HTTPS API (works even when outbound SMTP ports 465/587 are blocked)
  if (process.env.RESEND_API_KEY) {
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
  }

  // 2. Real SMTP via Nodemailer (Gmail App Password or custom SMTP)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      connectionTimeout: 8000,
      socketTimeout: 8000,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    const info = await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      to: params.toEmail,
      subject,
      text: textBody,
      html: htmlBody,
    });
    return {
      deliveryMode: "smtp",
      messageId: info.messageId,
      previewUrl: "",
      gmailComposeUrl,
      mailtoUrl,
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
