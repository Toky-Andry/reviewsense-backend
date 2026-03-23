import nodemailer from "nodemailer";
import logger from "../lib/logger";

/** Nodemailer transporter configured from environment variables */
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   ?? "smtp.gmail.com",
  port:   parseInt(process.env.SMTP_PORT ?? "587", 10),
  secure: false,
  auth: {
    user: process.env.SMTP_USER ?? "",
    pass: process.env.SMTP_PASS ?? "",
  },
});

const FROM = `"ReviewSense" <${process.env.SMTP_USER ?? "no-reply@reviewsense.com"}>`;
const FRONTEND = process.env.FRONTEND_URL ?? "http://localhost:3000";

/**
 * Sends a welcome email to a newly registered user.
 */
export async function sendWelcomeEmail(user: {
  name:  string;
  email: string;
}): Promise<void> {
  try {
    await transporter.sendMail({
      from:    FROM,
      to:      user.email,
      subject: "Welcome to ReviewSense!",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h1 style="color:#3B82F6">Welcome to ReviewSense, ${user.name}! 🎉</h1>
          <p>We're excited to have you on board.</p>
          <p>Start analyzing your store reviews and get AI-powered insights in minutes.</p>
          <a href="${FRONTEND}/onboarding"
             style="background:#3B82F6;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;margin:16px 0;font-weight:bold">
            Get Started →
          </a>
          <p style="color:#94A3B8;font-size:12px">
            ReviewSense AI — Turning reviews into growth
          </p>
        </div>`,
    });
    logger.info(`Welcome email sent to ${user.email}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Failed to send welcome email to ${user.email}`, { error: msg });
  }
}

/**
 * Sends an alert notification email to a user.
 */
export async function sendAlertEmail(
  user:          { name: string; email: string },
  alertMessage:  string
): Promise<void> {
  try {
    await transporter.sendMail({
      from:    FROM,
      to:      user.email,
      subject: "ReviewSense Alert — Action Required",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h1 style="color:#EF4444">⚠️ Alert Triggered</h1>
          <p>Hi ${user.name},</p>
          <p style="background:#fef2f2;padding:16px;border-left:4px solid #EF4444;border-radius:4px">
            ${alertMessage}
          </p>
          <a href="${FRONTEND}/notifications"
             style="background:#3B82F6;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;margin:16px 0;font-weight:bold">
            View Notifications →
          </a>
        </div>`,
    });
    logger.info(`Alert email sent to ${user.email}`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Failed to send alert email to ${user.email}`, { error: msg });
  }
}

/**
 * Sends a weekly report summary email to a user.
 */
export async function sendWeeklyReport(
  user:       { name: string; email: string },
  storeName:  string,
  score:      number
): Promise<void> {
  try {
    const scoreColor = score >= 80 ? "#10B981" : score >= 60 ? "#F59E0B" : "#EF4444";

    await transporter.sendMail({
      from:    FROM,
      to:      user.email,
      subject: "Your Weekly ReviewSense Report 📊",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto">
          <h1 style="color:#3B82F6">Weekly Report — ${storeName}</h1>
          <p>Hi ${user.name}, here's your weekly summary:</p>
          <div style="text-align:center;padding:32px;background:#f8fafc;border-radius:12px;margin:16px 0">
            <div style="font-size:56px;font-weight:bold;color:${scoreColor}">${score}</div>
            <div style="color:#94A3B8;font-size:14px;text-transform:uppercase">Overall Score /100</div>
          </div>
          <a href="${FRONTEND}/dashboard"
             style="background:#3B82F6;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;display:inline-block;margin:16px 0;font-weight:bold">
            View Full Report →
          </a>
          <p style="color:#94A3B8;font-size:12px">
            You are receiving this because you have weekly reports enabled.
          </p>
        </div>`,
    });
    logger.info(`Weekly report email sent to ${user.email}`, { storeName, score });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error(`Failed to send weekly report to ${user.email}`, { error: msg });
  }
}