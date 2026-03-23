import "dotenv/config";
import app from "./app";
import logger from "./lib/logger";
import prisma from "./lib/prisma";

const PORT = parseInt(process.env.PORT ?? "3001", 10);

/** Start the HTTP server */
const server = app.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
  logger.info(`Environment: ${process.env.NODE_ENV ?? "development"}`);
  logger.info(`Health check: http://localhost:${PORT}/health`);
});

/** Graceful shutdown handler */
async function shutdown(signal: string): Promise<void> {
  logger.info(`${signal} received — shutting down gracefully`);

  server.close(async () => {
    logger.info("HTTP server closed");

    try {
      await prisma.$disconnect();
      logger.info("Database disconnected");
      process.exit(0);
    } catch (err) {
      logger.error("Error during shutdown", { err });
      process.exit(1);
    }
  });

  // Force exit after 10s if graceful shutdown fails
  setTimeout(() => {
    logger.error("Forced shutdown after timeout");
    process.exit(1);
  }, 10_000);
}

process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT",  () => void shutdown("SIGINT"));

process.on("unhandledRejection", (reason: unknown) => {
  logger.error("Unhandled Promise Rejection", { reason });
});

process.on("uncaughtException", (err: Error) => {
  logger.error("Uncaught Exception", { message: err.message, stack: err.stack });
  process.exit(1);
});

export default server;