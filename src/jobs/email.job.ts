import Bull from "bull";
import logger from "../lib/logger";
import {
  sendWelcomeEmail,
  sendAlertEmail,
  sendWeeklyReport,
} from "../services/email.service";

type EmailType = "welcome" | "alert" | "weekly_report";

export interface EmailJobData {
  type:   EmailType;
  userId: string;
  data: {
    name:       string;
    email:      string;
    message?:   string;
    storeName?: string;
    score?:     number;
  };
}

const emailQueue = new Bull<EmailJobData>(
  "email-queue",
  process.env.REDIS_URL ?? "redis://localhost:6379"
);

/** Processes a single email job */
async function processEmail(job: Bull.Job<EmailJobData>): Promise<void> {
  const { type, data } = job.data;

  switch (type) {
    case "welcome":
      await sendWelcomeEmail({ name: data.name, email: data.email });
      break;

    case "alert":
      await sendAlertEmail(
        { name: data.name, email: data.email },
        data.message ?? "An alert was triggered on your account."
      );
      break;

    case "weekly_report":
      await sendWeeklyReport(
        { name: data.name, email: data.email },
        data.storeName ?? "Your Store",
        data.score ?? 0
      );
      break;

    default:
      logger.warn("Unknown email job type", { type });
  }

  logger.info("Email job processed", { type, email: data.email });
}

emailQueue.process(processEmail);

emailQueue.on("failed", (job, err) => {
  logger.error("Email queue job failed", {
    jobId: job.id,
    type:  job.data.type,
    error: err.message,
  });
});

/**
 * Adds an email job to the Bull queue.
 */
export async function addEmailJob(
  type:   EmailType,
  data:   EmailJobData["data"],
  userId = ""
): Promise<void> {
  await emailQueue.add(
    { type, userId, data },
    { attempts: 3 }
  );
  logger.info("Email job queued", { type, email: data.email });
}