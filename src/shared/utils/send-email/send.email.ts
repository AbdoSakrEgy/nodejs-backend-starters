import { createTransport } from 'nodemailer';
import { env } from '../../../config/env';

export async function sendEmail({ to, subject, html }: { to: string; subject: string; html: string }) {
  const user = env.SMTP_USER || env.SENDER_EMAIL;
  const pass = env.SMTP_PASS || env.GOOGLE_APP_PASSWORD;
  const host = env.SMTP_HOST || env.HOST_EMAIL || 'smtp.gmail.com';
  const port = env.SMTP_HOST ? env.SMTP_PORT : 465;
  const transport = createTransport({
    host, port, secure: port === 465,
    ...(user && pass && { auth: { user, pass } }),
  });
  try {
    const info = await transport.sendMail({
      from: { name: env.APP_NAME, address: env.SENDER_EMAIL || user }, to, subject, html,
    });
    return { isEmailSended: info.accepted.length > 0, info };
  } catch (error) { return { isEmailSended: false, err: String(error) }; }
  finally { transport.close(); }
}
