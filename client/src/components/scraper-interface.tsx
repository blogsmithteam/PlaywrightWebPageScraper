import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { scrapeRequestSchema, type ScrapeRequest, type ScrapeResponse } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Play, Link, ChevronDown, ChevronUp, Clock } from "lucide-react";

interface ScraperInterfaceProps {
  onResults: (results: ScrapeResponse) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

export default function ScraperInterface({ onResults, isLoading, setIsLoading }: ScraperInterfaceProps) {
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const { toast } = useToast();

  const form = useForm<ScrapeRequest>({
    resolver: zodResolver(scrapeRequestSchema),
    defaultValues: {
      url: "",
      timeout: 30,
      waitSelector: "",
      fullPage: true,
      includeImages: true,
      summarizeContent: false,
    },
  });

  const onSubmit = async (data: ScrapeRequest) => {
    setIsLoading(true);
    setProgress(0);
    setStatusMessage("Initializing browser...");

    // Simulate progress updates
    const progressInterval = setInterval(() => {
      setProgress(prev => {
        if (prev < 90) {
          const increment = Math.random() * 15;
          const newProgress = Math.min(prev + increment, 90);
          
          if (newProgress < 25) {
            setStatusMessage("Loading page...");
          } else if (newProgress < 50) {
            setStatusMessage("Extracting page metadata...");
          } else if (newProgress < 75) {
            setStatusMessage("Capturing screenshot...");
          } else {
            setStatusMessage("Processing content...");
          }
          
          return newProgress;
        }
        return prev;
      });
    }, 500);

    try {
      const response = await apiRequest("POST", "/api/scrape", data);
      const result = await response.json() as ScrapeResponse;
      
      clearInterval(progressInterval);
      setProgress(100);
      setStatusMessage("Complete!");
      
      onResults(result);
      
      if (result.success) {
        toast({
          title: "Success",
          description: "Page scraped successfully!",
        });
      } else {
        toast({
          title: "Scraping Failed", 
          description: result.error?.message || "An error occurred",
          variant: "destructive",
        });
      }
    } catch (error) {
      clearInterval(progressInterval);
      setProgress(0);
      setStatusMessage("");
      
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to scrape page",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setTimeout(() => {
        setProgress(0);
        setStatusMessage("");
      }, 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* API Configuration Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">API Request</CardTitle>
            <Badge variant="secondary">POST</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {/* URL Input */}
            <div>
              <Label htmlFor="url" className="text-sm font-medium text-slate-700">
                Target URL
              </Label>
              <div className="relative mt-2">
                <Input
                  id="url"
                  type="url"
                  placeholder="https://example.com"
                  {...form.register("url")}
                  className="pr-10"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  <Link className="w-4 h-4 text-slate-400" />
                </div>
              </div>
              {form.formState.errors.url && (
                <p className="text-sm text-red-600 mt-1">{form.formState.errors.url.message}</p>
              )}
            </div>

            {/* Advanced Options */}
            <div className="border-t border-slate-200 pt-4">
              <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
                <CollapsibleTrigger className="flex items-center justify-between w-full text-sm font-medium text-slate-700 hover:text-slate-900">
                  <span>Advanced Options</span>
                  {advancedOpen ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </CollapsibleTrigger>
                
                <CollapsibleContent className="mt-4 space-y-4">
                  <div>
                    <Label htmlFor="timeout" className="text-sm font-medium text-slate-700">
                      Timeout (seconds)
                    </Label>
                    <Input
                      id="timeout"
                      type="number"
                      min="5"
                      max="120"
                      {...form.register("timeout", { valueAsNumber: true })}
                      className="mt-2"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="waitSelector" className="text-sm font-medium text-slate-700">
                      Wait for Selector
                    </Label>
                    <Input
                      id="waitSelector"
                      placeholder="body, .content, etc."
                      {...form.register("waitSelector")}
                      className="mt-2"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="fullPage"
                      checked={form.watch("fullPage")}
                      onCheckedChange={(checked) => form.setValue("fullPage", checked as boolean)}
                    />
                    <Label htmlFor="fullPage" className="text-sm text-slate-700">
                      Full page screenshot
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="includeImages"
                      checked={form.watch("includeImages")}
                      onCheckedChange={(checked) => form.setValue("includeImages", checked as boolean)}
                    />
                    <Label htmlFor="includeImages" className="text-sm text-slate-700">
                      Include images
                    </Label>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="summarizeContent"
                      checked={form.watch("summarizeContent")}
                      onCheckedChange={(checked) => form.setValue("summarizeContent", checked as boolean)}
                    />
                    <Label htmlFor="summarizeContent" className="text-sm text-slate-700">
                      Generate AI summary (uses OpenAI)
                    </Label>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </div>

            <Button type="submit" disabled={isLoading} className="w-full">
              <Play className="w-4 h-4 mr-2" />
              {isLoading ? "Scraping..." : "Scrape Page"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Status Card */}
      {isLoading && (
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-slate-700">Status</span>
              <Badge variant="secondary">
                <Clock className="w-3 h-3 mr-1" />
                Processing...
              </Badge>
            </div>
            <Progress value={progress} className="mb-2" />
            <p className="text-xs text-slate-500">{statusMessage}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
