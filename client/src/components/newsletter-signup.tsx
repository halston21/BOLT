import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import LightningLogo from "./lightning-logo";
import { ExternalLink, Mail, BookOpen } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { Book } from "@shared/schema";

interface NewsletterResponse {
  count: number;
}

export default function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [activeTab, setActiveTab] = useState<"newsletter" | "books">("newsletter");
  const { toast } = useToast();

  // Check for URL hash to determine initial tab
  useEffect(() => {
    if (window.location.hash === '#books') {
      setActiveTab("books");
      // Clear the hash after handling it
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, []);

  const { data: subscriberCount } = useQuery<NewsletterResponse>({
    queryKey: ["/api/newsletter/count"],
  });

  const { data: books, isLoading: booksLoading } = useQuery<Book[]>({
    queryKey: ["/api/books"],
  });

  const subscribeMutation = useMutation({
    mutationFn: async (email: string) => {
      return await apiRequest("POST", "/api/newsletter", { email });
    },
    onSuccess: () => {
      toast({
        title: "⚡ LOCKED IN!",
        description: "Welcome to the BOLT community. You'll receive weekly economic intelligence updates.",
      });
      setEmail("");
      setAgreedToTerms(false);
      queryClient.invalidateQueries({ queryKey: ["/api/newsletter/count"] });
    },
    onError: (error: any) => {
      toast({
        title: "Subscription Failed",
        description: error.message || "Failed to subscribe to newsletter. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast({
        title: "Email Required",
        description: "Please enter your email address.",
        variant: "destructive",
      });
      return;
    }

    if (!agreedToTerms) {
      toast({
        title: "Agreement Required",
        description: "Please agree to receive BOLT updates.",
        variant: "destructive",
      });
      return;
    }

    subscribeMutation.mutate(email);
  };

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
    <section id="newsletter" className="py-16 md:py-24 relative overflow-hidden" data-testid="newsletter-signup">
      <div className="absolute inset-0 flex items-center justify-center opacity-5">
        <LightningLogo className="w-96 h-96" animate />
      </div>
      
      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="newsletter-title">
              {activeTab === "newsletter" ? "Lock Into BOLT" : "Essential Reading"}
            </h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="newsletter-subtitle">
              {activeTab === "newsletter" 
                ? "Join the community tracking the economic storm. Get weekly insights on Bitcoin and macro movements."
                : "Essential reading to understand Bitcoin's role in the economic movement"
              }
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center mb-12">
            <div className="bg-muted/30 p-1 rounded-lg inline-flex" data-testid="tab-navigation">
              <button
                onClick={() => setActiveTab("newsletter")}
                className={`flex items-center gap-2 px-6 py-3 rounded-md transition-colors ${
                  activeTab === "newsletter"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid="newsletter-tab"
              >
                <Mail className="w-4 h-4" />
                Newsletter
              </button>
              <button
                onClick={() => setActiveTab("books")}
                className={`flex items-center gap-2 px-6 py-3 rounded-md transition-colors ${
                  activeTab === "books"
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-testid="books-tab"
              >
                <BookOpen className="w-4 h-4" />
                Essential Reading
              </button>
            </div>
          </div>

          {/* Newsletter Content */}
          {activeTab === "newsletter" && (
            <div className="text-center">
              <div className="bg-card border border-border rounded-lg p-8 md:p-12 max-w-2xl mx-auto">
                <form onSubmit={handleSubmit} className="space-y-6" data-testid="newsletter-form">
                  <div className="space-y-4">
                    <Input
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-6 py-4 bg-input border border-border rounded-lg text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                      data-testid="newsletter-email-input"
                    />
                    
                    <div className="flex items-center space-x-3">
                      <Checkbox
                        id="terms"
                        checked={agreedToTerms}
                        onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                        data-testid="newsletter-terms-checkbox"
                      />
                      <label htmlFor="terms" className="text-sm text-muted-foreground">
                        I agree to receive BOLT updates and understand the economic implications
                      </label>
                    </div>
                  </div>
                  
                  <Button
                    type="submit"
                    disabled={subscribeMutation.isPending}
                    className="w-full cta-button text-primary-foreground px-8 py-4 rounded-lg font-bold text-lg"
                    data-testid="newsletter-submit-button"
                  >
                    {subscribeMutation.isPending ? "LOCKING IN..." : "⚡ LOCK IN"}
                  </Button>
                </form>
                
                <div className="mt-8 flex items-center justify-center space-x-8 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-green-400 rounded-full"></span>
                    <span data-testid="subscriber-count">
                      {subscriberCount ? `${subscriberCount.count.toLocaleString()} subscribers` : "Loading..."}
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 bg-primary rounded-full"></span>
                    <span>Weekly insights</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Books Content */}
          {activeTab === "books" && (
            <div className="max-w-4xl mx-auto" data-testid="books-list">
              {booksLoading ? (
                <div className="space-y-6">
                  {Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="bg-background rounded-lg p-6 border border-border">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <Skeleton className="h-6 w-3/4 mb-2" />
                          <Skeleton className="h-4 w-1/2 mb-3" />
                          <Skeleton className="h-16 w-full mb-3" />
                          <Skeleton className="h-4 w-1/4" />
                        </div>
                        <Skeleton className="h-10 w-24 ml-4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : books && books.length > 0 ? (
                <div className="space-y-6">
                  {books.map((book) => (
                    <div 
                      key={book.id} 
                      className="bg-background rounded-lg p-6 border border-border hover:border-muted transition-colors group"
                      data-testid={`book-${book.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <h3 className="text-xl font-bold group-hover:text-primary transition-colors" data-testid={`book-title-${book.id}`}>
                              {book.title}
                            </h3>
                            <span 
                              className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(book.category)}`}
                              data-testid={`book-category-${book.id}`}
                            >
                              {book.category}
                            </span>
                          </div>
                          <p className="text-muted-foreground mb-3 font-medium" data-testid={`book-author-${book.id}`}>
                            by {book.author}
                          </p>
                          <p className="text-muted-foreground mb-4 leading-relaxed" data-testid={`book-description-${book.id}`}>
                            {book.description}
                          </p>
                        </div>
                        {book.amazonUrl && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.open(book.amazonUrl!, '_blank')}
                            className="ml-6 flex-shrink-0"
                            data-testid={`book-link-${book.id}`}
                          >
                            Get Book
                            <ExternalLink className="w-4 h-4 ml-2" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <p className="text-muted-foreground text-lg" data-testid="no-books">
                    No books available yet. Check back soon for reading recommendations.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
