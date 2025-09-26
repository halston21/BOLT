import { useQuery } from "@tanstack/react-query";
import { ExternalLink, Clock } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { NewsletterArticle } from "@shared/schema";

export default function NewsletterHighlights() {
  const { data: articles, isLoading } = useQuery<NewsletterArticle[]>({
    queryKey: ["/api/newsletter-articles/featured"],
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Federal Reserve": "bg-blue-500/20 text-blue-400",
      "Market Analysis": "bg-green-500/20 text-green-400",
      "Inflation": "bg-red-500/20 text-red-400",
      "Bitcoin": "bg-orange-500/20 text-orange-400",
      "Macro": "bg-purple-500/20 text-purple-400",
    };
    return colors[category] || "bg-secondary text-secondary-foreground";
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <section className="py-16 md:py-24 bg-background" data-testid="newsletter-highlights">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="highlights-title">
            Lightning Insights
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="highlights-subtitle">
            Quick highlights and key insights from our weekly newsletter
          </p>
        </div>

        <div className="max-w-6xl mx-auto" data-testid="highlights-list">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="bg-card rounded-lg p-6 border border-border">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-3/4" />
                    <div className="flex items-center justify-between pt-4">
                      <Skeleton className="h-4 w-16" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : articles && articles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {articles.map((article) => (
                <div 
                  key={article.id} 
                  className="bg-card rounded-lg p-6 border border-border hover:border-muted transition-colors group"
                  data-testid={`article-${article.id}`}
                >
                  <div className="flex items-start justify-between mb-4">
                    <span 
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(article.category)}`}
                      data-testid={`article-category-${article.id}`}
                    >
                      {article.category}
                    </span>
                    <div className="flex items-center text-xs text-muted-foreground" data-testid={`article-read-time-${article.id}`}>
                      <Clock className="w-3 h-3 mr-1" />
                      {article.readTime}
                    </div>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors" data-testid={`article-title-${article.id}`}>
                    {article.title}
                  </h3>
                  
                  <p className="text-muted-foreground text-sm mb-4 leading-relaxed" data-testid={`article-excerpt-${article.id}`}>
                    {article.excerpt}
                  </p>
                  
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <span className="text-xs text-muted-foreground" data-testid={`article-date-${article.id}`}>
                      {formatDate(article.publishedAt)}
                    </span>
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-primary hover:text-primary/80"
                      data-testid={`article-read-more-${article.id}`}
                      onClick={() => {
                        // For now, just show a placeholder alert
                        alert('Full article coming soon! This is a preview of the newsletter highlights feature.');
                      }}
                    >
                      Read More
                      <ExternalLink className="w-3 h-3 ml-1" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-muted-foreground text-lg" data-testid="no-articles">
                No featured articles available yet. Check back soon for the latest insights.
              </p>
            </div>
          )}
        </div>
        
        {articles && articles.length > 0 && (
          <div className="text-center mt-12">
            <Button 
              variant="outline" 
              size="lg"
              data-testid="view-all-articles"
              onClick={() => {
                const newsletterElement = document.getElementById("newsletter");
                if (newsletterElement) {
                  newsletterElement.scrollIntoView({ behavior: "smooth" });
                }
              }}
            >
              Subscribe for Weekly Updates
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}