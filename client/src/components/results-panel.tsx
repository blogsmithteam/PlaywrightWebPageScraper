import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import type { ScrapeResponse } from "@shared/schema";
import { Copy, Download, Expand, ExternalLink, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ResultsPanelProps {
  results: ScrapeResponse | null;
  isLoading: boolean;
}

export default function ResultsPanel({ results, isLoading }: ResultsPanelProps) {
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const { toast } = useToast();

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: "Copied!",
        description: `${label} copied to clipboard`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to copy to clipboard",
        variant: "destructive",
      });
    }
  };

  const downloadScreenshot = () => {
    if (results?.data?.screenshot) {
      const link = document.createElement('a');
      link.href = `data:image/png;base64,${results.data.screenshot.data}`;
      link.download = `screenshot-${new Date().getTime()}.png`;
      link.click();
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <Skeleton className="h-6 w-48" />
            <div className="flex space-x-2">
              <Skeleton className="h-6 w-16" />
              <Skeleton className="h-6 w-12" />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="text-center p-3 bg-slate-50 rounded-lg">
                <Skeleton className="h-8 w-16 mx-auto mb-2" />
                <Skeleton className="h-3 w-20 mx-auto" />
              </div>
            ))}
          </div>
          <Skeleton className="h-40 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <ExternalLink className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 mb-2">No Results Yet</h3>
            <p className="text-slate-500">Enter a URL and click "Scrape Page" to see results here.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!results.success) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <div className="space-y-2">
            <p className="font-medium">Scraping Error</p>
            <p>{results.error?.message}</p>
            {results.error?.details && (
              <div className="p-3 bg-red-100 rounded-lg mt-2">
                <code className="text-xs text-red-800 break-all">
                  {results.error.details}
                </code>
              </div>
            )}
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  const data = results.data!;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Extraction Results</CardTitle>
          <div className="flex items-center space-x-2">
            <Badge variant="secondary">200 OK</Badge>
            <span className="text-xs text-slate-500">{data.extractionTime}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center p-3 bg-slate-50 rounded-lg">
            <div className="text-2xl font-bold text-slate-900">{data.contentLength.toLocaleString()}</div>
            <div className="text-xs text-slate-500">Characters</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg">
            <div className="text-2xl font-bold text-slate-900">{data.screenshot.size}</div>
            <div className="text-xs text-slate-500">Screenshot</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg">
            <div className="text-2xl font-bold text-slate-900">{data.extractionTime}</div>
            <div className="text-xs text-slate-500">Load Time</div>
          </div>
          <div className="text-center p-3 bg-slate-50 rounded-lg">
            <div className="text-2xl font-bold text-slate-900">{results.metadata?.redirects || 0}</div>
            <div className="text-xs text-slate-500">Redirects</div>
          </div>
        </div>

        {/* Tabbed Content */}
        <Tabs defaultValue="metadata" className="w-full">
          <TabsList className={`grid w-full ${data.summary ? 'grid-cols-5' : 'grid-cols-4'}`}>
            <TabsTrigger value="metadata">Metadata</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            {data.summary && <TabsTrigger value="summary">Summary</TabsTrigger>}
            <TabsTrigger value="screenshot">Screenshot</TabsTrigger>
            <TabsTrigger value="json">Raw JSON</TabsTrigger>
          </TabsList>

          <TabsContent value="metadata" className="mt-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-slate-700">Page Title</Label>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mt-2">
                  <p className="text-sm text-slate-900">{data.title || "No title found"}</p>
                </div>
              </div>
              <div>
                <Label className="text-sm font-medium text-slate-700">Publish Date</Label>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mt-2">
                  <p className="text-sm text-slate-900">
                    {data.publishDate 
                      ? new Date(data.publishDate).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'long', 
                          day: 'numeric'
                        })
                      : "No date found"
                    }
                  </p>
                </div>
              </div>
            </div>
            
            <div>
              <Label className="text-sm font-medium text-slate-700">Meta Description</Label>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mt-2">
                <p className="text-sm text-slate-900">
                  {data.metaDescription || "No meta description found"}
                </p>
              </div>
            </div>

            <div>
              <Label className="text-sm font-medium text-slate-700">URL Information</Label>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mt-2">
                <div className="flex items-center text-sm text-slate-600">
                  <ExternalLink className="w-4 h-4 mr-2" />
                  <span className="break-all">{data.url}</span>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="content" className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-slate-700">Extracted Text Content</Label>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => copyToClipboard(data.content, "Content")}
              >
                <Copy className="w-4 h-4 mr-1" />
                Copy
              </Button>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-200 max-h-96 overflow-y-auto">
              <pre className="text-sm text-slate-900 whitespace-pre-wrap font-sans">
                {data.content}
              </pre>
            </div>
          </TabsContent>

          {data.summary && (
            <TabsContent value="summary" className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-slate-700">AI-Generated Summary</Label>
                <div className="flex items-center space-x-2">
                  <Badge variant="secondary" className="text-xs">
                    GPT-4o
                  </Badge>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => copyToClipboard(data.summary!, "Summary")}
                  >
                    <Copy className="w-4 h-4 mr-1" />
                    Copy
                  </Button>
                </div>
              </div>
              <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                <p className="text-sm text-slate-900 leading-relaxed">
                  {data.summary}
                </p>
              </div>
            </TabsContent>
          )}

          <TabsContent value="screenshot" className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-slate-700">Page Screenshot</Label>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={downloadScreenshot}
                >
                  <Download className="w-4 h-4 mr-1" />
                  Download
                </Button>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Expand className="w-4 h-4 mr-1" />
                      Full Size
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-[90vw] max-h-[90vh] p-0">
                    <img
                      src={`data:image/png;base64,${data.screenshot.data}`}
                      alt="Full size webpage screenshot"
                      className="w-full h-auto"
                    />
                  </DialogContent>
                </Dialog>
              </div>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <img
                src={`data:image/png;base64,${data.screenshot.data}`}
                alt="Screenshot of webpage"
                className="w-full h-auto cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => setFullscreenImage(`data:image/png;base64,${data.screenshot.data}`)}
              />
            </div>
          </TabsContent>

          <TabsContent value="json" className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium text-slate-700">API Response</Label>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => copyToClipboard(JSON.stringify(results, null, 2), "JSON")}
              >
                <Copy className="w-4 h-4 mr-1" />
                Copy JSON
              </Button>
            </div>
            <div className="p-4 bg-gray-900 rounded-lg border border-slate-200 max-h-96 overflow-y-auto">
              <pre className="text-sm text-green-400 font-mono">
                {JSON.stringify(results, null, 2)}
              </pre>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function Label({ children, className, ...props }: { children: React.ReactNode; className?: string }) {
  return <label className={className} {...props}>{children}</label>;
}
