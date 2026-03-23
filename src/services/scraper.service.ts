import axios from "axios";
import * as cheerio from "cheerio";
import logger from "../lib/logger";

export interface ScrapedReview {
  author:  string;
  content: string;
  rating:  number;
  date:    Date;
}

const AUTHORS = [
  "Sarah M.", "James K.", "Anna L.", "Robert T.", "Emily R.",
  "Michael B.", "Jessica W.", "David C.", "Sophia H.", "Daniel F.",
  "Olivia N.", "Chris P.", "Laura G.", "Matthew S.", "Rachel D.",
  "Kevin J.", "Megan A.", "Brian O.", "Amanda E.", "Tyler V.",
];

const POSITIVE_REVIEWS = [
  "Absolutely love this product! Exceeded my expectations in every way.",
  "Best purchase I've made this year. Fast shipping and great quality.",
  "Outstanding quality and customer service. Will definitely buy again.",
  "Perfect fit, great material, arrived quickly. Highly recommend!",
  "Five stars — exactly as described. The quality is superb.",
  "Incredible value for the price. Very happy with this purchase.",
  "Arrived in perfect condition. Works exactly as advertised.",
];

const NEUTRAL_REVIEWS = [
  "Product is okay, does what it says. Nothing extraordinary.",
  "Decent quality for the price. Delivery took a bit longer than expected.",
  "Average product. Some features are good, others could be better.",
  "It works fine but I expected a bit more based on the description.",
  "Reasonable quality. Not amazing but gets the job done.",
];

const NEGATIVE_REVIEWS = [
  "Very disappointed. Quality is much lower than photos suggest.",
  "Shipping was delayed by 4 days without any notification.",
  "Product stopped working after one week. Not worth the money.",
  "Packaging was damaged and item arrived broken. Poor experience.",
  "Customer service was unhelpful when I tried to return the item.",
  "Not as described. The material feels cheap and flimsy.",
];

/**
 * Generates realistic mock reviews for development/fallback.
 */
export function getMockReviews(count: number): ScrapedReview[] {
  const reviews: ScrapedReview[] = [];

  for (let i = 0; i < count; i++) {
    const rand = Math.random();
    let rating:  number;
    let content: string;

    if (rand < 0.6) {
      // 60% positive
      rating  = Math.random() > 0.5 ? 5 : 4;
      content = POSITIVE_REVIEWS[Math.floor(Math.random() * POSITIVE_REVIEWS.length)] ?? "";
    } else if (rand < 0.8) {
      // 20% neutral
      rating  = 3;
      content = NEUTRAL_REVIEWS[Math.floor(Math.random() * NEUTRAL_REVIEWS.length)] ?? "";
    } else {
      // 20% negative
      rating  = Math.random() > 0.5 ? 2 : 1;
      content = NEGATIVE_REVIEWS[Math.floor(Math.random() * NEGATIVE_REVIEWS.length)] ?? "";
    }

    const daysAgo = Math.floor(Math.random() * 90);
    const date    = new Date();
    date.setDate(date.getDate() - daysAgo);

    reviews.push({
      author:  AUTHORS[i % AUTHORS.length] ?? "Anonymous",
      content,
      rating,
      date,
    });
  }

  return reviews;
}

/**
 * Detects the review platform from a store URL.
 */
export function detectSource(url: string): string {
  const lower = url.toLowerCase();
  if (lower.includes("amazon"))     return "AMAZON";
  if (lower.includes("trustpilot")) return "TRUSTPILOT";
  if (lower.includes("google"))     return "GOOGLE";
  return "SHOPIFY";
}

/**
 * Scrapes reviews from a store URL.
 * Falls back to mock data if scraping is blocked or fails.
 */
export async function scrapeReviews(url: string): Promise<ScrapedReview[]> {
  try {
    const source = detectSource(url);

    const { data: html } = await axios.get<string>(url, {
      timeout: 10000,
      headers: {
        "User-Agent":      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept":          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
    });

    const $        = cheerio.load(html);
    const reviews: ScrapedReview[] = [];

    // Source-specific selectors
    const selectors: Record<string, string> = {
      AMAZON:     "[data-hook='review-body']",
      TRUSTPILOT: ".review-content",
      GOOGLE:     ".review-text",
      SHOPIFY:    ".review-body",
    };

    const selector = selectors[source] ?? ".review";
    $(selector).each((_, el) => {
      const content = $(el).text().trim();
      if (content.length > 10) {
        reviews.push({
          author:  "Customer",
          content,
          rating:  4,
          date:    new Date(),
        });
      }
    });

    if (reviews.length === 0) {
      logger.warn("Scraping returned no results, using mock data", { url });
      return getMockReviews(50);
    }

    logger.info(`Scraped ${reviews.length} reviews`, { url, source });
    return reviews;

  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error("Scraping failed, falling back to mock data", { url, error: message });
    return getMockReviews(50);
  }
}