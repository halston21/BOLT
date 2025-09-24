import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit, Trash2, Eye, LogOut, Calendar, Check, X, FileText, Newspaper } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle 
} from "@/components/ui/alert-dialog";
import LightningLogo from "@/components/lightning-logo";
import { apiRequest } from "@/lib/queryClient";
import type { DeepDiveArticle, NewsletterArticle } from "@shared/schema";

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [deleteArticleId, setDeleteArticleId] = useState<string | null>(null);
  const [deleteArticleType, setDeleteArticleType] = useState<"deep-dive" | "newsletter" | null>(null);
  const queryClient = useQueryClient();

  const { data: deepDiveArticles, isLoading: deepDiveLoading } = useQuery<DeepDiveArticle[]>({
    queryKey: ["/api/admin/deep-dive-articles"],
  });

  const { data: newsletterArticles, isLoading: newsletterLoading } = useQuery<NewsletterArticle[]>({
    queryKey: ["/api/admin/newsletter-articles"],
  });

  const logoutMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/auth/logout"),
    onSuccess: () => {
      queryClient.clear();
      setLocation("/admin/login");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: ({ id, type }: { id: string, type: "deep-dive" | "newsletter" }) => {
      const endpoint = type === "deep-dive" 
        ? `/api/admin/deep-dive-articles/${id}`
        : `/api/admin/newsletter-articles/${id}`;
      return apiRequest("DELETE", endpoint);
    },
    onSuccess: (_, { type }) => {
      if (type === "deep-dive") {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/deep-dive-articles"] });
        queryClient.invalidateQueries({ queryKey: ["/api/deep-dive-articles/featured"] });
      } else {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/newsletter-articles"] });
        queryClient.invalidateQueries({ queryKey: ["/api/newsletter-articles/featured"] });
      }
      setDeleteArticleId(null);
      setDeleteArticleType(null);
    },
  });

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Legislation": "bg-blue-500/20 text-blue-400 border-blue-500/30",
      "Geopolitics": "bg-red-500/20 text-red-400 border-red-500/30", 
      "Macro Economics": "bg-green-500/20 text-green-400 border-green-500/30",
      "Energy": "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
      "Technology": "bg-purple-500/20 text-purple-400 border-purple-500/30",
    };
    return colors[category] || "bg-secondary text-secondary-foreground border-border";
  };

  const getPublishStatus = (article: DeepDiveArticle) => {
    const now = new Date();
    const publishDate = new Date(article.publishedAt);
    
    if (!article.isPublished) {
      return { status: "draft", label: "Draft", icon: Edit };
    } else if (publishDate > now) {
      return { status: "scheduled", label: "Scheduled", icon: Calendar };
    } else {
      return { status: "published", label: "Published", icon: Check };
    }
  };

  const getNewsletterStatus = (article: NewsletterArticle) => {
    const now = new Date();
    const publishDate = new Date(article.publishedAt);
    
    if (publishDate > now) {
      return { status: "scheduled", label: "Scheduled", icon: Calendar };
    } else {
      return { status: "published", label: "Published", icon: Check };
    }
  };

  const handleDelete = (id: string, type: "deep-dive" | "newsletter") => {
    setDeleteArticleId(id);
    setDeleteArticleType(type);
  };

  const confirmDelete = () => {
    if (deleteArticleId && deleteArticleType) {
      deleteMutation.mutate({ id: deleteArticleId, type: deleteArticleType });
    }
  };

  if (deepDiveLoading || newsletterLoading) {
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
              <div className="flex items-center space-x-2">
                <LightningLogo className="w-8 h-8" animate />
                <span className="text-2xl font-mono bolt-text">BOLT</span>
              </div>
              <div className="text-sm text-muted-foreground">Admin Dashboard</div>
            </div>
            <Button 
              variant="ghost" 
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Content Management</h1>
          <p className="text-muted-foreground">
            Manage your Deep Dive articles and Storm Watch newsletter content
          </p>
        </div>

        <Tabs defaultValue="deep-dive" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="deep-dive" className="flex items-center space-x-2">
              <FileText className="w-4 h-4" />
              <span>Deep Dive</span>
            </TabsTrigger>
            <TabsTrigger value="storm-watch" className="flex items-center space-x-2">
              <Newspaper className="w-4 h-4" />
              <span>Storm Watch</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="deep-dive" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Deep Dive Articles</h2>
                <p className="text-sm text-muted-foreground">Comprehensive Bitcoin and macro analysis</p>
              </div>
              <Button 
                onClick={() => setLocation("/admin/articles/new")}
                data-testid="button-new-deep-dive"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Deep Dive
              </Button>
            </div>

            {deepDiveArticles && deepDiveArticles.length > 0 ? (
              <div className="grid gap-6">
                {deepDiveArticles.map((article) => {
                  const publishStatus = getPublishStatus(article);
                  const StatusIcon = publishStatus.icon;
                  
                  return (
                <Card key={article.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center space-x-2">
                          <Badge 
                            className={`${getCategoryColor(article.category)} border text-xs`}
                            data-testid={`category-${article.id}`}
                          >
                            {article.category}
                          </Badge>
                          <Badge 
                            variant={publishStatus.status === "published" ? "default" : 
                                   publishStatus.status === "scheduled" ? "secondary" : "outline"}
                            className="text-xs"
                            data-testid={`status-${article.id}`}
                          >
                            <StatusIcon className="w-3 h-3 mr-1" />
                            {publishStatus.label}
                          </Badge>
                          {article.featured && (
                            <Badge variant="outline" className="text-xs">
                              Featured
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-xl" data-testid={`title-${article.id}`}>
                          {article.title}
                        </CardTitle>
                        <CardDescription className="line-clamp-2">
                          {article.description}
                        </CardDescription>
                      </div>
                      <div className="flex items-center space-x-2 ml-4">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => setLocation(`/admin/articles/${article.id}`)}
                          data-testid={`button-edit-${article.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleDelete(article.id, "deep-dive")}
                          data-testid={`button-delete-${article.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center space-x-4">
                        <span>Published: {formatDate(article.publishedAt)}</span>
                        <span>{article.readTime}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        {article.tags && article.tags.slice(0, 3).map((tag, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <div className="text-muted-foreground mb-4">
                    <Edit className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">No deep dive articles yet</h3>
                    <p>Create your first deep dive article to get started.</p>
                  </div>
                  <Button onClick={() => setLocation("/admin/articles/new")}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Article
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="storm-watch" className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold">Storm Watch Newsletter</h2>
                <p className="text-sm text-muted-foreground">Featured content for the weekly newsletter</p>
              </div>
              <Button 
                onClick={() => setLocation("/admin/newsletter/new")}
                data-testid="button-new-newsletter"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Newsletter Article
              </Button>
            </div>

            {newsletterArticles && newsletterArticles.length > 0 ? (
              <div className="grid gap-6">
                {newsletterArticles.map((article) => {
                  const status = getNewsletterStatus(article);
                  const StatusIcon = status.icon;
                  
                  return (
                    <Card key={article.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <div className="space-y-2 flex-1">
                            <div className="flex items-center space-x-2">
                              <Badge 
                                className="bg-orange-500/20 text-orange-400 border-orange-500/30 border text-xs"
                                data-testid={`category-${article.id}`}
                              >
                                {article.category}
                              </Badge>
                              <Badge 
                                variant={status.status === "published" ? "default" : "secondary"}
                                className="text-xs"
                                data-testid={`status-${article.id}`}
                              >
                                <StatusIcon className="w-3 h-3 mr-1" />
                                {status.label}
                              </Badge>
                              {article.featured && (
                                <Badge variant="outline" className="text-xs">
                                  Featured
                                </Badge>
                              )}
                            </div>
                            <CardTitle className="text-xl" data-testid={`title-${article.id}`}>
                              {article.title}
                            </CardTitle>
                            <CardDescription className="line-clamp-2">
                              {article.excerpt}
                            </CardDescription>
                          </div>
                          <div className="flex items-center space-x-2 ml-4">
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => setLocation(`/admin/newsletter/${article.id}`)}
                              data-testid={`button-edit-${article.id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleDelete(article.id, "newsletter")}
                              data-testid={`button-delete-${article.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between text-sm text-muted-foreground">
                          <div className="flex items-center space-x-4">
                            <span>Published: {formatDate(article.publishedAt)}</span>
                            <span>{article.readTime}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card>
                <CardContent className="text-center py-12">
                  <div className="text-muted-foreground mb-4">
                    <Newspaper className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-medium mb-2">No newsletter articles yet</h3>
                    <p>Create your first Storm Watch newsletter article.</p>
                  </div>
                  <Button onClick={() => setLocation("/admin/newsletter/new")}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create First Newsletter Article
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteArticleId} onOpenChange={() => {
        setDeleteArticleId(null);
        setDeleteArticleType(null);
      }}>
        <AlertDialogContent data-testid="delete-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteArticleType === "deep-dive" ? "Deep Dive" : "Newsletter"} Article</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this {deleteArticleType === "deep-dive" ? "deep dive" : "newsletter"} article? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}