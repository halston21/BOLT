import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, ChevronDown, ChevronUp } from "lucide-react";
import type { MacroMetric, Correlation } from "@shared/schema";

export default function MacroDashboard() {
  const [selectedCorrelation, setSelectedCorrelation] = useState<string>("Gold");
  const [showAllMetrics, setShowAllMetrics] = useState<boolean>(false);
  
  const { data: macroMetrics, isLoading: metricsLoading } = useQuery<MacroMetric[]>({
    queryKey: ["/api/macro-metrics"],
    refetchInterval: 60000, // Refetch every minute
  });

  const { data: correlations, isLoading: correlationsLoading } = useQuery<Correlation[]>({
    queryKey: ["/api/correlations"],
    refetchInterval: 300000, // Refetch every 5 minutes
  });

  const getChangeColorClass = (changeType: string | null) => {
    switch (changeType) {
      case "positive":
        return "text-green-400";
      case "negative":
        return "text-red-400";
      default:
        return "text-muted-foreground";
    }
  };

  const formatCorrelation = (correlation: number) => {
    const sign = correlation >= 0 ? "+" : "";
    return `${sign}${correlation.toFixed(2)}`;
  };

  const getCorrelationColor = (correlation: number) => {
    if (correlation > 0.3) return "text-green-400";
    if (correlation < -0.3) return "text-red-400";
    return "text-yellow-400";
  };

  const getMetricExplanation = (name: string): string => {
    const explanations: { [key: string]: string } = {
      // Stock Indices
      "S&P 500": "When stocks rise, risk appetite increases, often boosting Bitcoin as investors seek higher returns",
      "SPX": "When stocks rise, risk appetite increases, often boosting Bitcoin as investors seek higher returns", 
      "NASDAQ": "Tech-heavy index closely tied to Bitcoin; when tech stocks rally, crypto typically follows",
      "VIX": "Fear gauge - high volatility often drives investors to both cash and Bitcoin as alternative stores of value",
      "Dow Jones": "Traditional market health indicator; strong performance can signal institutional confidence in risk assets",
      "Russell 2000": "Small-cap performance reflects broader risk appetite that extends to Bitcoin",
      
      // Precious Metals & Commodities
      "Gold": "Traditional store of value - when gold rises, it validates Bitcoin's digital gold narrative",
      "Silver": "Industrial metal that tracks inflation fears, correlating with Bitcoin's hedge properties",
      "Oil": "Energy prices drive inflation expectations; higher oil can make Bitcoin attractive as an inflation hedge",
      "WTI Crude": "Energy costs impact mining profitability and overall inflation, affecting Bitcoin demand",
      "Brent Crude": "Global oil benchmark affecting worldwide inflation and Bitcoin mining economics",
      
      // Treasury & Interest Rates  
      "10Y Treasury": "Bond yields compete with Bitcoin for investment capital; rising yields can pressure crypto prices",
      "2Y Treasury": "Short-term rates signal Fed policy direction, impacting Bitcoin's appeal as a monetary alternative",
      "10Y-2Y Spread": "Yield curve shape predicts economic cycles; inversions often drive alternative asset demand",
      "30Y Treasury": "Long-term rates affect Bitcoin's valuation relative to traditional long-term investments",
      "Treasury Yield": "Government bond returns compete directly with Bitcoin's potential returns",
      
      // Currency & Inflation
      "DXY": "Dollar strength makes Bitcoin more expensive globally and reduces demand from international buyers",
      "CPI": "Consumer prices directly measure the inflation that Bitcoin aims to hedge against",
      "Core CPI": "Underlying inflation trends without volatile items; persistent rises validate Bitcoin's monetary policy critique",
      "PPI": "Producer prices lead consumer prices; rising PPI suggests future inflation that benefits hard assets",
      
      // Default fallback
      "default": "Economic indicator that influences market sentiment and capital flows affecting Bitcoin adoption"
    };

    // Check for exact match first
    if (explanations[name]) return explanations[name];
    
    // Check for partial matches
    for (const [key, explanation] of Object.entries(explanations)) {
      if (name.toLowerCase().includes(key.toLowerCase()) || key.toLowerCase().includes(name.toLowerCase())) {
        return explanation;
      }
    }
    
    return explanations["default"];
  };

  return (
    <section id="dashboard" className="py-16 md:py-24 bg-background" data-testid="macro-dashboard">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="dashboard-title">
            Macro Intelligence
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="dashboard-subtitle">
            Track the economic indicators that move markets and shape the future
          </p>
        </div>

        {/* Macro Metrics Grid */}
        {/* Desktop: Show all metrics */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12" data-testid="metrics-grid-desktop">
          {metricsLoading ? (
            Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="bg-background rounded-lg p-6 border border-border">
                <div className="flex items-center justify-between mb-4">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-4 w-16" />
                </div>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))
          ) : macroMetrics ? (
            macroMetrics
              .filter((metric) => metric.name !== "GBP/USD" && metric.name !== "Copper" && metric.name !== "BTC Fear & Greed" && metric.name !== "JPY/USD" && metric.name !== "EUR/USD" && metric.name !== "Fed Funds Futures" && metric.name !== "Fed Funds Rate")
              .sort((a, b) => {
                const getMetricOrder = (name: string) => {
                  // Indices first
                  if (name.includes("S&P") || name.includes("SPX") || name.includes("Nasdaq") || name.includes("NASDAQ") || name.includes("VIX") || name.includes("Dow") || name.includes("Russell")) return 1;
                  // Oil and metals second
                  if (name.includes("Oil") || name.includes("Gold") || name.includes("Silver") || name.includes("WTI") || name.includes("Brent")) return 2;
                  // Treasuries third
                  if (name.includes("Treasury") || name.includes("Yield") || name.includes("10Y") || name.includes("2Y") || name.includes("Spread")) return 3;
                  // Everything else last
                  return 4;
                };
                
                const orderA = getMetricOrder(a.name);
                const orderB = getMetricOrder(b.name);
                
                if (orderA !== orderB) {
                  return orderA - orderB;
                }
                
                // Within same category, sort alphabetically
                return a.name.localeCompare(b.name);
              })
              .map((metric) => (
                <div 
                  key={metric.id} 
                  className="bg-background rounded-lg p-6 metric-card group relative"
                  data-testid={`metric-card-${metric.name.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold" data-testid="metric-name">
                      {metric.name}
                    </h3>
                    <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded" data-testid="metric-frequency">
                      {metric.frequency}
                    </span>
                  </div>
                  <div className="text-3xl font-mono font-bold mb-2" data-testid="metric-value">
                    {metric.value}
                  </div>
                  {metric.change && (
                    <div className={`text-sm mb-3 ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                      {metric.change}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground leading-relaxed border-t border-border pt-3" data-testid="metric-explanation">
                    {getMetricExplanation(metric.name)}
                  </div>
                </div>
              ))
          ) : (
            <div className="col-span-full text-center text-destructive" data-testid="metrics-error">
              Unable to load macro metrics
            </div>
          )}
        </div>

        {/* Mobile: Show limited metrics with See More button */}
        <div className="md:hidden">
          <div className="grid grid-cols-1 gap-6 mb-6" data-testid="metrics-grid">
            {metricsLoading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="bg-background rounded-lg p-6 border border-border">
                  <div className="flex items-center justify-between mb-4">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-16" />
                  </div>
                  <Skeleton className="h-8 w-16 mb-2" />
                  <Skeleton className="h-4 w-20" />
                </div>
              ))
            ) : macroMetrics ? (
              (() => {
                const filteredMetrics = macroMetrics
                  .filter((metric) => metric.name !== "GBP/USD" && metric.name !== "Copper" && metric.name !== "BTC Fear & Greed" && metric.name !== "JPY/USD" && metric.name !== "EUR/USD" && metric.name !== "Fed Funds Futures" && metric.name !== "Fed Funds Rate")
                  .sort((a, b) => {
                    const getMetricOrder = (name: string) => {
                      // Indices first
                      if (name.includes("S&P") || name.includes("SPX") || name.includes("Nasdaq") || name.includes("NASDAQ") || name.includes("VIX") || name.includes("Dow") || name.includes("Russell")) return 1;
                      // Oil and metals second
                      if (name.includes("Oil") || name.includes("Gold") || name.includes("Silver") || name.includes("WTI") || name.includes("Brent")) return 2;
                      // Treasuries third
                      if (name.includes("Treasury") || name.includes("Yield") || name.includes("10Y") || name.includes("2Y") || name.includes("Spread")) return 3;
                      // Everything else last
                      return 4;
                    };
                    
                    const orderA = getMetricOrder(a.name);
                    const orderB = getMetricOrder(b.name);
                    
                    if (orderA !== orderB) {
                      return orderA - orderB;
                    }
                    
                    // Within same category, sort alphabetically
                    return a.name.localeCompare(b.name);
                  });

                // On mobile, limit to 6 metrics unless expanded
                const metricsToShow = showAllMetrics ? filteredMetrics : filteredMetrics.slice(0, 6);
                
                return metricsToShow.map((metric) => (
                  <div 
                    key={metric.id} 
                    className="bg-background rounded-lg p-6 metric-card group relative"
                    data-testid={`metric-card-${metric.name.toLowerCase().replace(/\s+/g, "-")}`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold" data-testid="metric-name">
                        {metric.name}
                      </h3>
                      <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded" data-testid="metric-frequency">
                        {metric.frequency}
                      </span>
                    </div>
                    <div className="text-3xl font-mono font-bold mb-2" data-testid="metric-value">
                      {metric.value}
                    </div>
                    {metric.change && (
                      <div className={`text-sm mb-3 ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                        {metric.change}
                      </div>
                    )}
                    <div className="text-xs text-muted-foreground leading-relaxed border-t border-border pt-3" data-testid="metric-explanation">
                      {getMetricExplanation(metric.name)}
                    </div>
                  </div>
                ));
              })()
            ) : (
              <div className="text-center text-destructive" data-testid="metrics-error">
                Unable to load macro metrics
              </div>
            )}
          </div>
        </div>

        {/* Mobile "See More" Button */}
        {macroMetrics && !metricsLoading && (
          (() => {
            const filteredMetrics = macroMetrics.filter((metric) => metric.name !== "GBP/USD" && metric.name !== "Copper" && metric.name !== "BTC Fear & Greed" && metric.name !== "JPY/USD" && metric.name !== "EUR/USD" && metric.name !== "Fed Funds Futures" && metric.name !== "Fed Funds Rate");
            
            return filteredMetrics.length > 6 && (
              <div className="text-center mb-12 md:hidden" data-testid="mobile-see-more-container">
                <Button
                  variant="outline"
                  onClick={() => setShowAllMetrics(!showAllMetrics)}
                  className="bg-background hover:bg-accent transition-colors"
                  data-testid="mobile-see-more-button"
                >
                  {showAllMetrics ? (
                    <>
                      See Less <ChevronUp className="w-4 h-4 ml-2" />
                    </>
                  ) : (
                    <>
                      See More ({filteredMetrics.length - 6} more) <ChevronDown className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            );
          })()
        )}

        {/* Correlation Coefficients Section */}
        <div className="bg-background rounded-lg p-8 border border-border mb-12" data-testid="correlation-coefficients">
          <div className="mb-8">
            <h3 className="text-2xl font-bold mb-4" data-testid="coefficients-title">
              Bitcoin Correlations
            </h3>
            <p className="text-muted-foreground text-sm leading-relaxed">
              These correlations show how Bitcoin moves relative to traditional assets. Positive values mean they tend to move together, 
              negative values mean they move in opposite directions. Understanding these relationships helps predict Bitcoin's behavior during economic shifts.
            </p>
          </div>
          
          <div className="space-y-4">
            {[
              { asset: "S&P 500", correlation: 0.65, label: "Strong Positive" },
              { asset: "Gold", correlation: -0.23, label: "Weak Negative" },
              { asset: "DXY", correlation: -0.45, label: "Moderate Negative" },
              { asset: "10Y Treasury", correlation: -0.38, label: "Moderate Negative" },
              { asset: "VIX", correlation: -0.52, label: "Moderate Negative" },
              { asset: "Oil", correlation: 0.31, label: "Weak Positive" },
              { asset: "NASDAQ", correlation: 0.72, label: "Strong Positive" },
              { asset: "CPI", correlation: 0.18, label: "Weak Positive" }
            ].map((item) => (
              <div 
                key={item.asset}
                className="flex items-center justify-between py-3 border-b border-border last:border-b-0"
                data-testid={`coeff-${item.asset.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <div className="flex items-center gap-4">
                  <span className="text-lg font-semibold text-foreground min-w-[120px]">
                    {item.asset}
                  </span>
                  <span className={`text-xs px-3 py-1 rounded-full border ${
                    item.correlation > 0.5 ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    item.correlation > 0 ? "bg-green-500/10 text-green-400 border-green-500/20" :
                    item.correlation < -0.4 ? "bg-red-500/10 text-red-400 border-red-500/20" :
                    "bg-red-500/10 text-red-400 border-red-500/20"
                  }`}>
                    {item.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-lg font-mono font-bold ${
                    item.correlation >= 0 ? "text-green-400" : "text-red-400"
                  }`}>
                    {item.correlation >= 0 ? "+" : ""}{item.correlation.toFixed(2)}
                  </span>
                  {item.correlation >= 0 ? (
                    <TrendingUp className="w-4 h-4 text-green-400" />
                  ) : (
                    <TrendingDown className="w-4 h-4 text-red-400" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
