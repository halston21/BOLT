import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Clock, Tag, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { DeepDiveArticle } from "@shared/schema";

export default function DeepDiveSection() {
  const { data: articles, isLoading } = useQuery<DeepDiveArticle[]>({
    queryKey: ["/api/deep-dive-articles/featured"],
  });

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

  const handleInternalArticleClick = (article: DeepDiveArticle) => {
    // For articles without external URL, we could implement a modal or internal page
    // For now, we'll show a placeholder message
    console.log('Internal article view not yet implemented for:', article.title);
    // TODO: Implement internal article viewer
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <section className="py-16 md:py-24 bg-card/30" data-testid="deep-dive-section">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="deep-dive-title">
            Deep Dive Analysis
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="deep-dive-subtitle">
            Comprehensive macro and geopolitical intelligence beyond the headlines. 
            In-depth analysis of the forces shaping Bitcoin and the global economy.
          </p>
        </div>

        <div className="max-w-7xl mx-auto" data-testid="deep-dive-list">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="bg-card rounded-lg p-6 border border-border">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Skeleton className="h-6 w-16" />
                      <Skeleton className="h-6 w-20" />
                    </div>
                    <div className="flex items-center justify-between pt-4">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-8 w-24" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : articles && articles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {articles.map((article) => {
                // For external URLs, render as anchor element
                if (article.externalUrl) {
                  return (
                    <a
                      key={article.id}
                      href={article.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-card rounded-lg p-6 border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-lg cursor-pointer group block"
                      data-testid={`deep-dive-article-${article.id}`}
                    >
                      <div className="space-y-4">
                        {/* Category and Read Time */}
                        <div className="flex items-center justify-between">
                          <span 
                            className={`px-3 py-1 rounded-full text-xs font-medium border ${getCategoryColor(article.category)}`}
                            data-testid={`article-category-${article.id}`}
                          >
                            {article.category}
                          </span>
                          <div className="flex items-center text-muted-foreground text-sm">
                            <Clock className="w-4 h-4 mr-1" />
                            <span data-testid={`article-read-time-${article.id}`}>{article.readTime}</span>
                          </div>
                        </div>

                        {/* Title */}
                        <h3 className="text-xl font-bold group-hover:text-primary transition-colors leading-tight" data-testid={`article-title-${article.id}`}>
                          {article.title}
                        </h3>

                        {/* Description */}
                        <p className="text-muted-foreground leading-relaxed line-clamp-3" data-testid={`article-description-${article.id}`}>
                          {article.description}
                        </p>

                        {/* Tags */}
                        {article.tags && article.tags.length > 0 && (
                          <div className="flex flex-wrap gap-2" data-testid={`article-tags-${article.id}`}>
                            {article.tags.slice(0, 3).map((tag, index) => (
                              <div key={index} className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                                <Tag className="w-3 h-3" />
                                {tag}
                              </div>
                            ))}
                            {article.tags.length > 3 && (
                              <div className="text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                                +{article.tags.length - 3} more
                              </div>
                            )}
                          </div>
                        )}

                        {/* Footer */}
                        <div className="flex items-center justify-between pt-4 border-t border-border">
                          <span className="text-sm text-muted-foreground" data-testid={`article-date-${article.id}`}>
                            {formatDate(article.publishedAt)}
                          </span>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                            data-testid={`article-read-button-${article.id}`}
                            asChild
                          >
                            <span>
                              Read Analysis
                              <ExternalLink className="w-4 h-4 ml-2" />
                            </span>
                          </Button>
                        </div>
                      </div>
                    </a>
                  );
                }

                // For internal articles, render as div with click handler
                return (
                  <div
                    key={article.id}
                    className="bg-card rounded-lg p-6 border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-lg cursor-pointer group"
                    onClick={() => handleInternalArticleClick(article)}
                    data-testid={`deep-dive-article-${article.id}`}
                  >
                    <div className="space-y-4">
                      {/* Category and Read Time */}
                      <div className="flex items-center justify-between">
                        <span 
                          className={`px-3 py-1 rounded-full text-xs font-medium border ${getCategoryColor(article.category)}`}
                          data-testid={`article-category-${article.id}`}
                        >
                          {article.category}
                        </span>
                        <div className="flex items-center text-muted-foreground text-sm">
                          <Clock className="w-4 h-4 mr-1" />
                          <span data-testid={`article-read-time-${article.id}`}>{article.readTime}</span>
                        </div>
                      </div>

                      {/* Title */}
                      <h3 className="text-xl font-bold group-hover:text-primary transition-colors leading-tight" data-testid={`article-title-${article.id}`}>
                        {article.title}
                      </h3>

                      {/* Description */}
                      <p className="text-muted-foreground leading-relaxed line-clamp-3" data-testid={`article-description-${article.id}`}>
                        {article.description}
                      </p>

                      {/* Tags */}
                      {article.tags && article.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2" data-testid={`article-tags-${article.id}`}>
                          {article.tags.slice(0, 3).map((tag, index) => (
                            <div key={index} className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                              <Tag className="w-3 h-3" />
                              {tag}
                            </div>
                          ))}
                          {article.tags.length > 3 && (
                            <div className="text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                              +{article.tags.length - 3} more
                            </div>
                          )}
                        </div>
                      )}

                      {/* Footer */}
                      <div className="flex items-center justify-between pt-4 border-t border-border">
                        <span className="text-sm text-muted-foreground" data-testid={`article-date-${article.id}`}>
                          {formatDate(article.publishedAt)}
                        </span>
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
                          data-testid={`article-read-button-${article.id}`}
                        >
                          Read Analysis
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg" data-testid="no-articles">
                No deep dive articles available yet. Check back soon for comprehensive analysis.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}