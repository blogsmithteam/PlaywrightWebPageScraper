import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// Scraping request schema
export const scrapeRequestSchema = z.object({
  url: z.string().url("Please enter a valid URL"),
  timeout: z.number().min(5).max(120).default(30),
  waitSelector: z.string().optional(),
  fullPage: z.boolean().default(true),
  includeImages: z.boolean().default(true),
  summarizeContent: z.boolean().default(false),
});

export type ScrapeRequest = z.infer<typeof scrapeRequestSchema>;

// Scraping response schema
export const scrapeResponseSchema = z.object({
  success: z.boolean(),
  data: z.object({
    url: z.string(),
    title: z.string().nullable(),
    metaDescription: z.string().nullable(),
    publishDate: z.string().nullable(),
    content: z.string(),
    contentLength: z.number(),
    summary: z.string().nullable().optional(),
    screenshot: z.object({
      format: z.string(),
      encoding: z.string(),
      data: z.string(),
      size: z.string(),
      dimensions: z.object({
        width: z.number(),
        height: z.number(),
      }),
    }),
    extractionTime: z.string(),
    timestamp: z.string(),
  }).optional(),
  error: z.object({
    message: z.string(),
    details: z.string().optional(),
  }).optional(),
  metadata: z.object({
    userAgent: z.string(),
    viewport: z.object({
      width: z.number(),
      height: z.number(),
    }),
    redirects: z.number(),
  }).optional(),
});

export type ScrapeResponse = z.infer<typeof scrapeResponseSchema>;
