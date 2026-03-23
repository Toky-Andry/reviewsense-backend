import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import logger from "./lib/logger";
import { errorHandler } from "./middleware/error.middleware";
import apiRoutes from "./routes/index";

const app = express();

// ─── Security ────────────────────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin:      process.env.FRONTEND_URL ?? "http://localhost:3000",
    credentials: true,
    methods:     ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// ─── Body Parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ─── HTTP Logging ─────────────────────────────────────────────────────────────
app.use(
  morgan("combined", {
    stream: { write: (msg: string) => logger.http(msg.trim()) },
  })
);

// ─── Rate Limiting ────────────────────────────────────────────────────────────

/** Global: 100 requests per 15 minutes */
const globalLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             100,
  message:         { success: false, error: "Too many requests, try again later" },
  standardHeaders: true,
  legacyHeaders:   false,
});

/** Auth: 5 requests per 15 minutes */
const authLimiter = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             5,
  message:         { success: false, error: "Too many auth attempts, try again later" },
  standardHeaders: true,
  legacyHeaders:   false,
});

app.use(globalLimiter);
app.use("/api/auth", authLimiter);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/health", (_req: Request, res: Response) => {
  res.json({
    success:     true,
    status:      "ok",
    timestamp:   new Date().toISOString(),
    environment: process.env.NODE_ENV ?? "development",
    version:     "1.0.0",
  });
});

// ─── API Routes ───────────────────────────────────────────────────────────────
app.use("/api", apiRoutes);

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: "Route not found" });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use(
  (err: Error, req: Request, res: Response, next: NextFunction) =>
    errorHandler(err, req, res, next)
);

export default app;