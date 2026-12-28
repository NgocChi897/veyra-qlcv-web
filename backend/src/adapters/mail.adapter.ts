import nodemailer from 'nodemailer';
import { env } from '../config/env';

export interface SendMailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendMailResult {
  delivered: boolean;
  provider: 'SMTP' | 'WEBHOOK' | 'CONSOLE_FALLBACK';
}

export function isMailWebhookConfigured(): boolean {
  return Boolean(env.MAIL_WEBHOOK_URL);
}

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
}

export async function sendMailAdapter(payload: SendMailPayload): Promise<SendMailResult> {
  if (isMailWebhookConfigured()) {
    try {
      const res = await fetch(env.MAIL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: payload.to,
          subject: payload.subject,
          text: payload.text,
          html: payload.html,
          secret: env.MAIL_WEBHOOK_SECRET || undefined
        })
      });
      if (res.ok) {
        return { delivered: true, provider: 'WEBHOOK' };
      }
      console.warn(`⚠️ Mail webhook trả về HTTP ${res.status}, chuyển sang fallback.`);
    } catch (err) {
      console.warn('⚠️ Mail webhook thất bại, chuyển sang fallback:', err);
    }
  }

  if (!isSmtpConfigured()) {
    console.info(
      `📧 [MAIL FALLBACK] To: ${payload.to} | Subject: ${payload.subject} | Body: ${payload.text}`
    );
    return { delivered: false, provider: 'CONSOLE_FALLBACK' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      connectionTimeout: 3500,
      greetingTimeout: 3500,
      socketTimeout: 4000,
      auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS
      }
    });

    await transporter.sendMail({
      from: env.SMTP_FROM,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html ?? `<p>${payload.text}</p>`
    });

    return { delivered: true, provider: 'SMTP' };
  } catch (err) {
    console.warn('⚠️ SMTP send failed, falling back to console log:', err);
    return { delivered: false, provider: 'CONSOLE_FALLBACK' };
  }
}
