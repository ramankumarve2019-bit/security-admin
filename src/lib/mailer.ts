import nodemailer from "nodemailer";

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT ?? 587);
const secure = process.env.SMTP_SECURE === "true";

export const mailer = host
  ? nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

export function getFromAddress() {
  const name = process.env.SMTP_FROM_NAME?.trim();
  const configuredEmail = process.env.SMTP_FROM_EMAIL?.trim();
  const email =
    !configuredEmail ||
    configuredEmail === "noreply@example.com"
      ? process.env.SMTP_USER
      : configuredEmail;

  if (!email) {
    throw new Error("SMTP_FROM_EMAIL or SMTP_USER must be configured");
  }

  return name ? `"${name}" <${email}>` : email;
}

export async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}) {
  if (!mailer) {
    throw new Error("SMTP_HOST is not configured");
  }

  await mailer.sendMail({
    from: getFromAddress(),
    ...options,
  });
}
