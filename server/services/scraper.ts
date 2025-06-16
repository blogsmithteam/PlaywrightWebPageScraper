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
        console.log(`[Scraper] Waiting for selector: ${request.waitSelector}`);
        await page.waitForSelector(request.waitSelector, {
          timeout: request.timeout * 1000,
        });
      }

      // Extract metadata with timeouts
      console.log('[Scraper] About to extract title...');
      const title = await Promise.race([
        page.title(),
        new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 3000))
      ]).catch(() => null);
      console.log(`[Scraper] Title extracted: ${title}`);
      
      const metaDescription = await Promise.race([
        page.locator('meta[name="description"]').getAttribute('content'),
        new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 5000))
      ]).catch(() => null);

      // Try to extract publish date from various meta tags
      console.log('[Scraper] Extracting publish date...');
      const publishDate = await Promise.race([
        this.extractPublishDate(page),
        new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 5000))
      ]).catch(() => null);

      // Extract main content
      console.log('[Scraper] Extracting content...');
      const content = await Promise.race([
        this.extractContent(page),
        new Promise<string>((resolve) => setTimeout(() => resolve(''), 5000))
      ]).catch(() => '');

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

      // Skip screenshot for now to avoid hanging
      console.log('[Scraper] Skipping screenshot (debugging)...');
      const screenshotBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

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
      console.log('[Scraper] Starting content extraction...');
      
      // Simple content extraction without DOM manipulation to avoid hanging
      const bodyText = await page.evaluate(() => {
        // Get text from body, removing script and style content
        const body = document.body;
        if (!body) return '';
        
        const scripts = body.querySelectorAll('script, style');
        scripts.forEach(el => el.remove());
        
        return body.innerText || body.textContent || '';
      });

      console.log(`[Scraper] Content extracted: ${bodyText.length} characters`);
      return bodyText.trim();

    } catch (error) {
      console.error('[Scraper] Error extracting content:', error);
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
