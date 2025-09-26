import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TrendingUp, TrendingDown, ChevronDown, ChevronUp, Lightbulb } from "lucide-react";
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
                    <div className="flex items-center gap-2">
                      {metric.lens && (
                        <Badge variant="outline" className="text-xs" data-testid="metric-lens">
                          {metric.lens}
                        </Badge>
                      )}
                      <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded" data-testid="metric-frequency">
                        {metric.frequency}
                      </span>
                    </div>
                  </div>
                  <div className="text-3xl font-mono font-bold mb-2" data-testid="metric-value">
                    {metric.value}
                  </div>
                  {metric.change && (
                    <div className={`text-sm mb-3 ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                      {metric.change}
                    </div>
                  )}
                  
                  {/* Bitcoin Lens Section */}
                  {metric.btcExplanation && (
                    <Collapsible className="border-t border-border pt-3">
                      <CollapsibleTrigger className="flex items-center justify-between w-full text-left p-0 hover:bg-transparent" data-testid="btc-explanation-trigger">
                        <div className="flex items-center gap-2">
                          <Lightbulb className="w-4 h-4 text-primary" />
                          <span className="text-sm font-medium text-primary">Why BTC?</span>
                        </div>
                        <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform duration-200 data-[state=open]:rotate-180" />
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-3 pt-3" data-testid="btc-explanation-content">
                        <div className="text-xs text-muted-foreground leading-relaxed">
                          <strong>How it affects Bitcoin:</strong> {metric.btcExplanation}
                        </div>
                        {metric.btcWhenUp && (
                          <div className="text-xs text-muted-foreground leading-relaxed">
                            <strong>↗ When {metric.name} rises:</strong> {metric.btcWhenUp}
                          </div>
                        )}
                        {metric.btcWhenDown && (
                          <div className="text-xs text-muted-foreground leading-relaxed">
                            <strong>↘ When {metric.name} falls:</strong> {metric.btcWhenDown}
                          </div>
                        )}
                        {metric.sources && metric.sources.length > 0 && (
                          <div className="text-xs text-muted-foreground leading-relaxed">
                            <strong>Note:</strong> {metric.sources.join(", ")}
                          </div>
                        )}
                      </CollapsibleContent>
                    </Collapsible>
                  )}
                  
                  {/* Fallback to simple explanation if no Bitcoin lens data */}
                  {!metric.btcExplanation && (
                    <div className="text-xs text-muted-foreground leading-relaxed border-t border-border pt-3" data-testid="metric-explanation">
                      Track this metric to understand its relationship with Bitcoin and broader market sentiment.
                    </div>
                  )}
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
                      <div className="flex items-center gap-2">
                        {metric.lens && (
                          <Badge variant="outline" className="text-xs" data-testid="metric-lens">
                            {metric.lens}
                          </Badge>
                        )}
                        <span className="text-xs bg-secondary text-secondary-foreground px-2 py-1 rounded" data-testid="metric-frequency">
                          {metric.frequency}
                        </span>
                      </div>
                    </div>
                    <div className="text-3xl font-mono font-bold mb-2" data-testid="metric-value">
                      {metric.value}
                    </div>
                    {metric.change && (
                      <div className={`text-sm mb-3 ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                        {metric.change}
                      </div>
                    )}
                    
                    {/* Bitcoin Lens Section */}
                    {metric.btcExplanation && (
                      <Collapsible className="border-t border-border pt-3">
                        <CollapsibleTrigger className="flex items-center justify-between w-full text-left p-0 hover:bg-transparent" data-testid="btc-explanation-trigger">
                          <div className="flex items-center gap-2">
                            <Lightbulb className="w-4 h-4 text-primary" />
                            <span className="text-sm font-medium text-primary">Why BTC?</span>
                          </div>
                          <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform duration-200 data-[state=open]:rotate-180" />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="space-y-3 pt-3" data-testid="btc-explanation-content">
                          <div className="text-xs text-muted-foreground leading-relaxed">
                            <strong>How it affects Bitcoin:</strong> {metric.btcExplanation}
                          </div>
                          {metric.btcWhenUp && (
                            <div className="text-xs text-muted-foreground leading-relaxed">
                              <strong>↗ When {metric.name} rises:</strong> {metric.btcWhenUp}
                            </div>
                          )}
                          {metric.btcWhenDown && (
                            <div className="text-xs text-muted-foreground leading-relaxed">
                              <strong>↘ When {metric.name} falls:</strong> {metric.btcWhenDown}
                            </div>
                          )}
                          {metric.sources && metric.sources.length > 0 && (
                            <div className="text-xs text-muted-foreground leading-relaxed">
                              <strong>Note:</strong> {metric.sources.join(", ")}
                            </div>
                          )}
                        </CollapsibleContent>
                      </Collapsible>
                    )}
                    
                    {/* Fallback to simple explanation if no Bitcoin lens data */}
                    {!metric.btcExplanation && (
                      <div className="text-xs text-muted-foreground leading-relaxed border-t border-border pt-3" data-testid="metric-explanation">
                        Track this metric to understand its relationship with Bitcoin and broader market sentiment.
                      </div>
                    )}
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
