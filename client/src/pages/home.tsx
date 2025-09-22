import Header from "@/components/header";
import HeroSection from "@/components/hero-section";
import MacroDashboard from "@/components/macro-dashboard";
import HistoricalTrends from "@/components/historical-trends";
import NewsletterHighlights from "@/components/newsletter-highlights";
import GeopoliticalInsights from "@/components/geopolitical-insights";
import BookRecommendations from "@/components/book-recommendations";
import NewsletterSignup from "@/components/newsletter-signup";
import Footer from "@/components/footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <HeroSection />
      <MacroDashboard />
      <HistoricalTrends />
      <NewsletterHighlights />
      <GeopoliticalInsights />
      <BookRecommendations />
      <NewsletterSignup />
      <Footer />
    </div>
  );
}
