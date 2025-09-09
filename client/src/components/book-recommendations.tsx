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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" data-testid="books-grid">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="bg-background rounded-lg p-6 border border-border">
                <Skeleton className="h-48 w-full mb-4" />
                <Skeleton className="h-6 w-3/4 mb-2" />
                <Skeleton className="h-4 w-1/2 mb-2" />
                <Skeleton className="h-16 w-full mb-4" />
                <div className="flex items-center justify-between">
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-4 w-16" />
                </div>
              </div>
            ))
          ) : books ? (
            books.map((book) => (
              <div 
                key={book.id} 
                className="book-card bg-background rounded-lg p-6 border border-border"
                data-testid={`book-card-${book.id}`}
              >
                <div className="h-48 bg-secondary rounded-lg mb-4 flex items-center justify-center">
                  {book.imageUrl ? (
                    <img 
                      src={book.imageUrl} 
                      alt={book.title}
                      className="w-24 h-32 object-cover rounded"
                    />
                  ) : (
                    <div className="w-24 h-32 bg-muted rounded flex items-center justify-center">
                      <span className="text-xs text-muted-foreground text-center p-2">
                        {book.title}
                      </span>
                    </div>
                  )}
                </div>
                
                <h3 className="text-xl font-bold mb-2" data-testid="book-title">
                  {book.title}
                </h3>
                <p className="text-muted-foreground mb-2" data-testid="book-author">
                  by {book.author}
                </p>
                <p className="text-sm text-muted-foreground mb-4 line-clamp-3" data-testid="book-description">
                  {book.description}
                </p>
                
                <div className="flex items-center justify-between">
                  <span 
                    className={`text-sm px-3 py-1 rounded ${getCategoryColor(book.category)}`}
                    data-testid="book-category"
                  >
                    {book.category}
                  </span>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    className="text-primary hover:text-primary/80 p-0"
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
                    Read More <ExternalLink className="w-3 h-3 ml-1" />
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center text-destructive" data-testid="books-error">
              Unable to load book recommendations
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
