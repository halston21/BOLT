import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import LightningLogo from "./lightning-logo";

interface NewsletterResponse {
  count: number;
}

export default function NewsletterSignup() {
  const [email, setEmail] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const { toast } = useToast();

  const { data: subscriberCount } = useQuery<NewsletterResponse>({
    queryKey: ["/api/newsletter/count"],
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

  return (
    <section id="newsletter" className="py-16 md:py-24 relative overflow-hidden" data-testid="newsletter-signup">
      <div className="absolute inset-0 flex items-center justify-center opacity-5">
        <LightningLogo className="w-96 h-96" animate />
      </div>
      
      <div className="container mx-auto px-4 text-center relative z-10">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="newsletter-title">
            Lock Into BOLT
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto" data-testid="newsletter-subtitle">
            Join the community tracking the economic storm. Get weekly insights on Bitcoin and macro movements.
          </p>
          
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
      </div>
    </section>
  );
}
