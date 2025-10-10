import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import type { MacroMetric } from "@shared/schema";

export default function MacroDashboard() {
  const { data: macroMetrics, isLoading: metricsLoading } = useQuery<MacroMetric[]>({
    queryKey: ["/api/macro-metrics"],
    refetchInterval: 60000, // Refetch every minute
  });

  // Define the 6 specific metrics we want to display with their descriptions
  const targetMetrics = [
    { name: "S&P 500", description: "Traditional risk asset benchmark." },
    { name: "Nasdaq", description: "Tech risk proxy (Bitcoin often correlated short term)." },
    { name: "Gold Price", description: "Store-of-value benchmark." },
    { name: "Silver", description: "Industrial precious metal with monetary properties." },
    { name: "Oil (WTI)", description: "Energy inflation proxy." },
    { name: "DXY Index", description: "Bitcoin's inverse correlation anchor." },
  ];

  // Filter and map metrics to match our target list, then sort by targetMetrics order
  const filteredMetrics = macroMetrics?.filter(metric => 
    targetMetrics.some(target => target.name === metric.name)
  ).map(metric => {
    const targetInfo = targetMetrics.find(t => t.name === metric.name);
    return {
      ...metric,
      description: targetInfo?.description || metric.btcExplanation
    };
  }).sort((a, b) => {
    const indexA = targetMetrics.findIndex(t => t.name === a.name);
    const indexB = targetMetrics.findIndex(t => t.name === b.name);
    return indexA - indexB;
  }) || [];

  // Define debt/credit metrics
  const debtMetrics = [
    "US Debt-to-GDP",
    "2Y Treasury",
    "10Y Treasury", 
    "30Y Treasury",
    "Fiscal Deficit % GDP"
  ];

  // Filter debt/credit metrics from all macro metrics
  const debtCreditMetrics = macroMetrics?.filter(metric => 
    debtMetrics.includes(metric.name)
  ) || [];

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
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12" data-testid="metrics-grid-desktop">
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
          ) : filteredMetrics.length > 0 ? (
            filteredMetrics.map((metric) => (
              <div 
                key={metric.id} 
                className="bg-background rounded-lg p-6 metric-card group relative"
                data-testid={`metric-card-${metric.name.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "")}`}
              >
                <div className="mb-4">
                  <h3 className="text-lg font-semibold mb-2" data-testid="metric-name">
                    {metric.name}
                  </h3>
                  <p className="text-sm text-muted-foreground">{metric.description}</p>
                </div>
                <div className="text-3xl font-mono font-bold mb-2" data-testid="metric-value">
                  {metric.value}
                </div>
                {metric.change && (
                  <div className={`text-sm ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                    {metric.change}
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

        {/* Mobile: Show all 6 metrics */}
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
            ) : filteredMetrics.length > 0 ? (
              filteredMetrics.map((metric) => (
                <div 
                  key={metric.id} 
                  className="bg-background rounded-lg p-6 metric-card group relative"
                  data-testid={`metric-card-${metric.name.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "")}`}
                >
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold mb-2" data-testid="metric-name">
                      {metric.name}
                    </h3>
                    <p className="text-sm text-muted-foreground">{metric.description}</p>
                  </div>
                  <div className="text-3xl font-mono font-bold mb-2" data-testid="metric-value">
                    {metric.value}
                  </div>
                  {metric.change && (
                    <div className={`text-sm ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                      {metric.change}
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div className="text-center text-destructive" data-testid="metrics-error">
                Unable to load macro metrics
              </div>
            )}
          </div>
        </div>

        {/* Debt/Credit Section */}
        <div className="mb-16">
          <div className="mb-8">
            <h3 className="text-2xl font-bold mb-4" data-testid="debt-section-title">
              Debt & Credit
            </h3>
            <p className="text-muted-foreground leading-relaxed">
              The fiat system's compounding debt spiral. Rising debt-to-GDP ratios and persistent deficits require constant money printing, 
              validating Bitcoin's fixed supply proposition as an alternative to debt-based monetary systems.
            </p>
          </div>

          {metricsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-card p-6 rounded-lg border border-border">
                  <Skeleton className="h-24 w-full" />
                </div>
              ))}
            </div>
          ) : debtCreditMetrics.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="debt-grid">
              {debtCreditMetrics.map((metric) => (
                <div
                  key={metric.id}
                  className="bg-card p-6 rounded-lg border border-border hover:border-muted transition-colors"
                  data-testid={`debt-metric-${metric.name.toLowerCase().replace(/\s+/g, "-").replace(/[^\w-]/g, "")}`}
                >
                  <div className="mb-4">
                    <h4 className="text-lg font-semibold mb-2">{metric.name}</h4>
                    <p className="text-xs text-muted-foreground">{metric.btcExplanation}</p>
                  </div>
                  <div className="text-2xl font-mono font-bold mb-2" data-testid="metric-value">
                    {metric.value}
                  </div>
                  {metric.change && (
                    <div className={`text-sm ${getChangeColorClass(metric.changeType)}`} data-testid="metric-change">
                      {metric.change}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted-foreground">
              No debt metrics available
            </div>
          )}
        </div>

      </div>
    </section>
  );
}
