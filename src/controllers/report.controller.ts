import { Response, NextFunction } from "express";
import prisma from "../lib/prisma";
import logger from "../lib/logger";
import { generatePDFBuffer } from "../services/pdf.service";
import {
  successResponse, createdResponse, errorResponse,
} from "../utils/response";
import type { RequestWithUser } from "../middleware/auth.middleware";

/** GET /api/reports */
export async function getAll(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const reports = await prisma.report.findMany({
      where:   { analysis: { userId: req.user?.id } },
      include: { analysis: { select: { storeName: true } } },
      orderBy: { createdAt: "desc" },
    });
    successResponse(res, { reports });
  } catch (err) { next(err); }
}

/** GET /api/reports/:id */
export async function getOne(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const report = await prisma.report.findFirst({
      where:   { id: req.params["id"], analysis: { userId: req.user?.id } },
      include: { analysis: true },
    });
    if (!report) { errorResponse(res, "Report not found", 404); return; }
    successResponse(res, { report });
  } catch (err) { next(err); }
}

/** POST /api/reports */
export async function generate(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { analysisId } = req.body as { analysisId: string };

    const analysis = await prisma.analysis.findFirst({
      where: { id: analysisId, userId: req.user?.id },
    });
    if (!analysis) { errorResponse(res, "Analysis not found", 404); return; }

    const now    = new Date();
    const period = `${now.toLocaleString("en-US", { month: "long" })} ${now.getFullYear()}`;

    const report = await prisma.report.create({
      data: {
        analysisId,
        title:  `${analysis.storeName} — ${period}`,
        period,
        status: "SUCCESS",
      },
    });

    logger.info("Report generated", { reportId: report.id, analysisId });
    createdResponse(res, { report }, "Report generated");
  } catch (err) { next(err); }
}

/** GET /api/reports/:id/download */
export async function download(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const report = await prisma.report.findFirst({
      where:   { id: req.params["id"], analysis: { userId: req.user?.id } },
      include: { analysis: true },
    });
    if (!report) { errorResponse(res, "Report not found", 404); return; }

    const a = report.analysis;
    const pdfBuffer = await generatePDFBuffer({
      storeName:     a.storeName,
      score:         a.score ?? 0,
      aiSummary:     a.aiSummary ?? "",
      strengths:     a.strengths,
      problems:      a.problems,
      actions:       a.actions,
      totalReviews:  a.totalReviews,
      positiveCount: a.positiveCount,
      negativeCount: a.negativeCount,
    });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename=ReviewSense-${a.storeName}.pdf`);
    res.send(pdfBuffer);
  } catch (err) { next(err); }
}

/** DELETE /api/reports/:id */
export async function deleteReport(
  req: RequestWithUser,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.report.findFirst({
      where: { id: req.params["id"], analysis: { userId: req.user?.id } },
    });
    if (!existing) { errorResponse(res, "Report not found", 404); return; }
    await prisma.report.delete({ where: { id: req.params["id"] } });
    successResponse(res, null, "Report deleted");
  } catch (err) { next(err); }
}