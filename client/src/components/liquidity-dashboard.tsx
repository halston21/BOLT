import { useQuery } from "@tanstack/react-query";
import { TrendingUp, TrendingDown, DollarSign, Building2, Zap } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import type { StablecoinSupply, EtfFlow, FundingRate } from "@shared/schema";

export default function LiquidityDashboard() {
  const { data: stablecoins, isLoading: stablecoinsLoading } = useQuery<StablecoinSupply[]>({
    queryKey: ["/api/liquidity/stablecoins"],
    refetchInterval: 300000, // Refetch every 5 minutes
  });

  const { data: etfFlows, isLoading: etfLoading } = useQuery<EtfFlow[]>({
    queryKey: ["/api/liquidity/etf-flows"],
    refetchInterval: 300000, // Refetch every 5 minutes
  });

  const { data: fundingRates, isLoading: fundingLoading } = useQuery<FundingRate[]>({
    queryKey: ["/api/liquidity/funding-rates"],
    refetchInterval: 60000, // Refetch every minute
  });

  const formatNumber = (num: number | undefined | null, decimals = 2) => {
    if (!num) return "0";
    if (num >= 1e9) return `$${(num / 1e9).toFixed(decimals)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(decimals)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(decimals)}K`;
    return `$${num.toFixed(decimals)}`;
  };

  const formatBTC = (num: number | undefined | null) => {
    if (!num) return "0 BTC";
    return `${num.toLocaleString()} BTC`;
  };

  const formatFundingRate = (rate: number | undefined | null) => {
    if (!rate) return "0%";
    return `${(rate * 100).toFixed(4)}%`;
  };

  return (
    <section className="py-16 md:py-24 bg-background" data-testid="liquidity-dashboard">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="liquidity-title">
            Liquidity & Flows
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="liquidity-subtitle">
            Track crypto liquidity, institutional flows, and market positioning in real-time
          </p>
        </div>

        {/* Stablecoin Supply */}
        <div className="mb-16">
          <div className="flex items-center gap-3 mb-8">
            <DollarSign className="w-6 h-6 text-primary" />
            <h3 className="text-2xl font-bold" data-testid="stablecoin-section-title">
              Stablecoin Supply
            </h3>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Liquidity Indicator
            </span>
          </div>
          <p className="text-muted-foreground mb-6">
            Total stablecoin supply represents available "dry powder" for Bitcoin purchases. Rising supply typically signals incoming liquidity.
          </p>

          {stablecoinsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="bg-card p-6 rounded-lg border border-border">
                  <Skeleton className="h-24 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="stablecoin-grid">
              {stablecoins?.map((coin) => (
                <div
                  key={coin.id}
                  className="bg-card p-6 rounded-lg border border-border hover:border-muted transition-colors"
                  data-testid={`stablecoin-${coin.symbol.toLowerCase()}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-lg font-bold text-foreground">{coin.symbol}</h4>
                      <p className="text-sm text-muted-foreground">Total Supply</p>
                    </div>
                    <div className={`flex items-center gap-1 ${
                      (coin.changePercent24h || 0) >= 0 ? "text-green-400" : "text-red-400"
                    }`}>
                      {(coin.changePercent24h || 0) >= 0 ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <TrendingDown className="w-4 h-4" />
                      )}
                      <span className="text-sm font-medium">
                        {(coin.changePercent24h || 0) >= 0 ? "+" : ""}{(coin.changePercent24h || 0).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold text-foreground">
                        {formatNumber(coin.supply, 2)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">24h Change</span>
                      <span className={
                        (coin.change24h || 0) >= 0 ? "text-green-400" : "text-red-400"
                      }>
                        {(coin.change24h || 0) >= 0 ? "+" : ""}{formatNumber(coin.change24h || 0)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-border">
                      <p className="text-xs text-muted-foreground">
                        {(coin.changePercent24h || 0) > 0 
                          ? "📈 Increasing supply means more buying power entering the market"
                          : "📉 Decreasing supply suggests capital leaving crypto ecosystem"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ETF Flows */}
        <div className="mb-16">
          <div className="flex items-center gap-3 mb-8">
            <Building2 className="w-6 h-6 text-primary" />
            <h3 className="text-2xl font-bold" data-testid="etf-section-title">
              Bitcoin ETF Flows
            </h3>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">
              Institutional Signal
            </span>
          </div>
          <p className="text-muted-foreground mb-6">
            Daily ETF flows show institutional sentiment. Consistent inflows signal growing institutional adoption and long-term conviction.
          </p>

          {etfLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-card p-6 rounded-lg border border-border">
                  <Skeleton className="h-32 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="etf-grid">
              {etfFlows?.filter(etf => etf.ticker !== 'ARKB').slice(0, 6).map((etf) => (
                <div
                  key={etf.id}
                  className="bg-card p-6 rounded-lg border border-border hover:border-muted transition-colors"
                  data-testid={`etf-${etf.ticker.toLowerCase()}`}
                >
                  <div className="mb-4">
                    <h4 className="text-lg font-bold text-foreground">{etf.ticker}</h4>
                    <p className="text-sm text-muted-foreground">{etf.name}</p>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Assets Under Management</p>
                      <p className="text-xl font-bold text-foreground">{formatNumber(etf.aum)}</p>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">BTC Holdings</p>
                        <p className="text-sm font-semibold text-foreground">{formatBTC(etf.btcHoldings)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Daily Flow</p>
                        <p className={`text-sm font-semibold ${
                          (etf.dailyFlow || 0) >= 0 ? "text-green-400" : "text-red-400"
                        }`}>
                          {(etf.dailyFlow || 0) >= 0 ? "+" : ""}{etf.dailyFlow?.toFixed(2) || "0"} BTC
                        </p>
                      </div>
                    </div>
                    
                    <div className="pt-2 border-t border-border">
                      <p className="text-xs text-muted-foreground">
                        {(etf.dailyFlow || 0) > 0 
                          ? "⬆️ Positive flows indicate institutional accumulation"
                          : (etf.dailyFlow || 0) < 0
                          ? "⬇️ Negative flows suggest institutional distribution"
                          : "➡️ Neutral flows, no significant institutional movement"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Funding Rates */}
        <div>
          <div className="flex items-center gap-3 mb-8">
            <Zap className="w-6 h-6 text-primary" />
            <h3 className="text-2xl font-bold" data-testid="funding-section-title">
              Derivatives Funding Rates
            </h3>
            <span className="px-3 py-1 rounded-full text-xs font-medium bg-orange-500/10 text-orange-400 border border-orange-500/20">
              Market Positioning
            </span>
          </div>
          <p className="text-muted-foreground mb-6">
            Funding rates show the cost to hold leveraged positions. High positive rates mean traders are paying to be long (bullish), while negative rates mean paying to be short (bearish).
          </p>

          {fundingLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="bg-card p-6 rounded-lg border border-border">
                  <Skeleton className="h-24 w-full" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6" data-testid="funding-grid">
              {fundingRates?.map((rate) => (
                <div
                  key={rate.id}
                  className="bg-card p-6 rounded-lg border border-border hover:border-muted transition-colors"
                  data-testid={`funding-${rate.exchange.toLowerCase()}`}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h4 className="text-lg font-bold text-foreground">{rate.exchange}</h4>
                      <p className="text-sm text-muted-foreground">{rate.symbol}</p>
                    </div>
                    <div className={`text-right ${
                      (rate.fundingRate || 0) >= 0.0001 ? "text-green-400" : 
                      (rate.fundingRate || 0) <= -0.0001 ? "text-red-400" : 
                      "text-muted-foreground"
                    }`}>
                      <p className="text-2xl font-bold">{formatFundingRate(rate.fundingRate)}</p>
                      <p className="text-xs">8h Rate</p>
                    </div>
                  </div>
                  
                  <div className="pt-3 border-t border-border">
                    <p className="text-xs text-muted-foreground">
                      {(rate.fundingRate || 0) >= 0.0001
                        ? "📈 Positive rate: Longs paying shorts. Market is bullish but potentially overleveraged."
                        : (rate.fundingRate || 0) <= -0.0001
                        ? "📉 Negative rate: Shorts paying longs. Market is bearish with high short interest."
                        : "➡️ Neutral rate: Balanced positioning between longs and shorts."}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Bitcoin Lens Explanation */}
        <div className="mt-12 p-6 bg-card border border-border rounded-lg">
          <h4 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Zap className="w-5 h-5 text-primary" />
            Bitcoin Lens: Understanding Liquidity & Flows
          </h4>
          <div className="space-y-3 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Stablecoin Supply:</strong> Acts as a liquidity reservoir. When supply increases, it signals new capital entering crypto markets, often flowing into Bitcoin.
            </p>
            <p>
              <strong className="text-foreground">ETF Flows:</strong> Direct indicator of institutional demand. Sustained inflows show "smart money" accumulating Bitcoin for long-term holds.
            </p>
            <p>
              <strong className="text-foreground">Funding Rates:</strong> Reveals trader sentiment and leverage. High positive rates warn of overleveraged longs (potential for sharp correction), while negative rates show excessive bearishness (potential for short squeeze).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
