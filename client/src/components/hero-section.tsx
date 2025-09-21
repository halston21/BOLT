import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import LightningLogo from "./lightning-logo";
import type { BitcoinData } from "@shared/schema";

export default function HeroSection() {
  const { data: bitcoinData, isLoading } = useQuery<BitcoinData>({
    queryKey: ["/api/bitcoin"],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(price);
  };

  const formatChange = (change: number) => {
    const sign = change >= 0 ? "+" : "";
    return `${sign}${change.toFixed(2)}%`;
  };

  const formatChangeAmount = (price: number, changePercent: number) => {
    const changeAmount = (price * changePercent) / 100;
    const sign = changeAmount >= 0 ? "+" : "";
    return `${sign}${formatPrice(Math.abs(changeAmount))}`;
  };

  const formatBlockHeight = (blockHeight: number) => {
    return new Intl.NumberFormat("en-US").format(blockHeight);
  };

  return (
    <section className="relative py-16 md:py-24 overflow-hidden" data-testid="hero-section">
      
      <div className="container mx-auto px-4 text-center relative z-10">
        <div className="fade-in">
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6" data-testid="hero-title">
            <span className="text-muted-foreground">Macro Insights</span>
            <br />
            <span className="text-primary">at Lightning Speed</span>
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-6 max-w-3xl mx-auto" data-testid="hero-subtitle">
            Charge into the future of finance. Track the economic storm.
          </p>
          
          <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-3xl mx-auto font-bold" data-testid="hero-tagline">
            Stay Bolted.
          </p>
          
          {/* Bitcoin Hero Price Card */}
          <div className="bg-card border border-border rounded-lg p-8 md:p-12 max-w-2xl mx-auto mb-12 metric-card" data-testid="bitcoin-price-card">
            <div className="text-center">
              <div className="text-muted-foreground text-lg mb-2">Bitcoin Price</div>
              
              {isLoading ? (
                <div className="space-y-4">
                  <Skeleton className="h-16 md:h-20 w-64 mx-auto" />
                  <div className="flex items-center justify-center space-x-4">
                    <Skeleton className="h-4 w-16" />
                    <Skeleton className="h-4 w-8" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
              ) : bitcoinData ? (
                <>
                  <div className="text-5xl md:text-7xl font-mono font-bold text-primary mb-4" data-testid="bitcoin-price">
                    {formatPrice(bitcoinData.price)}
                  </div>
                  <div className="flex items-center justify-center space-x-4 text-sm">
                    <span 
                      className={`font-mono ${
                        bitcoinData.changePercent24h >= 0 ? "text-green-400" : "text-red-400"
                      }`}
                      data-testid="bitcoin-change-percent"
                    >
                      {formatChange(bitcoinData.changePercent24h)}
                    </span>
                    <span className="text-muted-foreground">24h</span>
                    <span 
                      className={`font-mono ${
                        bitcoinData.changePercent24h >= 0 ? "text-green-400" : "text-red-400"
                      }`}
                      data-testid="bitcoin-change-amount"
                    >
                      {formatChangeAmount(bitcoinData.price, bitcoinData.changePercent24h)}
                    </span>
                  </div>
                  {/* Block Height */}
                  {bitcoinData.blockHeight && (
                    <div className="mt-4 text-center">
                      <div className="text-muted-foreground text-sm mb-1">Block Height</div>
                      <div className="text-2xl font-mono font-bold text-primary" data-testid="bitcoin-block-height">
                        {formatBlockHeight(bitcoinData.blockHeight)}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="text-destructive" data-testid="bitcoin-error">
                  Unable to load Bitcoin price data
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
