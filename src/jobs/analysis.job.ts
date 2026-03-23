import Bull from "bull";
import prisma from "../lib/prisma";
import logger from "../lib/logger";
import { scrapeReviews } from "../services/scraper.service";
import { analyzeReviews } from "../services/openai.service";
import { classifySentiment } from "../services/sentiment.service";

export interface AnalysisJobData {
  analysisId: string;
}

const analysisQueue = new Bull<AnalysisJobData>(
  "analysis-queue",
  process.env.REDIS_URL ?? "redis://localhost:6379"
);

/** Processes a single analysis job */
async function processAnalysis(job: Bull.Job<AnalysisJobData>): Promise<void> {
  const { analysisId } = job.data;
  logger.info("Processing analysis job", { analysisId });

  try {
    // 1. Find analysis in DB
    const analysis = await prisma.analysis.findUnique({
      where: { id: analysisId },
    });
    if (!analysis) throw new Error(`Analysis not found: ${analysisId}`);

    // 2. Scrape reviews
    const scraped = await scrapeReviews(analysis.storeUrl);
    logger.info("Reviews scraped", { analysisId, count: scraped.length });

    // 3. Classify sentiments
    const classified = scraped.map((r) => ({
      analysisId,
      author:    r.author,
      content:   r.content,
      rating:    r.rating,
      date:      r.date,
      sentiment: classifySentiment(r.rating),
    }));

    const positiveReviews = classified.filter((r) => r.sentiment === "POSITIVE");
    const negativeReviews = classified.filter((r) => r.sentiment === "NEGATIVE");
    const neutralReviews  = classified.filter((r) => r.sentiment === "NEUTRAL");

    // 4. OpenAI analysis
    const aiResult = await analyzeReviews(
      scraped.map((r) => ({ content: r.content, rating: r.rating }))
    );

    // 5. Update analysis in DB
    await prisma.analysis.update({
      where: { id: analysisId },
      data: {
        status:        "COMPLETED",
        score:         aiResult.overallScore,
        totalReviews:  scraped.length,
        positiveCount: positiveReviews.length,
        negativeCount: negativeReviews.length,
        neutralCount:  neutralReviews.length,
        aiSummary:     aiResult.aiSummary,
        strengths:     aiResult.strengths,
        problems:      aiResult.problems,
        actions:       aiResult.recommendedActions,
        keywords:      aiResult.topKeywords,
      },
    });

    // 6. Batch insert reviews
    await prisma.review.createMany({ data: classified });

    // 7. Check alert rules
    const negativePercent =
      scraped.length > 0
        ? (negativeReviews.length / scraped.length) * 100
        : 0;

    const alertRules = await prisma.alertRule.findMany({
      where: { userId: analysis.userId, active: true },
    });

    for (const rule of alertRules) {
      if (
        rule.type === "NEGATIVE_SPIKE" &&
        negativePercent > rule.threshold
      ) {
        await prisma.notification.create({
          data: {
            userId:  analysis.userId,
            type:    "NEGATIVE_SPIKE",
            title:   "Negative spike detected",
            message: `Negative reviews reached ${negativePercent.toFixed(1)}% — above your ${rule.threshold}% threshold.`,
            link:    `/analyses/${analysisId}`,
          },
        });
      }

      if (
        rule.type === "SCORE_DROP" &&
        aiResult.overallScore < rule.threshold
      ) {
        await prisma.notification.create({
          data: {
            userId:  analysis.userId,
            type:    "SCORE_DROP",
            title:   "Score threshold breached",
            message: `Overall score dropped to ${aiResult.overallScore}/100 — below your threshold of ${rule.threshold}.`,
            link:    `/analyses/${analysisId}`,
          },
        });
      }
    }

    logger.info("Analysis job completed", {
      analysisId,
      score: aiResult.overallScore,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("Analysis job failed", { analysisId, error: message });

    await prisma.analysis.update({
      where: { id: analysisId },
      data:  { status: "FAILED" },
    });

    throw err;
  }
}

analysisQueue.process(processAnalysis);

analysisQueue.on("failed", (job, err) => {
  logger.error("Analysis queue job failed", {
    jobId: job.id,
    error: err.message,
  });
});

/**
 * Adds a new analysis job to the Bull queue.
 */
export async function addAnalysisJob(analysisId: string): Promise<void> {
  await analysisQueue.add(
    { analysisId },
    {
      attempts: 3,
      backoff:  { type: "fixed", delay: 5000 },
    }
  );
  logger.info("Analysis job queued", { analysisId });
}