import type { InsertStablecoinSupply, InsertEtfFlow, InsertFundingRate } from "@shared/schema";

// Stablecoin Stats API - Free, no auth required
export async function fetchStablecoinData(): Promise<InsertStablecoinSupply[]> {
  try {
    const response = await fetch("https://stablecoinstats.com/api/summary");
    const data = await response.json();
    
    const stablecoins: InsertStablecoinSupply[] = [];
    
    // Process USDT
    if (data.USDT) {
      stablecoins.push({
        symbol: "USDT",
        supply: parseFloat(data.USDT.circulation),
        change24h: parseFloat(data.USDT.circulation_change_24h || "0"),
        changePercent24h: parseFloat(data.USDT.circulation_percent_change_24h || "0"),
        price: parseFloat(data.USDT.price || "1"),
        marketCap: parseFloat(data.USDT.circulation) * parseFloat(data.USDT.price || "1"),
      });
    }
    
    // Process USDC
    if (data.USDC) {
      stablecoins.push({
        symbol: "USDC",
        supply: parseFloat(data.USDC.circulation),
        change24h: parseFloat(data.USDC.circulation_change_24h || "0"),
        changePercent24h: parseFloat(data.USDC.circulation_percent_change_24h || "0"),
        price: parseFloat(data.USDC.price || "1"),
        marketCap: parseFloat(data.USDC.circulation) * parseFloat(data.USDC.price || "1"),
      });
    }
    
    return stablecoins;
  } catch (error) {
    console.error("Error fetching stablecoin data:", error);
    return [];
  }
}

// Funding Rates from Binance and Bybit - Free, no auth required
export async function fetchFundingRates(): Promise<InsertFundingRate[]> {
  const rates: InsertFundingRate[] = [];
  
  try {
    // Fetch from Binance
    const binanceResponse = await fetch(
      "https://fapi.binance.com/fapi/v1/fundingRate?symbol=BTCUSDT&limit=1"
    );
    const binanceData = await binanceResponse.json();
    
    if (binanceData && binanceData.length > 0) {
      const latestBinance = binanceData[0];
      rates.push({
        exchange: "Binance",
        symbol: "BTCUSDT",
        fundingRate: parseFloat(latestBinance.fundingRate),
        fundingTime: new Date(latestBinance.fundingTime),
      });
    }
  } catch (error) {
    console.error("Error fetching Binance funding rate:", error);
  }
  
  try {
    // Fetch from Bybit
    const bybitResponse = await fetch(
      "https://api.bybit.com/v5/market/funding/history?category=linear&symbol=BTCUSDT&limit=1"
    );
    const bybitData = await bybitResponse.json();
    
    if (bybitData.retCode === 0 && bybitData.result?.list?.length > 0) {
      const latestBybit = bybitData.result.list[0];
      rates.push({
        exchange: "Bybit",
        symbol: "BTCUSDT",
        fundingRate: parseFloat(latestBybit.fundingRate),
        fundingTime: new Date(parseInt(latestBybit.fundingRateTimestamp)),
      });
    }
  } catch (error) {
    console.error("Error fetching Bybit funding rate:", error);
  }
  
  return rates;
}

// CoinGlass ETF Flows - Free tier available
export async function fetchEtfFlows(): Promise<InsertEtfFlow[]> {
  try {
    // Using CoinGlass public API
    const response = await fetch("https://open-api.coinglass.com/public/v2/etf/btc_list", {
      headers: {
        "accept": "application/json"
      }
    });
    
    const data = await response.json();
    
    if (!data.data || !Array.isArray(data.data)) {
      return [];
    }
    
    const etfs: InsertEtfFlow[] = [];
    
    // Filter for major ETFs: IBIT and FBTC
    const majorTickers = ["IBIT", "FBTC", "GBTC", "ARKB", "BITB"];
    
    for (const etf of data.data) {
      if (majorTickers.includes(etf.ticker)) {
        etfs.push({
          ticker: etf.ticker,
          name: etf.name || etf.ticker,
          aum: parseFloat(etf.aum_usd || "0"),
          btcHoldings: parseFloat(etf.btc_holding || "0"),
          dailyFlow: parseFloat(etf.btc_change_24h || "0"),
          weeklyFlow: parseFloat(etf.btc_change_7d || "0"),
          volume: parseFloat(etf.volume_usd || "0"),
          managementFee: parseFloat(etf.management_fee_percent || "0"),
        });
      }
    }
    
    return etfs;
  } catch (error) {
    console.error("Error fetching ETF flows:", error);
    return [];
  }
}
