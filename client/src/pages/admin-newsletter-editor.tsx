import { useEffect, useState } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ArrowLeft, Save, Eye } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import LightningLogo from "@/components/lightning-logo";
import { insertNewsletterArticleSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import type { z } from "zod";
import type { NewsletterArticle } from "@shared/schema";

type NewsletterFormData = z.infer<typeof insertNewsletterArticleSchema>;

const newsletterCategories = [
  "Market Analysis",
  "Federal Reserve", 
  "Bitcoin",
  "Economic News",
  "Macro Update"
];

export default function AdminNewsletterEditor() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const isEditing = params.id !== "new";
  const [showPreview, setShowPreview] = useState(false);

  const { data: article, isLoading } = useQuery<NewsletterArticle>({
    queryKey: ["/api/admin/newsletter-articles", params.id],
    enabled: isEditing,
  });

  const form = useForm<NewsletterFormData>({
    resolver: zodResolver(insertNewsletterArticleSchema.extend({
      publishedAt: insertNewsletterArticleSchema.shape.publishedAt.optional(),
    })),
    defaultValues: {
      title: "",
      excerpt: "",
      readTime: "",
      category: "",
      featured: false,
      publishedAt: new Date(),
    },
  });

  // Load article data when editing
  useEffect(() => {
    if (article && isEditing) {
      form.reset({
        title: article.title,
        excerpt: article.excerpt,
        readTime: article.readTime,
        category: article.category,
        featured: article.featured,
        publishedAt: new Date(article.publishedAt),
      });
    }
  }, [article, isEditing, form]);

  const saveMutation = useMutation({
    mutationFn: (data: NewsletterFormData) => {
      const url = isEditing 
        ? `/api/admin/newsletter-articles/${params.id}`
        : "/api/admin/newsletter-articles";
      const method = isEditing ? "PATCH" : "POST";
      
      return apiRequest(method, url, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/newsletter-articles"] });
      setLocation("/admin");
    },
  });

  const onSubmit = (data: NewsletterFormData) => {
    saveMutation.mutate(data);
  };

  if (isLoading && isEditing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/30">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Button 
                variant="ghost" 
                onClick={() => setLocation("/admin")}
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
              <div className="flex items-center space-x-2">
                <LightningLogo className="w-6 h-6" />
                <span className="text-xl font-mono bolt-text">BOLT</span>
              </div>
              <div className="text-sm text-muted-foreground">
                {isEditing ? "Edit Newsletter Article" : "New Newsletter Article"}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button 
                variant="outline" 
                onClick={() => setShowPreview(true)}
                data-testid="button-preview"
              >
                <Eye className="w-4 h-4 mr-2" />
                Preview
              </Button>
              <Button 
                onClick={form.handleSubmit(onSubmit)}
                disabled={saveMutation.isPending}
                data-testid="button-save"
              >
                <Save className="w-4 h-4 mr-2" />
                {saveMutation.isPending ? "Saving..." : isEditing ? "Update" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {saveMutation.error && (
              <Alert variant="destructive" data-testid="save-error">
                <AlertDescription>
                  {saveMutation.error.message || "Failed to save newsletter article"}
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Storm Watch Article</CardTitle>
                    <CardDescription>
                      Create newsletter content for the Storm Watch section
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder="Enter newsletter article title"
                              data-testid="input-title"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="excerpt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Excerpt</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field}
                              placeholder="Brief excerpt that will appear in Storm Watch"
                              rows={6}
                              data-testid="input-excerpt"
                            />
                          </FormControl>
                          <FormDescription>
                            This excerpt will be displayed in the Storm Watch section
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="readTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Read Time</FormLabel>
                          <FormControl>
                            <Input 
                              {...field}
                              placeholder="5 min read"
                              data-testid="input-read-time"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Publishing</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="featured"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                          <div className="space-y-0.5">
                            <FormLabel>Featured</FormLabel>
                            <FormDescription>
                              Show prominently in Storm Watch section
                            </FormDescription>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-featured"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="publishedAt"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Publish Date</FormLabel>
                          <FormControl>
                            <Input 
                              type="datetime-local"
                              value={field.value instanceof Date && !isNaN(field.value.getTime()) 
                                ? new Date(field.value.getTime() - field.value.getTimezoneOffset() * 60000).toISOString().slice(0, 16) 
                                : ""
                              }
                              onChange={(e) => {
                                const date = new Date(e.target.value);
                                if (!isNaN(date.getTime())) {
                                  field.onChange(date);
                                }
                              }}
                              data-testid="input-publish-date"
                            />
                          </FormControl>
                          <FormDescription>
                            Schedule for future publication
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Categorization</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <FormField
                      control={form.control}
                      name="category"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Category</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-category">
                                <SelectValue placeholder="Select category" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {newsletterCategories.map((category) => (
                                <SelectItem key={category} value={category}>
                                  {category}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        </Form>
      </main>

      {/* Preview Modal */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Newsletter Article Preview</DialogTitle>
            <DialogDescription>
              Preview of how this article will appear in the Storm Watch section
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Article Preview Card */}
            <Card className="border border-border bg-card/50 backdrop-blur-sm">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="text-xs">
                      {form.watch("category") || "Category"}
                    </Badge>
                    {form.watch("featured") && (
                      <Badge className="text-xs bg-primary">
                        Featured
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {form.watch("readTime") || "Read time"}
                  </div>
                </div>
                
                <h3 className="text-lg font-semibold text-foreground mb-3 leading-tight">
                  {form.watch("title") || "Article Title"}
                </h3>
                
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {form.watch("excerpt") || "Article excerpt will appear here..."}
                </p>
                
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                  <div className="text-xs text-muted-foreground">
                    Published: {form.watch("publishedAt") ? 
                      new Date(form.watch("publishedAt")).toLocaleDateString() : 
                      "Today"
                    }
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}