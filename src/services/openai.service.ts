import openai from "../lib/openai";
import logger from "../lib/logger";

export interface AIAnalysisResult {
  overallScore: number;
  sentimentDistribution: {
    positive: number;
    neutral:  number;
    negative: number;
  };
  topKeywords:        string[];
  strengths:          string[];
  problems:           string[];
  recommendedActions: string[];
  aiSummary:          string;
}

interface ReviewInput {
  content: string;
  rating:  number;
}

const SYSTEM_PROMPT = `You are an expert e-commerce review analyst.
Analyze the provided customer reviews and return ONLY a valid JSON object
with NO markdown, NO explanation, just raw JSON:
{
  "overallScore": number between 0-100,
  "sentimentDistribution": {
    "positive": percentage as number,
    "neutral": percentage as number,
    "negative": percentage as number
  },
  "topKeywords": array of max 10 strings,
  "strengths": array of exactly 3 strings,
  "problems": array of exactly 3 strings,
  "recommendedActions": array of exactly 3 strings,
  "aiSummary": "2-3 sentences string"
}`;

/** Builds the user prompt from reviews array */
function buildPrompt(reviews: ReviewInput[]): string {
  const lines = reviews
    .slice(0, 50)
    .map((r, i) => `[Review ${i + 1}]: Rating ${r.rating}/5 - ${r.content}`)
    .join("\n");

  return `Analyze these ${reviews.length} customer reviews:\n${lines}`;
}

/** Parse JSON from OpenAI response safely */
function parseAIResponse(content: string): AIAnalysisResult {
  const cleaned = content
    .replace(/```json/g, "")
    .replace(/```/g, "")
    .trim();
  return JSON.parse(cleaned) as AIAnalysisResult;
}

/**
 * Analyzes customer reviews using OpenAI GPT-4o Mini.
 * Retries once if JSON parsing fails.
 */
export async function analyzeReviews(
  reviews: ReviewInput[]
): Promise<AIAnalysisResult> {
  const prompt = buildPrompt(reviews);

  const callOpenAI = async (): Promise<string> => {
    const response = await openai.chat.completions.create({
      model:       "gpt-4o-mini",
      max_tokens:  1000,
      temperature: 0.3,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user",   content: prompt },
      ],
    });
    return response.choices[0]?.message?.content ?? "";
  };

  // First attempt
  let raw = await callOpenAI();

  try {
    const result = parseAIResponse(raw);
    logger.info("OpenAI analysis completed", {
      reviewCount: reviews.length,
      score:       result.overallScore,
    });
    return result;
  } catch {
    logger.warn("OpenAI response parse failed, retrying once...");

    // Retry once
    raw = await callOpenAI();

    try {
      const result = parseAIResponse(raw);
      logger.info("OpenAI analysis completed on retry", {
        reviewCount: reviews.length,
      });
      return result;
    } catch (retryErr) {
      logger.error("OpenAI retry parse failed", { raw });
      throw new Error("Failed to parse AI response after retry");
    }
  }
}