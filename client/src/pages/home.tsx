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
      </div>
    </div>
  );
}
