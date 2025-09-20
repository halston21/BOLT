import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import type { Book } from "@shared/schema";

export default function BookRecommendations() {
  const { data: books, isLoading } = useQuery<Book[]>({
    queryKey: ["/api/books"],
  });

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      "Essential": "bg-green-500/20 text-green-400",
      "Critical": "bg-red-500/20 text-red-400",
      "Foundation": "bg-blue-500/20 text-blue-400",
      "Advanced": "bg-purple-500/20 text-purple-400",
      "Future": "bg-yellow-500/20 text-yellow-400",
      "Current": "bg-orange-500/20 text-orange-400",
    };
    return colors[category] || "bg-secondary text-secondary-foreground";
  };

  return (
    <section id="books" className="py-16 md:py-24 bg-card" data-testid="book-recommendations">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="books-title">
            Essential Reading
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="books-subtitle">
            Essential reading to understand Bitcoin's role in the economic movement
          </p>
        </div>

        <div className="max-w-4xl mx-auto" data-testid="books-list">
          {isLoading ? (
            <div className="space-y-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="bg-background rounded-lg p-6 border border-border">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <Skeleton className="h-6 w-3/4 mb-2" />
                      <Skeleton className="h-4 w-1/2 mb-3" />
                      <Skeleton className="h-16 w-full mb-3" />
                      <Skeleton className="h-6 w-20" />
                    </div>
                    <Skeleton className="h-8 w-24 ml-4" />
                  </div>
                </div>
              ))}
            </div>
          ) : books ? (
            <div className="space-y-6">
              {books.map((book, index) => (
                <div 
                  key={book.id} 
                  className="bg-background rounded-lg p-6 border border-border hover:border-muted transition-colors"
                  data-testid={`book-item-${book.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-2xl font-mono text-muted-foreground">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-xl font-bold" data-testid="book-title">
                          {book.title}
                        </h3>
                      </div>
                      <p className="text-muted-foreground mb-3 ml-11" data-testid="book-author">
                        by {book.author}
                      </p>
                      <p className="text-sm text-muted-foreground mb-4 ml-11 leading-relaxed" data-testid="book-description">
                        {book.description}
                      </p>
                      <div className="ml-11">
                        <span 
                          className={`text-xs px-3 py-1 rounded-full ${getCategoryColor(book.category)}`}
                          data-testid="book-category"
                        >
                          {book.category}
                        </span>
                      </div>
                    </div>
                    <div className="ml-6">
                      <Button 
                        variant="outline" 
                        size="sm"
                        className="text-primary border-primary hover:bg-primary hover:text-primary-foreground"
                        onClick={() => {
                          if (book.amazonUrl) {
                            window.open(book.amazonUrl, '_blank');
                          } else {
                            // Search for the book on Amazon
                            const searchQuery = encodeURIComponent(`${book.title} ${book.author}`);
                            window.open(`https://www.amazon.com/s?k=${searchQuery}`, '_blank');
                          }
                        }}
                        data-testid="book-read-more"
                      >
                        Read More <ExternalLink className="w-3 h-3 ml-2" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-destructive" data-testid="books-error">
              Unable to load book recommendations
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
