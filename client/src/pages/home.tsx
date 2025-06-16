import { useState } from "react";
import ScraperInterface from "@/components/scraper-interface";
import ResultsPanel from "@/components/results-panel";
import { Worm, Settings, Circle } from "lucide-react";
import type { ScrapeResponse } from "@shared/schema";

export default function Home() {
  const [results, setResults] = useState<ScrapeResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Worm className="text-primary-foreground text-sm" />
              </div>
              <h1 className="text-xl font-semibold text-slate-900">Playwright Scraper API</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="px-2 py-1 bg-emerald-100 text-emerald-700 text-xs font-medium rounded-full">
                <Circle className="w-2 h-2 text-emerald-500 inline mr-1 fill-current" />
                Online
              </span>
              <button className="text-slate-500 hover:text-slate-700">
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <ScraperInterface 
              onResults={setResults} 
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />
          </div>
          <div className="lg:col-span-2">
            <ResultsPanel results={results} isLoading={isLoading} />
          </div>
        </div>

        {/* API Documentation Section */}
        <div className="mt-16 border-t border-slate-200 pt-12">
          <div className="bg-white rounded-xl border border-slate-200 p-8">
            <h2 className="text-2xl font-semibold text-slate-900 mb-6">API Documentation</h2>
            
            <div className="space-y-8">
              {/* Endpoint */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-3">Endpoint</h3>
                <div className="bg-slate-50 rounded-lg p-4 font-mono text-sm">
                  <span className="text-emerald-600 font-semibold">POST</span>{" "}
                  <span className="text-slate-700">/api/scrape</span>
                </div>
              </div>

              {/* Request Format */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-3">Request Format</h3>
                <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-slate-100 text-sm">
{`{
  "url": "https://example.com",
  "timeout": 15,
  "fullPage": false,
  "waitSelector": ".content",
  "includeImages": true,
  "summarizeContent": false
}`}
                  </pre>
                </div>
              </div>

              {/* Parameters */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-3">Parameters</h3>
                <div className="overflow-x-auto">
                  <table className="w-full border border-slate-200 rounded-lg">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="text-left py-3 px-4 font-medium text-slate-900 border-b border-slate-200">Parameter</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-900 border-b border-slate-200">Type</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-900 border-b border-slate-200">Required</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-900 border-b border-slate-200">Description</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      <tr className="border-b border-slate-100">
                        <td className="py-3 px-4 font-mono text-slate-700">url</td>
                        <td className="py-3 px-4 text-slate-600">string</td>
                        <td className="py-3 px-4 text-red-600">Yes</td>
                        <td className="py-3 px-4 text-slate-600">The URL to scrape</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-3 px-4 font-mono text-slate-700">timeout</td>
                        <td className="py-3 px-4 text-slate-600">number</td>
                        <td className="py-3 px-4 text-slate-500">No</td>
                        <td className="py-3 px-4 text-slate-600">Page load timeout in seconds (default: 15)</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-3 px-4 font-mono text-slate-700">fullPage</td>
                        <td className="py-3 px-4 text-slate-600">boolean</td>
                        <td className="py-3 px-4 text-slate-500">No</td>
                        <td className="py-3 px-4 text-slate-600">Capture full page screenshot (default: false)</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-3 px-4 font-mono text-slate-700">waitSelector</td>
                        <td className="py-3 px-4 text-slate-600">string</td>
                        <td className="py-3 px-4 text-slate-500">No</td>
                        <td className="py-3 px-4 text-slate-600">CSS selector to wait for before scraping</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-3 px-4 font-mono text-slate-700">includeImages</td>
                        <td className="py-3 px-4 text-slate-600">boolean</td>
                        <td className="py-3 px-4 text-slate-500">No</td>
                        <td className="py-3 px-4 text-slate-600">Include screenshot in response (default: true)</td>
                      </tr>
                      <tr>
                        <td className="py-3 px-4 font-mono text-slate-700">summarizeContent</td>
                        <td className="py-3 px-4 text-slate-600">boolean</td>
                        <td className="py-3 px-4 text-slate-500">No</td>
                        <td className="py-3 px-4 text-slate-600">Generate AI summary using OpenAI (default: false)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Example Code */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-3">Example Usage</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* cURL */}
                  <div>
                    <h4 className="text-sm font-medium text-slate-700 mb-2">cURL</h4>
                    <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                      <pre className="text-slate-100 text-xs">
{`curl -X POST /api/scrape \\
  -H "Content-Type: application/json" \\
  -d '{
    "url": "https://example.com",
    "timeout": 15,
    "summarizeContent": true
  }'`}
                      </pre>
                    </div>
                  </div>

                  {/* JavaScript */}
                  <div>
                    <h4 className="text-sm font-medium text-slate-700 mb-2">JavaScript</h4>
                    <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                      <pre className="text-slate-100 text-xs">
{`const response = await fetch('/api/scrape', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    url: 'https://example.com',
    timeout: 15,
    summarizeContent: true
  })
});

const data = await response.json();`}
                      </pre>
                    </div>
                  </div>
                </div>
              </div>

              {/* Response Format */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-3">Response Format</h3>
                <div className="bg-slate-900 rounded-lg p-4 overflow-x-auto">
                  <pre className="text-slate-100 text-sm">
{`{
  "success": true,
  "data": {
    "url": "https://example.com",
    "title": "Example Domain",
    "metaDescription": "This domain is for use...",
    "publishDate": "2025-06-13T00:00:00.000Z",
    "content": "Example Domain This domain is...",
    "contentLength": 189,
    "summary": "AI-generated summary...",
    "screenshot": {
      "format": "png",
      "encoding": "base64",
      "data": "iVBORw0KGgoAAAANSUhEUgAA...",
      "size": "28KB",
      "dimensions": { "width": 1920, "height": 1080 }
    },
    "extractionTime": "5.3s",
    "timestamp": "2025-06-16T19:13:18.123Z"
  },
  "metadata": {
    "userAgent": "Mozilla/5.0 (compatible; PlaywrightBot/1.0)",
    "viewport": { "width": 1920, "height": 1080 },
    "redirects": 0
  }
}`}
                  </pre>
                </div>
              </div>

              {/* Rate Limits */}
              <div>
                <h3 className="text-lg font-medium text-slate-900 mb-3">Important Notes</h3>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <ul className="space-y-2 text-sm text-amber-800">
                    <li>• Screenshots are returned as base64-encoded PNG images</li>
                    <li>• AI summarization requires OpenAI API key configuration</li>
                    <li>• Typical response times range from 3-20 seconds depending on page complexity</li>
                    <li>• Large pages may result in multi-megabyte responses due to screenshots</li>
                    <li>• The scraper respects robots.txt and implements reasonable delays</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
