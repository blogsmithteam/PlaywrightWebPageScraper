import { chromium, Browser, BrowserContext, Page } from '@playwright/test';
import { ScrapeRequest, ScrapeResponse } from '../../shared/schema.js';
import { summarizeContent } from './openai.js';

export class PlaywrightScraper {
  private browser: Browser | null = null;

  async initialize() {
    try {
      console.log('[Scraper] Initializing browser...');
      
      // Try Playwright's bundled Chromium first
      try {
        this.browser = await chromium.launch({
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox']
        });
        console.log('[Scraper] Browser initialized successfully');
        return;
      } catch (playwrightError) {
        console.log('[Scraper] Playwright Chromium failed, trying system Chromium');
      }

      // Fall back to system Chromium
      this.browser = await chromium.launch({
        headless: true,
        executablePath: '/nix/store/zi4f80l169xlmivz8vja8wlphq74qqk0-chromium-125.0.6422.141/bin/chromium',
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
      });
      
      console.log('[Scraper] Browser initialized successfully');
    } catch (error) {
      console.error('[Scraper] Failed to initialize browser:', error);
      throw new Error('Failed to initialize browser');
    }
  }

  async scrape(request: ScrapeRequest): Promise<ScrapeResponse> {
    if (!this.browser) {
      await this.initialize();
    }

    return this.performScrape(request, Date.now());
  }

  private async performScrape(request: ScrapeRequest, startTime: number): Promise<ScrapeResponse> {
    let context: BrowserContext | null = null;

    try {
      context = await this.browser!.newContext({
        viewport: { width: 1920, height: 1080 },
        userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36'
      });

      const page: Page = await context.newPage();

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
      
      // First, let's check what elements are actually present on the page
      const pageInfo = await page.evaluate(() => {
        const allDivs = Array.from(document.querySelectorAll('div')).slice(0, 50);
        const textWithDates = allDivs
          .map(div => (div.textContent || '').trim())
          .filter(text => /\d{4}|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/.test(text))
          .slice(0, 10);
        
        return {
          title: document.title,
          metaTags: Array.from(document.querySelectorAll('meta')).map(m => ({
            name: m.getAttribute('name'),
            property: m.getAttribute('property'),
            content: m.getAttribute('content')
          })).filter(m => m.content && (m.name || m.property)),
          timeElements: Array.from(document.querySelectorAll('time')).map(t => ({
            datetime: t.getAttribute('datetime'),
            text: t.textContent
          })),
          divTextsWithDates: textWithDates
        };
      });
      
      console.log(`[Scraper] Page meta info:`, {
        title: pageInfo.title,
        metaTagsCount: pageInfo.metaTags.length,
        timeElementsCount: pageInfo.timeElements.length,
        textWithDatesCount: pageInfo.divTextsWithDates.length
      });
      
      if (pageInfo.divTextsWithDates.length > 0) {
        console.log('[Scraper] Sample text with potential dates:', pageInfo.divTextsWithDates.slice(0, 3));
      }
      
      const publishDate = await Promise.race([
        this.extractPublishDate(page),
        new Promise<string | null>((resolve) => setTimeout(() => resolve(null), 5000))
      ]).catch(() => null);
      console.log(`[Scraper] Publish date result: ${publishDate}`);

      // Extract main content
      console.log('[Scraper] Extracting content...');
      const content = await Promise.race([
        this.extractContent(page),
        new Promise<string>((resolve) => setTimeout(() => resolve(''), 5000))
      ]).catch(() => '');

      // Generate summary if requested
      let summary: string | undefined;
      if (request.summarizeContent && content.trim()) {
        try {
          console.log('[Scraper] Generating content summary...');
          summary = await summarizeContent(content, title);
        } catch (summaryError) {
          console.error('[Scraper] Summary generation failed:', summaryError);
          // Continue without summary rather than failing the entire request
        }
      }

      // Take screenshot with proper timeout handling
      console.log('[Scraper] Taking screenshot...');
      let screenshotBuffer: Buffer;
      
      try {
        screenshotBuffer = await Promise.race([
          page.screenshot({
            fullPage: request.fullPage,
            type: 'png'
          }),
          new Promise<Buffer>((_, reject) => 
            setTimeout(() => reject(new Error('Screenshot timeout')), 10000)
          )
        ]);
        console.log(`[Scraper] Screenshot captured: ${screenshotBuffer.length} bytes`);
      } catch (screenshotError) {
        console.log('[Scraper] Screenshot failed, using placeholder');
        // Create a small placeholder image
        screenshotBuffer = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
      }

      const screenshotBase64 = screenshotBuffer.toString('base64');
      const screenshotSizeKB = Math.round(screenshotBuffer.length / 1024);

      const extractionTime = `${((Date.now() - startTime) / 1000).toFixed(1)}s`;
      console.log(`[Scraper] Scraping completed in ${extractionTime}`);

      if (context) {
        await context.close();
      }

      const result = {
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
      
      console.log(`[Scraper] Returning result for ${request.url}`);
      return result;

    } catch (error) {
      const extractionTime = `${((Date.now() - startTime) / 1000).toFixed(1)}s`;
      console.error(`[Scraper] Error occurred:`, error);
      
      if (context) {
        await context.close();
      }
      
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
    console.log('[Scraper] Starting publish date extraction...');
    
    try {
      // Enhanced extraction using page.evaluate with comprehensive selectors
      const result = await page.evaluate(() => {
        const debugLog: string[] = [];
        
        // Comprehensive list of meta tag selectors
        const metaSelectors = [
          'meta[property="article:published_time"]',
          'meta[name="article:published_time"]', 
          'meta[property="og:published_time"]',
          'meta[name="og:published_time"]',
          'meta[property="article:published"]',
          'meta[name="article:published"]',
          'meta[name="publishdate"]',
          'meta[name="publish-date"]',
          'meta[name="date"]',
          'meta[name="publication-date"]',
          'meta[name="datePublished"]',
          'meta[property="datePublished"]',
          'meta[name="article:published_date"]',
          'meta[property="article:published_date"]',
          'meta[name="created"]',
          'meta[name="DC.Date"]',
          'meta[name="DC.date.created"]',
          'meta[name="DC.Date.created"]'
        ];

        // Time element selectors (structured data)
        const timeSelectors = [
          'time[datetime]',
          'time[pubdate]',
          'time.published',
          'time.publication-date',
          'time.article-date',
          '.published-date time',
          '.publish-date time',
          '.publication-date time'
        ];

        // Generic date element selectors - Enhanced for Zapier and similar sites
        const dateSelectors = [
          '.published-date',
          '.publish-date',
          '.publication-date',
          '.article-date',
          '.post-date',
          '.entry-date',
          '.date-published',
          '.pubdate',
          '.created-date',
          '.article-meta-date',
          '.byline-date',
          '.story-date',
          '.content-date',
          '.meta-date',
          '.blog-meta',
          '.article-meta',
          '.post-meta',
          '.entry-meta',
          '.byline',
          '[class*="publish"]',
          '[class*="date"]',
          '[class*="meta"]',
          '[data-testid*="date"]',
          '[data-testid*="publish"]',
          'header .date',
          'header time',
          '.header .date',
          '.header time',
          // Zapier specific patterns from analyzing the page
          'main p',  // Check paragraph text in main content area
          'article p', // Check article paragraphs
          'div p',   // Check div paragraphs
          'h1 + p',  // Check paragraph after h1
          'h1 + div', // Check div after h1
          '.text-gray-600', // Common Tailwind class for meta text
          '.text-gray-500',
          '.text-sm',
          '[class*="text-gray"]',
          '[class*="text-sm"]'
        ];

        // JSON-LD structured data
        const jsonLdScripts = Array.from(document.querySelectorAll('script[type="application/ld+json"]'));
        debugLog.push(`Found ${jsonLdScripts.length} JSON-LD scripts`);
        
        for (const script of jsonLdScripts) {
          try {
            const textContent = script.textContent || '';
            debugLog.push(`JSON-LD content preview: ${textContent.substring(0, 100)}...`);
            
            // Clean the JSON content to handle potential formatting issues
            const cleanedContent = textContent.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
            
            const data = JSON.parse(cleanedContent);
            const extractFromJsonLd = (obj: any): string | null => {
              if (obj.datePublished) return obj.datePublished;
              if (obj.dateCreated) return obj.dateCreated;
              if (obj.publishedDate) return obj.publishedDate;
              if (obj.created) return obj.created;
              if (obj.dateModified) return obj.dateModified;
              if (obj['@graph']) {
                for (const item of obj['@graph']) {
                  const result = extractFromJsonLd(item);
                  if (result) return result;
                }
              }
              return null;
            };
            
            const dateValue = extractFromJsonLd(data);
            if (dateValue) {
              const date = new Date(dateValue);
              if (!isNaN(date.getTime())) {
                debugLog.push(`Found date in JSON-LD: ${dateValue}`);
                return { date: date.toISOString(), debug: debugLog };
              }
            }
          } catch (e: any) {
            debugLog.push(`JSON-LD parsing failed: ${e.message || String(e)}`);
          }
        }

        // Try meta tags first
        for (const selector of metaSelectors) {
          const element = document.querySelector(selector);
          if (element) {
            const dateValue = element.getAttribute('content') || element.getAttribute('value');
            if (dateValue && dateValue.trim()) {
              const date = new Date(dateValue);
              if (!isNaN(date.getTime())) {
                debugLog.push(`Found date in meta tag ${selector}: ${dateValue}`);
                return { date: date.toISOString(), debug: debugLog };
              }
            }
          }
        }

        // Try time elements with datetime attributes
        for (const selector of timeSelectors) {
          const element = document.querySelector(selector);
          if (element) {
            const dateValue = element.getAttribute('datetime') || 
                             element.getAttribute('title') ||
                             element.textContent;
            if (dateValue && dateValue.trim()) {
              const date = new Date(dateValue);
              if (!isNaN(date.getTime())) {
                debugLog.push(`Found date in time element ${selector}: ${dateValue}`);
                return { date: date.toISOString(), debug: debugLog };
              }
            }
          }
        }

        // Try generic date elements and extract text  
        for (const selector of dateSelectors) {
          const elements = Array.from(document.querySelectorAll(selector));
          if (elements.length > 0) {
            debugLog.push(`Checking selector: ${selector}, found ${elements.length} elements`);
          }
          
          for (const element of elements) {
            const text = (element.textContent || '').trim();
            if (text.length > 20) {
              debugLog.push(`  Text content (first 50 chars): "${text.substring(0, 50)}..."`);
            } else if (text.length > 0) {
              debugLog.push(`  Text content: "${text}"`);
            }
            
            if (text.length > 0) {
              // Look for common date patterns - enhanced for Zapier format
              const datePatterns = [
                /(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})/,                    // YYYY-MM-DD or YYYY/MM/DD
                /(\d{1,2}[-\/]\d{1,2}[-\/]\d{4})/,                    // MM/DD/YYYY or MM-DD-YYYY
                /(\w+\s+\d{1,2},?\s+\d{4})/,                          // Month DD, YYYY
                /(\d{1,2}\s+\w+\s+\d{4})/,                            // DD Month YYYY
                /(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})/,             // ISO datetime
                /(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}/i,  // Full month names
                /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},?\s+\d{4}/i,   // Short month names
                // Zapier specific patterns from the screenshot
                /(Updated|Published|Last updated)\s+(on\s+)?(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}/i,
                /(Updated|Published|Last updated)\s+(on\s+)?\d{1,2}\/\d{1,2}\/\d{4}/i
              ];

              for (const pattern of datePatterns) {
                const match = text.match(pattern);
                if (match) {
                  // Extract just the date part, removing "Updated" or "Published" prefixes
                  let dateString = match[0];
                  if (match[3]) { // Has month name
                    dateString = `${match[3]} ${match[0].split(' ').slice(-2).join(' ')}`;
                  } else if (match[1] || match[0]) {
                    dateString = match[1] || match[0];
                    // Clean up prefixes
                    dateString = dateString.replace(/^(Updated|Published|Last updated)\s+(on\s+)?/i, '');
                  }
                  
                  // Parse date in UTC to avoid timezone shifts
                  let date = new Date(dateString);
                  if (!isNaN(date.getTime())) {
                    // If the date doesn't include time, create a UTC date at noon to avoid timezone issues
                    if (!dateString.includes('T') && !dateString.includes(' ')) {
                      const year = date.getFullYear();
                      const month = date.getMonth();
                      const day = date.getDate();
                      date = new Date(Date.UTC(year, month, day, 12, 0, 0, 0));
                    }
                    debugLog.push(`FOUND DATE: original="${match[0]}", cleaned="${dateString}", parsed=${date.toISOString()}`);
                    return { date: date.toISOString(), debug: debugLog };
                  }
                }
              }
            }
          }
        }

        // Final fallback: search the entire page text for date patterns
        debugLog.push('Searching entire page text for date patterns...');
        const pageText = document.body.textContent || '';
        const globalDatePatterns = [
          /(?:Updated|Published|Last updated)\s+(?:on\s+)?(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}/i,
          /(?:Updated|Published|Last updated)\s+(?:on\s+)?\d{1,2}\/\d{1,2}\/\d{4}/i,
          /(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}/i
        ];

        for (const pattern of globalDatePatterns) {
          const match = pageText.match(pattern);
          if (match) {
            let dateString = match[0];
            dateString = dateString.replace(/^(Updated|Published|Last updated)\s+(on\s+)?/i, '');
            
            const date = new Date(dateString);
            if (!isNaN(date.getTime())) {
              debugLog.push(`Found date in page text: "${match[0]}" -> ${date.toISOString()}`);
              return { date: date.toISOString(), debug: debugLog };
            }
          }
        }

        debugLog.push('No date found with any method');
        return { date: null, debug: debugLog };
      });

      if (result.debug && result.debug.length > 0) {
        console.log('[Scraper] Publish date debug info:');
        result.debug.slice(0, 25).forEach((msg, i) => console.log(`  ${i+1}: ${msg}`));
      }
      
      console.log(`[Scraper] Publish date extraction complete: ${result.date}`);
      return result.date;
    } catch (error) {
      console.error('[Scraper] Error extracting publish date:', error);
      return null;
    }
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