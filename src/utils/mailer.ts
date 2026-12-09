import nodemailer from 'nodemailer';
import { env } from '../config/env';

export const transporter = nodemailer.createTransport({
  host: env.MAIL_HOST,
  port: env.MAIL_PORT,
  secure: env.MAIL_PORT === 465, // false for port 587 (TLS/STARTTLS)
  auth: env.MAIL_PASS
    ? {
        user: env.MAIL_USER,
        pass: env.MAIL_PASS,
      }
    : undefined,
});

export async function verifyMailer(): Promise<boolean> {
  if (!env.MAIL_PASS) {
    console.log('[mailer] MAIL_PASS is not set. Mailer running in mock mode.');
    return false;
  }
  try {
    await transporter.verify();
    console.log('[mailer] Brevo SMTP connection verified successfully.');
    return true;
  } catch (error) {
    console.error('[mailer] Brevo SMTP connection error:', error);
    return false;
  }
}

export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  if (!env.MAIL_PASS) {
    console.log(`[mailer] (dev mode) skip sending to=${to} subject=${subject}`);
    return;
  }

  const sender = `"SDG 7 Learn System" <${env.MAIL_FROM}>`;

  try {
    const info = await transporter.sendMail({
      from: sender,
      to,
      subject,
      html,
    });
    console.log(`[mailer] Email sent successfully to ${to} (MessageId: ${info.messageId})`);
  } catch (error) {
    const smtpError = error as NodeJS.ErrnoException & { address?: string; port?: number };
    console.error('[MAILER-ERROR][SMTP_SEND_FAILED]', {
      code: smtpError.code ?? 'UNKNOWN',
      syscall: smtpError.syscall,
      address: smtpError.address,
      port: smtpError.port ?? env.MAIL_PORT,
      message: smtpError.message,
    });
    throw error;
  }
}

export async function sendVerificationEmail(to: string, name: string, token: string): Promise<void> {
  const verificationUrl = `${env.FRONTEND_URL.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(token)}`;
  const safeName = name.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] as string);

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1e293b;">
      <h2 style="color: #047857;">Aktifkan akun SDG7Learn</h2>
      <p>Halo ${safeName},</p>
      <p>Klik tombol berikut untuk memverifikasi alamat email dan mengaktifkan akun Anda.</p>
      <p style="margin: 28px 0;"><a href="${verificationUrl}" style="background: #047857; color: #fff; padding: 12px 20px; border-radius: 8px; text-decoration: none; font-weight: bold;">Verifikasi email</a></p>
      <p style="font-size: 14px; color: #64748b;">Tautan berlaku selama 24 jam. Jika tombol tidak berfungsi, salin tautan ini ke browser:</p>
      <p style="font-size: 13px; word-break: break-all;"><a href="${verificationUrl}">${verificationUrl}</a></p>
      <p style="font-size: 13px; color: #64748b;">Jika Anda tidak membuat akun, abaikan email ini.</p>
    </div>
  `;

  await sendMail(to, 'Verifikasi email akun SDG7Learn', html);
}

export async function sendWelcomeEmail(to: string, name: string): Promise<void> {
  const subject = 'Selamat Datang di SDG7Learn!';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px;">
      <h2 style="color: #0d9488; text-align: center;">Selamat Datang di SDG7Learn, ${name}! 🌱</h2>
      <p style="font-size: 16px; color: #334155; line-height: 1.6;">Terima kasih telah bergabung bersama platform pembelajaran dan diskusi energi bersih berkelanjutan (SDG 7).</p>
      <p style="font-size: 14px; color: #64748b; text-align: center; margin-top: 30px;">Salam hangat,<br><strong>Tim Pengembang SDG7Learn</strong></p>
    </div>
  `;
  return sendMail(to, subject, html);
}
