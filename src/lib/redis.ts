import IORedis from "ioredis";
import logger from "./logger";

/** Redis client with automatic reconnection strategy */
const redis = new IORedis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  retryStrategy(times: number): number | null {
    if (times > 10) {
      logger.error("Redis: max reconnection attempts reached");
      return null;
    }
    const delay = Math.min(times * 200, 2000);
    logger.warn(`Redis: reconnecting in ${delay}ms (attempt ${times})`);
    return delay;
  },
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
});

redis.on("connect", () => {
  logger.info("Redis: connected successfully");
});

redis.on("ready", () => {
  logger.info("Redis: ready to accept commands");
});

redis.on("error", (err: Error) => {
  logger.error(`Redis error: ${err.message}`);
});

redis.on("close", () => {
  logger.warn("Redis: connection closed");
});

export default redis;