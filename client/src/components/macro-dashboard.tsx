import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import type { MacroMetric, Correlation } from "@shared/schema";

export default function MacroDashboard() {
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
    <section id="dashboard" className="py-16 md:py-24 bg-card" data-testid="macro-dashboard">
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12" data-testid="metrics-grid">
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
            macroMetrics.map((metric) => (
              <div 
                key={metric.id} 
                className="bg-background rounded-lg p-6 metric-card"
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

        {/* Correlation Chart Section */}
        <div className="bg-background rounded-lg p-8 border border-border" data-testid="correlations-section">
          <h3 className="text-2xl font-bold mb-6" data-testid="correlations-title">
            Bitcoin-Macro Correlations
          </h3>
          
          {correlationsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="text-center p-6 bg-card rounded-lg">
                  <Skeleton className="h-4 w-16 mx-auto mb-2" />
                  <Skeleton className="h-8 w-12 mx-auto mb-2" />
                  <Skeleton className="h-3 w-24 mx-auto" />
                </div>
              ))}
            </div>
          ) : correlations ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {correlations.map((correlation) => (
                <div 
                  key={`${correlation.asset1}-${correlation.asset2}`} 
                  className="text-center p-6 bg-card rounded-lg"
                  data-testid={`correlation-${correlation.asset2.toLowerCase()}`}
                >
                  <div className="text-sm text-muted-foreground mb-2">
                    vs {correlation.asset2}
                  </div>
                  <div className={`text-3xl font-mono font-bold ${getCorrelationColor(correlation.correlation)}`}>
                    {formatCorrelation(correlation.correlation)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {correlation.period} correlation
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center text-destructive" data-testid="correlations-error">
              Unable to load correlation data
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
