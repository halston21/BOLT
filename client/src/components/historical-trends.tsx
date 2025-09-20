import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import type { HistoricalData } from "@shared/schema";

export default function HistoricalTrends() {
  const [activePeriod, setActivePeriod] = useState("1M");
  const [selectedAsset, setSelectedAsset] = useState<string>("S&P 500");
  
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

  // Normalize data to percentage changes from start for comparison
  const normalizeToPercentage = (data: HistoricalData[]) => {
    if (!data || data.length === 0) return [];
    const startPrice = data[0].price;
    return data.map(point => ({
      ...point,
      normalizedPrice: ((point.price - startPrice) / startPrice) * 100
    }));
  };

  // Format data for comparison chart
  const formatChartData = () => {
    if (!btcData || !spxData || !goldData) return [];
    
    const normalizedBtc = normalizeToPercentage(btcData);
    const normalizedSpx = normalizeToPercentage(spxData);
    const normalizedGold = normalizeToPercentage(goldData);
    
    // Create combined dataset by date
    const dateMap = new Map();
    
    normalizedBtc.forEach(point => {
      const dateKey = new Date(point.date).toISOString().split('T')[0];
      if (!dateMap.has(dateKey)) {
        dateMap.set(dateKey, { date: dateKey });
      }
      dateMap.get(dateKey).Bitcoin = point.normalizedPrice;
    });
    
    if (selectedAsset === "S&P 500") {
      normalizedSpx.forEach(point => {
        const dateKey = new Date(point.date).toISOString().split('T')[0];
        if (dateMap.has(dateKey)) {
          dateMap.get(dateKey)["S&P 500"] = point.normalizedPrice;
        }
      });
    } else {
      normalizedGold.forEach(point => {
        const dateKey = new Date(point.date).toISOString().split('T')[0];
        if (dateMap.has(dateKey)) {
          dateMap.get(dateKey).Gold = point.normalizedPrice;
        }
      });
    }
    
    return Array.from(dateMap.values()).sort((a, b) => a.date.localeCompare(b.date));
  };

  const chartData = formatChartData();

  const formatTooltipValue = (value: number) => {
    return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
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
            Bitcoin vs Traditional Assets
          </h2>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto" data-testid="trends-subtitle">
            Compare Bitcoin's performance against traditional assets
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
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold mb-4 sm:mb-0" data-testid={`chart-title-${period.toLowerCase()}`}>
                        {period} Bitcoin vs {selectedAsset}
                      </h3>
                      <div className="flex gap-2" data-testid="asset-buttons">
                        <Button
                          variant={selectedAsset === "S&P 500" ? "default" : "outline"}
                          onClick={() => setSelectedAsset("S&P 500")}
                          data-testid="asset-spx-btn"
                          size="sm"
                        >
                          S&P 500
                        </Button>
                        <Button
                          variant={selectedAsset === "Gold" ? "default" : "outline"}
                          onClick={() => setSelectedAsset("Gold")}
                          data-testid="asset-gold-btn"
                          size="sm"
                        >
                          Gold
                        </Button>
                      </div>
                    </div>
                    <div className="flex space-x-4 text-sm mb-4">
                      <div className="flex items-center space-x-2">
                        <div className="w-3 h-3 bg-orange-500 rounded-full"></div>
                        <span>Bitcoin</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className={`w-3 h-3 ${selectedAsset === "S&P 500" ? "bg-red-600" : "bg-yellow-500"} rounded-full`}></div>
                        <span>{selectedAsset}</span>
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
                            tickFormatter={(value) => `${value}%`}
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
                              name
                            ]}
                            labelFormatter={(label) => formatXAxisTick(label)}
                          />
                          <Legend />
                          <Line 
                            type="linear" 
                            dataKey="Bitcoin" 
                            stroke="#f97316" 
                            strokeWidth={2}
                            dot={false}
                            name="Bitcoin"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            data-testid="btc-line"
                          />
                          {selectedAsset === "S&P 500" && (
                            <Line 
                              type="linear" 
                              dataKey="S&P 500" 
                              stroke="#dc2626" 
                              strokeWidth={2}
                              dot={false}
                              name="S&P 500"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              data-testid="spx-line"
                            />
                          )}
                          {selectedAsset === "Gold" && (
                            <Line 
                              type="linear" 
                              dataKey="Gold" 
                              stroke="#eab308" 
                              strokeWidth={2}
                              dot={false}
                              name="Gold"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              data-testid="gold-line"
                            />
                          )}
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