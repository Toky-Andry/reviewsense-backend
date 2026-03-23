import { Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import logger from "../lib/logger";
import { addAnalysisJob } from "../jobs/analysis.job";
import { detectSource } from "../services/scraper.service";
import {
  successResponse, createdResponse,
  errorResponse, paginatedResponse,
} from "../utils/response";
import type { RequestWithUser } from "../middleware/auth.middleware";

/** GET /api/analyses */
export async function getAll(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page   = parseInt(req.query["page"]  as string ?? "1", 10);
    const limit  = parseInt(req.query["limit"] as string ?? "10", 10);
    const skip   = (page - 1) * limit;
    const source = req.query["source"] as string | undefined;
    const status = req.query["status"] as string | undefined;

    const where = {
      userId: req.user?.id ?? "",
      ...(source && { source: source as never }),
      ...(status && { status: status as never }),
    };

    const [analyses, total] = await Promise.all([
      prisma.analysis.findMany({
        where,
        skip,
        take:     limit,
        orderBy:  { createdAt: "desc" },
      }),
      prisma.analysis.count({ where }),
    ]);

    paginatedResponse(res, analyses, total, page, limit);
  } catch (err) {
    next(err);
  }
}

/** GET /api/analyses/:id */
export async function getOne(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const analysis = await prisma.analysis.findFirst({
      where:   { id: req.params["id"], userId: req.user?.id },
      include: {
        reviews: {
          take:    10,
          orderBy: { date: "desc" },
        },
      },
    });

    if (!analysis) { errorResponse(res, "Analysis not found", 404); return; }
    successResponse(res, { analysis });
  } catch (err) {
    next(err);
  }
}

/** POST /api/analyses */
export async function create(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { storeUrl, source } = req.body as { storeUrl: string; source?: string };

    const detectedSource = (source ?? detectSource(storeUrl)) as never;
    const hostname       = new URL(storeUrl).hostname.replace("www.", "");

    const analysis = await prisma.analysis.create({
      data: {
        userId:      req.user?.id ?? "",
        storeUrl,
        storeName:   hostname,
        source:      detectedSource,
        status:      "PROCESSING",
        strengths:   [],
        problems:    [],
        actions:     [],
        keywords:    [],
      },
    });

    await addAnalysisJob(analysis.id);

    logger.info("Analysis created and queued", {
      id: analysis.id, storeUrl,
    });

    createdResponse(res, { analysis }, "Analysis started successfully");
  } catch (err) {
    next(err);
  }
}

/** DELETE /api/analyses/:id */
export async function deleteAnalysis(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.analysis.findFirst({
      where: { id: req.params["id"], userId: req.user?.id },
    });

    if (!existing) { errorResponse(res, "Analysis not found", 404); return; }

    await prisma.analysis.delete({ where: { id: req.params["id"] } });
    successResponse(res, null, "Analysis deleted");
  } catch (err) {
    next(err);
  }
}

/** GET /api/analyses/:id/reviews */
export async function getReviews(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page      = parseInt(req.query["page"]      as string ?? "1", 10);
    const limit     = parseInt(req.query["limit"]     as string ?? "20", 10);
    const sentiment = req.query["sentiment"] as string | undefined;
    const skip      = (page - 1) * limit;

    const analysis = await prisma.analysis.findFirst({
      where: { id: req.params["id"], userId: req.user?.id },
    });
    if (!analysis) { errorResponse(res, "Analysis not found", 404); return; }

    const where = {
      analysisId: req.params["id"],
      ...(sentiment && { sentiment: sentiment as never }),
    };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({ where, skip, take: limit, orderBy: { date: "desc" } }),
      prisma.review.count({ where }),
    ]);

    paginatedResponse(res, reviews, total, page, limit);
  } catch (err) {
    next(err);
  }
}

/** GET /api/analyses/dashboard */
export async function getDashboard(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const userId = req.user?.id ?? "";

    const [analyses, pendingAlerts, recentAnalyses] = await Promise.all([
      prisma.analysis.findMany({ where: { userId, status: "COMPLETED" } }),
      prisma.notification.count({ where: { userId, read: false } }),
      prisma.analysis.findMany({
        where:   { userId },
        take:    5,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const totalReviews   = analyses.reduce((s, a) => s + a.totalReviews, 0);
    const positiveScore  = analyses.length > 0
      ? Math.round(analyses.reduce((s, a) => s + (a.score ?? 0), 0) / analyses.length)
      : 0;
    const totalPos = analyses.reduce((s, a) => s + a.positiveCount, 0);
    const totalNeg = analyses.reduce((s, a) => s + a.negativeCount, 0);
    const totalNeu = analyses.reduce((s, a) => s + a.neutralCount, 0);
    const total    = totalReviews || 1;

    successResponse(res, {
      totalReviews,
      totalReviewsTrend: 0,
      positiveScore,
      positiveScoreTrend: 0,
      negativeScore: Math.round((totalNeg / total) * 100),
      negativeScoreTrend: 0,
      pendingAlerts,
      sentimentDistribution: {
        positive: Math.round((totalPos / total) * 100),
        neutral:  Math.round((totalNeu / total) * 100),
        negative: Math.round((totalNeg / total) * 100),
      },
      sentimentTrends: [],
      recentAnalyses,
    });
  } catch (err) {
    next(err);
  }
}