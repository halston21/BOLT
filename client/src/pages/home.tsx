import Header from "@/components/header";
import HeroSection from "@/components/hero-section";
import MacroDashboard from "@/components/macro-dashboard";
import LiquidityDashboard from "@/components/liquidity-dashboard";
import HistoricalTrends from "@/components/historical-trends";
import DeepDiveSection from "@/components/deep-dive-section";
import GeopoliticalInsights from "@/components/geopolitical-insights";
import NewsletterSignup from "@/components/newsletter-signup";
import Footer from "@/components/footer";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <HeroSection />
      <MacroDashboard />
      <LiquidityDashboard />
      <HistoricalTrends />
      <DeepDiveSection />
      <GeopoliticalInsights />
      <NewsletterSignup />
      <Footer />
    </div>
  );
}
