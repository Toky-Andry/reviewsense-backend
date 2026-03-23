import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

const prisma = new PrismaClient();

const REVIEW_AUTHORS = [
  "Sarah M.", "James K.", "Anna L.", "Robert T.", "Emily R.",
  "Michael B.", "Jessica W.", "David C.", "Sophia H.", "Daniel F.",
];

const POSITIVE_CONTENTS = [
  "Absolutely love this product! Exceeded my expectations.",
  "Best purchase I've made this year. Fast shipping and great quality.",
  "Outstanding quality and excellent customer service.",
  "Perfect item, arrived quickly. Highly recommend!",
  "Five stars — exactly as described. Superb quality.",
];

const NEUTRAL_CONTENTS = [
  "Product is okay, does what it says.",
  "Decent quality for the price. Delivery took longer than expected.",
  "Average product. Nothing extraordinary but gets the job done.",
];

const NEGATIVE_CONTENTS = [
  "Very disappointed. Quality much lower than photos suggest.",
  "Shipping was delayed by 4 days without notification.",
  "Product stopped working after one week.",
];

/** Creates 10 mock reviews for an analysis */
function createMockReviews(analysisId: string) {
  const reviews = [];
  for (let i = 0; i < 10; i++) {
    const rand   = Math.random();
    const daysAgo = Math.floor(Math.random() * 60);
    const date   = new Date();
    date.setDate(date.getDate() - daysAgo);

    if (rand < 0.6) {
      reviews.push({
        analysisId,
        author:    REVIEW_AUTHORS[i % REVIEW_AUTHORS.length] ?? "Customer",
        content:   POSITIVE_CONTENTS[i % POSITIVE_CONTENTS.length] ?? "",
        rating:    Math.random() > 0.5 ? 5 : 4,
        sentiment: "POSITIVE" as const,
        date,
      });
    } else if (rand < 0.8) {
      reviews.push({
        analysisId,
        author:    REVIEW_AUTHORS[i % REVIEW_AUTHORS.length] ?? "Customer",
        content:   NEUTRAL_CONTENTS[i % NEUTRAL_CONTENTS.length] ?? "",
        rating:    3,
        sentiment: "NEUTRAL" as const,
        date,
      });
    } else {
      reviews.push({
        analysisId,
        author:    REVIEW_AUTHORS[i % REVIEW_AUTHORS.length] ?? "Customer",
        content:   NEGATIVE_CONTENTS[i % NEGATIVE_CONTENTS.length] ?? "",
        rating:    Math.random() > 0.5 ? 2 : 1,
        sentiment: "NEGATIVE" as const,
        date,
      });
    }
  }
  return reviews;
}

async function main(): Promise<void> {
  console.log("🌱 Seeding database...");

  // Clean existing data
  await prisma.user.deleteMany();
  console.log("✓ Cleaned existing data");

  // Create test user
  const hashedPassword = await bcrypt.hash("Test1234!", 12);
  const user = await prisma.user.create({
    data: {
      email:    "test@reviewsense.com",
      password: hashedPassword,
      name:     "Alex Rivera",
      company:  "EcoEssentials Inc.",
      plan:     "PRO",
      timezone: "UTC+3",
    },
  });
  console.log(`✓ Created user: ${user.email}`);

  // Analyses data
  const analysesData = [
    {
      storeName: "EcoEssentials.com", storeUrl: "https://ecoessentials.com",
      source: "AMAZON" as const, score: 88, trend: 4.0,
      totalReviews: 1248, positiveCount: 898, negativeCount: 125, neutralCount: 225,
      aiSummary: "EcoEssentials maintains a strong positive reputation with customers praising eco-friendly materials and fast support. Shipping costs remain a key concern.",
      strengths: ["Superior Material Durability", "Eco-conscious Packaging", "Fast Support Response"],
      problems:  ["High EU Shipping Costs", "Stockout on Best-sellers", "Mobile Checkout Latency"],
      actions:   ["Automate Stock Alerts", "Optimize DACH Logistics", "A/B Test Checkout Flow"],
      keywords:  ["Eco-friendly", "Quality", "Shipping", "Packaging", "Sustainable"],
    },
    {
      storeName: "TechGadgets.io", storeUrl: "https://techgadgets.io",
      source: "TRUSTPILOT" as const, score: 72, trend: -2.0,
      totalReviews: 850, positiveCount: 510, negativeCount: 170, neutralCount: 170,
      aiSummary: "TechGadgets shows mixed sentiment. Pricing is competitive but support response times need improvement.",
      strengths: ["Wide Product Range", "Competitive Pricing", "Fast Delivery"],
      problems:  ["Customer Support Response Time", "Product Quality Inconsistency", "Return Process"],
      actions:   ["Improve Support SLA", "Quality Control Audit", "Simplify Returns"],
      keywords:  ["Tech", "Price", "Quality", "Support", "Delivery"],
    },
    {
      storeName: "FashionHub.store", storeUrl: "https://fashionhub.store",
      source: "GOOGLE" as const, score: 91, trend: 7.0,
      totalReviews: 2100, positiveCount: 1680, negativeCount: 210, neutralCount: 210,
      aiSummary: "FashionHub leads the market with trend-forward designs and excellent customer experience. Minor sizing issues noted.",
      strengths: ["Trend-forward Designs", "Fast Shipping", "Easy Returns"],
      problems:  ["Sizing Inconsistency", "Premium Pricing", "Limited Stock"],
      actions:   ["Size Guide Update", "Loyalty Program", "Restock Alert System"],
      keywords:  ["Fashion", "Style", "Quality", "Shipping", "Returns"],
    },
    {
      storeName: "HomeDecor.co", storeUrl: "https://homedecor.co",
      source: "AMAZON" as const, score: 65, trend: -5.0,
      totalReviews: 450, positiveCount: 225, negativeCount: 135, neutralCount: 90,
      aiSummary: "HomeDecor faces challenges with delivery reliability. Unique designs praised but logistics need urgent improvement.",
      strengths: ["Unique Designs", "Good Packaging", "Fair Pricing"],
      problems:  ["Long Delivery Times", "Fragile Items Damaged", "Poor Communication"],
      actions:   ["Partner Better Couriers", "Improve Packaging", "Proactive Communication"],
      keywords:  ["Decor", "Delivery", "Packaging", "Quality", "Price"],
    },
    {
      storeName: "SportsPro.net", storeUrl: "https://sportspro.net",
      source: "SHOPIFY" as const, score: 78, trend: 1.0,
      totalReviews: 1080, positiveCount: 702, negativeCount: 216, neutralCount: 162,
      aiSummary: "SportsPro shows stable performance with professional-grade products. Price point is the main barrier to growth.",
      strengths: ["Professional Grade Products", "Expert Support", "Wide Range"],
      problems:  ["High Price Point", "Limited Stock", "Slow Shipping"],
      actions:   ["Introduce Budget Line", "Stock Management System", "Express Shipping Option"],
      keywords:  ["Sports", "Quality", "Price", "Equipment", "Performance"],
    },
  ];

  for (const data of analysesData) {
    const analysis = await prisma.analysis.create({
      data: {
        userId:   user.id,
        status:   "COMPLETED",
        ...data,
      },
    });

    await prisma.review.createMany({
      data: createMockReviews(analysis.id),
    });

    await prisma.report.create({
      data: {
        analysisId:  analysis.id,
        title:       `${data.storeName} — Analysis Report`,
        period:      "October 2023",
        scoreChange: data.trend,
        status:      "SUCCESS",
      },
    });

    console.log(`✓ Created analysis: ${data.storeName} (score: ${data.score})`);
  }

  // Alert rules
  await prisma.alertRule.createMany({
    data: [
      { userId: user.id, name: "Negative spike alert",  type: "NEGATIVE_SPIKE",   threshold: 20,  active: true  },
      { userId: user.id, name: "Score drop alert",       type: "SCORE_DROP",       threshold: 70,  active: true  },
      { userId: user.id, name: "Review milestone",       type: "REVIEW_MILESTONE", threshold: 500, active: false },
    ],
  });
  console.log("✓ Created alert rules");

  // Notifications
  await prisma.notification.createMany({
    data: [
      { userId: user.id, type: "NEGATIVE_SPIKE",    title: "Negative spike detected",  message: "EcoEssentials negative reviews spiked to 23% in the last 24 hours.", read: false },
      { userId: user.id, type: "SCORE_DROP",         title: "Score threshold breached", message: "TechGadgets overall sentiment score dropped to 68/100.",               read: false },
      { userId: user.id, type: "MILESTONE",          title: "New Review Milestone",     message: "FashionHub just reached 1,000 verified customer reviews.",              read: true  },
      { userId: user.id, type: "WEEKLY_REPORT",      title: "Weekly Summary Ready",     message: "Your weekly analytical report for all active products is ready.",       read: true  },
      { userId: user.id, type: "SCORE_IMPROVEMENT",  title: "Score Improvement",        message: "EcoEssentials score improved from 82 to 88 following recent updates.",  read: true  },
    ],
  });
  console.log("✓ Created notifications");

  console.log("\n✅ Seed completed successfully!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
  console.log("📧 Email:    test@reviewsense.com");
  console.log("🔑 Password: Test1234!");
  console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
  })
  .finally(() => void prisma.$disconnect());