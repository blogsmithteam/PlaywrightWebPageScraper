import type { Express } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { scrapeRequestSchema } from "@shared/schema";
import { scraperService } from "./services/scraper";

export async function registerRoutes(app: Express): Promise<Server> {
  // Scraping endpoint
  app.post("/api/scrape", async (req, res) => {
    try {
      // Validate request body
      const validatedData = scrapeRequestSchema.parse(req.body);
      
      // Perform scraping
      const result = await scraperService.scrape(validatedData);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({
          success: false,
          error: {
            message: "Invalid request data",
            details: error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ')
          }
        });
      } else {
        res.status(500).json({
          success: false,
          error: {
            message: "Internal server error",
            details: error instanceof Error ? error.message : "Unknown error"
          }
        });
      }
    }
  });

  // Health check endpoint
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    console.log('SIGTERM received, closing browser...');
    await scraperService.close();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    console.log('SIGINT received, closing browser...');
    await scraperService.close();
    process.exit(0);
  });

  return httpServer;
}
