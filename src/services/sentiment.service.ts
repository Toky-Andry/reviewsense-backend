/**
 * Classifies a review rating into a sentiment category.
 */
export function classifySentiment(
  rating: number
): "POSITIVE" | "NEUTRAL" | "NEGATIVE" {
  if (rating >= 4) return "POSITIVE";
  if (rating === 3) return "NEUTRAL";
  return "NEGATIVE";
}

interface ReviewWithSentiment {
  sentiment: string;
}

/**
 * Calculates sentiment distribution percentages from a list of reviews.
 */
export function calculateSentimentDistribution(
  reviews: ReviewWithSentiment[]
): { positive: number; neutral: number; negative: number } {
  if (reviews.length === 0) {
    return { positive: 0, neutral: 0, negative: 0 };
  }

  const counts = { positive: 0, neutral: 0, negative: 0 };

  for (const review of reviews) {
    const s = review.sentiment.toUpperCase();
    if (s === "POSITIVE") counts.positive++;
    else if (s === "NEUTRAL") counts.neutral++;
    else if (s === "NEGATIVE") counts.negative++;
  }

  const total = reviews.length;
  return {
    positive: Math.round((counts.positive / total) * 100),
    neutral:  Math.round((counts.neutral  / total) * 100),
    negative: Math.round((counts.negative / total) * 100),
  };
}

/**
 * Calculates score trend as difference between current and previous score.
 */
export function calculateTrend(
  previousScore: number,
  currentScore:  number
): number {
  return Math.round((currentScore - previousScore) * 10) / 10;
}

interface ReviewWithRating {
  rating: number;
}

/**
 * Calculates an overall 0-100 score from average review ratings.
 */
export function calculateOverallScore(reviews: ReviewWithRating[]): number {
  if (reviews.length === 0) return 0;

  const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return Math.round(avg * 20);
}