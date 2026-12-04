import nodemailer, { type Transporter } from "nodemailer";

/**
 * Отправка писем через SMTP. Настройки берутся из .env (см. .env.example).
 * Если SMTP_HOST не задан — письмо не отправляется, а печатается в консоль сервера:
 * так магазин работает и локально без почтового ящика.
 */

let transporter: Transporter | null = null;

function getTransporter() {
  if (!process.env.SMTP_HOST) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
    });
  }
  return transporter;
}

export type Mail = { to: string; subject: string; html: string; text: string };

export async function sendMail(mail: Mail) {
  const t = getTransporter();
  if (!t) {
    console.info(`[mail] SMTP не налаштовано, лист не надіслано.\nКому: ${mail.to}\nТема: ${mail.subject}\n\n${mail.text}\n`);
    return;
  }
  await t.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });
}

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Адрес сайта для ссылок в письмах и платёжных callback-ах. */
export function siteUrl() {
  return (process.env.NEXTAUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}
