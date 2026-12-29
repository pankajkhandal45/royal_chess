import nodemailer from 'nodemailer';
import { env } from '../config/env';

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<boolean> {
  if (!env.smtpHost || !env.smtpUser || !env.smtpPass) {
    console.log(`[Email] SMTP not configured. Password reset link for ${to}: ${resetUrl}`);
    return false;
  }

  const transporter = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpPort === 465,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });

  await transporter.sendMail({
    from: env.smtpFrom,
    to,
    subject: 'SHATRANJ — Reset Your Royal Password',
    html: `
      <div style="background:#190604;color:#FFF0D0;padding:32px;font-family:Georgia,serif;border:2px solid #DDAA43;border-radius:12px;">
        <h1 style="color:#FFD978;margin:0 0 8px;">SHATRANJ</h1>
        <p style="color:#DDAA43;margin:0 0 24px;">Play • Think • Win</p>
        <p>We received a request to reset your royal account password. Click the button below within 1 hour:</p>
        <p style="margin:24px 0;">
          <a href="${resetUrl}" style="background:#DDAA43;color:#190604;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
            Reset Password
          </a>
        </p>
        <p style="font-size:12px;color:#b8a07a;">If you did not request this, you may safely ignore this message.</p>
      </div>
    `,
  });
  return true;
}
