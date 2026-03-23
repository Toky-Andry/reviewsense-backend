import { z } from "zod";

/** Register a new user account */
export const registerSchema = z
  .object({
    name: z
      .string()
      .min(2, "Name must be at least 2 characters")
      .max(50, "Name must be at most 50 characters"),
    email: z.string().email("Invalid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
      .regex(/[0-9]/, "Password must contain at least one number"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path:    ["confirmPassword"],
  });

/** Login with email and password */
export const loginSchema = z.object({
  email:    z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

/** Update user profile fields */
export const updateProfileSchema = z.object({
  name:     z.string().min(2).max(50).optional(),
  company:  z.string().max(100).optional(),
  timezone: z.string().optional(),
  language: z.enum(["en", "fr", "mg"]).optional(),
});

/** Create a new analysis job */
export const createAnalysisSchema = z.object({
  storeUrl: z.string().url("Must be a valid URL including https://"),
  source:   z
    .enum(["AMAZON", "TRUSTPILOT", "GOOGLE", "SHOPIFY"])
    .optional(),
});

/** Create a new alert rule */
export const createAlertSchema = z.object({
  name:      z.string().min(3, "Name too short").max(100, "Name too long"),
  type:      z.enum(["NEGATIVE_SPIKE", "SCORE_DROP", "REVIEW_MILESTONE"]),
  threshold: z
    .number()
    .min(0,   "Threshold must be at least 0")
    .max(100, "Threshold must be at most 100"),
});

/** Update an existing alert rule */
export const updateAlertSchema = z.object({
  name:      z.string().min(3).max(100).optional(),
  active:    z.boolean().optional(),
  threshold: z.number().min(0).max(100).optional(),
});

/** Types inferred from schemas */
export type RegisterInput       = z.infer<typeof registerSchema>;
export type LoginInput          = z.infer<typeof loginSchema>;
export type UpdateProfileInput  = z.infer<typeof updateProfileSchema>;
export type CreateAnalysisInput = z.infer<typeof createAnalysisSchema>;
export type CreateAlertInput    = z.infer<typeof createAlertSchema>;
export type UpdateAlertInput    = z.infer<typeof updateAlertSchema>;