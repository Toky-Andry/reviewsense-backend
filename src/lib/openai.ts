import OpenAI from "openai";
import logger from "./logger";

if (!process.env.OPENAI_API_KEY) {
  logger.error("OPENAI_API_KEY is not set in environment variables");
  process.exit(1);
}

/** Configured OpenAI client instance */
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

logger.info("OpenAI client initialized successfully");

export default openai;