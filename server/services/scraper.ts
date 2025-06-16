import { chromium, Browser, Page, BrowserContext } from 'playwright';
import type { ScrapeRequest, ScrapeResponse } from '@shared/schema';
import { summarizeContent } from './openai';

export class PlaywrightScraper {
  private browser: Browser | null = null;

  async initialize() {
    if (!this.browser) {
      // Try using Playwright's default Chromium first, fallback to system Chromium
      try {
        this.browser = await chromium.launch({
          headless: true,
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-extensions',
            '--no-first-run'
          ]
        });
        console.log('[Scraper] Using Playwright Chromium');
      } catch (error) {
        console.log('[Scraper] Playwright Chromium failed, trying system Chromium');
        this.browser = await chromium.launch({
          headless: true,
          executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
          args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-extensions',
            '--no-first-run'
          ]
        });
      }
    }
  }

  async scrape(request: ScrapeRequest): Promise<ScrapeResponse> {
    const startTime = Date.now();
    let context: BrowserContext | null = null;
    
    // Wrap the entire operation in a timeout
    return Promise.race([
      this.performScrape(request, startTime),
      new Promise<ScrapeResponse>((_, reject) => 
        setTimeout(() => reject(new Error('Scraping operation timed out')), (request.timeout + 15) * 1000)
      )
    ]);
  }

  private async performScrape(request: ScrapeRequest, startTime: number): Promise<ScrapeResponse> {
    let context: BrowserContext | null = null;
    
    try {
      console.log('[Scraper] Initializing browser...');
      await this.initialize();
      
      if (!this.browser) {
        throw new Error('Failed to initialize browser');
      }
      console.log('[Scraper] Browser initialized successfully');

      context = await this.browser.newContext({
        viewport: { width: 1920, height: 1080 },
        userAgent: 'Mozilla/5.0 (compatible; PlaywrightBot/1.0)',
      });

      const page: Page = await context.newPage();

      // Set timeout
      page.setDefaultTimeout(request.timeout * 1000);

      // Navigate to the URL
      console.log(`[Scraper] Navigating to ${request.url}...`);
      const response = await page.goto(request.url, {
        waitUntil: 'networkidle',
        timeout: request.timeout * 1000,
      });

      if (!response) {
        throw new Error('Failed to load page');
      }
      console.log(`[Scraper] Page loaded with status: ${response.status()}`);

      // Wait for specific selector if provided
      if (request.waitSelector) {
        await page.waitForSelector(request.waitSelector, {
          timeout: request.timeout * 1000,
        });
      }

      // Extract metadata
      const title = await page.title().catch(() => null);
      
      const metaDescription = await page
        .locator('meta[name="description"]')
        .getAttribute('content')
        .catch(() => null);

      // Try to extract publish date from various meta tags
      const publishDate = await this.extractPublishDate(page);

      // Extract main content
      const content = await this.extractContent(page);

      // Generate summary if requested
      let summary: string | null = null;
      if (request.summarizeContent && content.trim().length > 0) {
        try {
          summary = await summarizeContent(content, title || undefined);
        } catch (error) {
          console.error('Summary generation failed:', error);
          // Continue without summary rather than failing the entire request
        }
      }

      // Take screenshot
      console.log('[Scraper] Taking screenshot...');
      let screenshotBuffer: Buffer;
      try {
        screenshotBuffer = await page.screenshot({
          fullPage: request.fullPage,
          type: 'png',
          timeout: 10000, // 10 second timeout for screenshot
          clip: request.fullPage ? undefined : { x: 0, y: 0, width: 1920, height: 1080 }
        });
        console.log(`[Scraper] Screenshot taken, size: ${screenshotBuffer.length} bytes`);
      } catch (screenshotError) {
        console.log('[Scraper] Screenshot failed, trying viewport screenshot...');
        try {
          screenshotBuffer = await page.screenshot({
            fullPage: false,
            type: 'png',
            timeout: 5000,
            clip: { x: 0, y: 0, width: 1200, height: 800 }
          });
          console.log(`[Scraper] Viewport screenshot taken, size: ${screenshotBuffer.length} bytes`);
        } catch (fallbackError) {
          console.error('[Scraper] All screenshot attempts failed:', fallbackError);
          // Create a minimal PNG placeholder
          screenshotBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
        }
      }

      const screenshotBase64 = screenshotBuffer.toString('base64');
      const screenshotSizeKB = Math.round(screenshotBuffer.length / 1024);

      const extractionTime = `${((Date.now() - startTime) / 1000).toFixed(1)}s`;

      if (context) {
        await context.close();
      }

      return {
        success: true,
        data: {
          url: request.url,
          title,
          metaDescription,
          publishDate,
          content,
          contentLength: content.length,
          summary,
          screenshot: {
            format: 'png',
            encoding: 'base64',
            data: screenshotBase64,
            size: screenshotSizeKB > 1024 
              ? `${(screenshotSizeKB / 1024).toFixed(1)}MB` 
              : `${screenshotSizeKB}KB`,
            dimensions: {
              width: 1920,
              height: 1080,
            },
          },
          extractionTime,
          timestamp: new Date().toISOString(),
        },
        metadata: {
          userAgent: 'Mozilla/5.0 (compatible; PlaywrightBot/1.0)',
          viewport: {
            width: 1920,
            height: 1080,
          },
          redirects: response.request().redirectedFrom() ? 1 : 0,
        },
      };

    } catch (error) {
      const extractionTime = `${((Date.now() - startTime) / 1000).toFixed(1)}s`;
      
      return {
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Unknown error occurred',
          details: error instanceof Error ? error.stack : undefined,
        },
        metadata: {
          userAgent: 'Mozilla/5.0 (compatible; PlaywrightBot/1.0)',
          viewport: {
            width: 1920,
            height: 1080,
          },
          redirects: 0,
        },
      };
    }
  }

  private async extractPublishDate(page: Page): Promise<string | null> {
    const selectors = [
      'meta[property="article:published_time"]',
      'meta[name="article:published_time"]',
      'meta[property="og:published_time"]',
      'meta[name="publishdate"]',
      'meta[name="date"]',
      'time[datetime]',
      '.published-date',
      '.publish-date',
      '.article-date',
    ];

    for (const selector of selectors) {
      try {
        const element = await page.locator(selector).first();
        const dateValue = await element.getAttribute('content') || 
                         await element.getAttribute('datetime') ||
                         await element.textContent();
        
        if (dateValue) {
          const date = new Date(dateValue);
          if (!isNaN(date.getTime())) {
            return date.toISOString();
          }
        }
      } catch {
        // Continue to next selector
      }
    }

    return null;
  }

  private async extractContent(page: Page): Promise<string> {
    try {
      // Remove unwanted elements
      await page.evaluate(() => {
        const elementsToRemove = [
          'script', 'style', 'nav', 'header', 'footer', 
          '.advertisement', '.ads', '.social-share', 
          '.cookie-banner', '.newsletter-signup'
        ];
        
        elementsToRemove.forEach(selector => {
          const elements = document.querySelectorAll(selector);
          elements.forEach(el => el.remove());
        });
      });

      // Try to find main content areas
      const contentSelectors = [
        'article',
        'main',
        '[role="main"]',
        '.content',
        '.article-content',
        '.post-content',
        '.entry-content',
        'body',
      ];

      for (const selector of contentSelectors) {
        try {
          const element = await page.locator(selector).first();
          const text = await element.textContent();
          if (text && text.trim().length > 100) {
            return text.trim();
          }
        } catch {
          // Continue to next selector
        }
      }

      // Fallback to body text
      const bodyText = await page.locator('body').textContent();
      return bodyText?.trim() || '';

    } catch (error) {
      console.error('Error extracting content:', error);
      return '';
    }
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }
}

export const scraperService = new PlaywrightScraper();
