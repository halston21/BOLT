import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import type { HistoricalData } from "@shared/schema";

export default function HistoricalTrends() {
  const [activePeriod, setActivePeriod] = useState("1M");
  const [selectedAssets, setSelectedAssets] = useState<string[]>(["S&P 500", "Gold"]);
  
  const { data: btcData, isLoading: btcLoading } = useQuery<HistoricalData[]>({
    queryKey: ["/api/historical/BTC", activePeriod],
    queryFn: () => fetch(`/api/historical/BTC/${activePeriod}`).then(res => res.json()),
    refetchInterval: 300000, // Refetch every 5 minutes
  });

  const { data: spxData, isLoading: spxLoading } = useQuery<HistoricalData[]>({
    queryKey: ["/api/historical/SPX", activePeriod],
    queryFn: () => fetch(`/api/historical/SPX/${activePeriod}`).then(res => res.json()),
    refetchInterval: 300000,
  });

  const { data: goldData, isLoading: goldLoading } = useQuery<HistoricalData[]>({
    queryKey: ["/api/historical/GOLD", activePeriod],
    queryFn: () => fetch(`/api/historical/GOLD/${activePeriod}`).then(res => res.json()),
    refetchInterval: 300000,
  });

  const isLoading = btcLoading || spxLoading || goldLoading;

  // Calculate rolling correlation between Bitcoin and other assets
  const calculateCorrelation = (btcPrices: number[], assetPrices: number[]) => {
    if (btcPrices.length !== assetPrices.length || btcPrices.length < 2) return 0;
    
    const n = btcPrices.length;
    const btcMean = btcPrices.reduce((sum, val) => sum + val, 0) / n;
    const assetMean = assetPrices.reduce((sum, val) => sum + val, 0) / n;
    
    let numerator = 0;
    let btcVariance = 0;
    let assetVariance = 0;
    
    for (let i = 0; i < n; i++) {
      const btcDiff = btcPrices[i] - btcMean;
      const assetDiff = assetPrices[i] - assetMean;
      numerator += btcDiff * assetDiff;
      btcVariance += btcDiff * btcDiff;
      assetVariance += assetDiff * assetDiff;
    }
    
    const denominator = Math.sqrt(btcVariance * assetVariance);
    return denominator === 0 ? 0 : numerator / denominator;
  };

  // Format data for correlation chart
  const formatChartData = () => {
    if (!btcData || !spxData || !goldData) return [];
    
    // Create combined dataset by date
    const dateMap = new Map();
    
    btcData.forEach(point => {
      const dateKey = new Date(point.date).toISOString().split('T')[0];
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, { date: dateKey });
      }
      dateMap.get(dateKey).btcPrice = point.price;
    });
    
    spxData.forEach(point => {
      const dateKey = new Date(point.date).toISOString().split('T')[0];
      if (dateMap.has(dateKey)) {
        dateMap.get(dateKey).spxPrice = point.price;
      }
    });
    
    goldData.forEach(point => {
      const dateKey = new Date(point.date).toISOString().split('T')[0];
      if (dateMap.has(dateKey)) {
        dateMap.get(dateKey).goldPrice = point.price;
      }
    });
    
    const sortedData = Array.from(dateMap.values())
      .filter(d => d.btcPrice && d.spxPrice && d.goldPrice)
      .sort((a, b) => a.date.localeCompare(b.date));
    
    // Calculate rolling correlations with a 7-day window
    const windowSize = 7;
    const correlationData = sortedData.map((_, index) => {
      const startIndex = Math.max(0, index - windowSize + 1);
      const endIndex = index + 1;
      const window = sortedData.slice(startIndex, endIndex);
      
      const btcPrices = window.map(d => d.btcPrice);
      const spxPrices = window.map(d => d.spxPrice);
      const goldPrices = window.map(d => d.goldPrice);
      
      const spxCorrelation = calculateCorrelation(btcPrices, spxPrices);
      const goldCorrelation = calculateCorrelation(btcPrices, goldPrices);
      
      return {
        date: sortedData[index].date,
        "S&P 500": spxCorrelation,
        Gold: goldCorrelation
      };
    });
    
    return correlationData;
  };

  const chartData = formatChartData();

  const formatTooltipValue = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(3)}`;
  };

  const formatXAxisTick = (tickItem: string) => {
    const date = new Date(tickItem);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <section className="py-16 md:py-24 bg-background" data-testid="historical-trends">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-5xl font-bold mb-6" data-testid="trends-title">
            Bitcoin Correlations
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="trends-subtitle">
            Track how Bitcoin correlates with traditional assets over time
          </p>
        </div>

        <div className="bg-card rounded-lg p-6 border border-border">
          <Tabs value={activePeriod} onValueChange={setActivePeriod} className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6" data-testid="period-tabs">
              <TabsTrigger value="1M" data-testid="tab-1m">1 Month</TabsTrigger>
              <TabsTrigger value="3M" data-testid="tab-3m">3 Months</TabsTrigger>
              <TabsTrigger value="6M" data-testid="tab-6m">6 Months</TabsTrigger>
            </TabsList>

            {['1M', '3M', '6M'].map((period) => (
              <TabsContent key={period} value={period} className="space-y-4">
                {isLoading ? (
                  <div className="space-y-4">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-96 w-full" />
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold" data-testid={`chart-title-${period.toLowerCase()}`}>
                        {period} Bitcoin Correlation Analysis
                      </h3>
                      <div className="flex space-x-4 text-sm">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                          <span>vs S&P 500</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                          <span>vs Gold</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="h-96">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'white', fontSize: 12 }}
                            tickFormatter={formatXAxisTick}
                          />
                          <YAxis 
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'white', fontSize: 12 }}
                            domain={[-1, 1]}
                            tickFormatter={(value) => value.toFixed(1)}
                          />
                          <Tooltip 
                            contentStyle={{
                              backgroundColor: 'hsl(var(--popover))',
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '6px',
                              color: 'hsl(var(--popover-foreground))'
                            }}
                            formatter={(value: number, name: string) => [
                              formatTooltipValue(value),
                              `Bitcoin vs ${name}`
                            ]}
                            labelFormatter={(label) => formatXAxisTick(label)}
                          />
                          <Legend />
                          <Line 
                            type="linear" 
                            dataKey="S&P 500" 
                            stroke="#3b82f6" 
                            strokeWidth={3}
                            dot={false}
                            name="S&P 500"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            data-testid="spx-line"
                          />
                          <Line 
                            type="linear" 
                            dataKey="Gold" 
                            stroke="#eab308" 
                            strokeWidth={3}
                            dot={false}
                            name="Gold"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            data-testid="gold-line"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </section>
  );
}