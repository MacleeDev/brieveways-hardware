import "server-only";
import nodemailer from "nodemailer";

/** Sends an email via SMTP when configured; otherwise logs it (development / unconfigured). */
export async function sendMail(to: string, subject: string, text: string) {
  if (!process.env.SMTP_HOST) {
    console.info(`\n[mail:not-configured] To: ${to}\nSubject: ${subject}\n${text}\n`);
    return { delivered: false };
  }
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  try {
    await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
    return { delivered: true };
  } catch (e) {
    console.error("[mail] send failed", e);
    return { delivered: false };
  }
}
