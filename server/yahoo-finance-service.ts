import yahooFinance from 'yahoo-finance2';
import { fetchDebtToGDP, fetchFiscalDeficit } from './fred-api-service';

// Alternative: fetch data directly if yahoo-finance2 doesn't work
async function fetchQuoteData(symbol: string): Promise<any> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${symbol}: ${response.statusText}`);
    }
    const data = await response.json();
    const quote = data.chart.result[0];
    const meta = quote.meta;
    
    // Calculate change percentage
    const currentPrice = meta.regularMarketPrice;
    const previousClose = meta.chartPreviousClose || meta.previousClose;
    
    let changePercent = 0;
    if (currentPrice && previousClose) {
      changePercent = ((currentPrice - previousClose) / previousClose) * 100;
    }
    
    return {
      symbol: meta.symbol,
      regularMarketPrice: currentPrice,
      regularMarketChange: currentPrice && previousClose ? currentPrice - previousClose : 0,
      regularMarketChangePercent: changePercent,
      regularMarketPreviousClose: previousClose,
    };
  } catch (error) {
    console.error(`Error fetching quote for ${symbol}:`, error);
    return null;
  }
}

// Yahoo Finance ticker symbols for our 6 metrics
export const TICKER_SYMBOLS = {
  SP500: '^GSPC',      // S&P 500
  NASDAQ: '^IXIC',     // Nasdaq Composite
  GOLD: 'GC=F',        // Gold Futures
  SILVER: 'SI=F',      // Silver Futures
  OIL: 'CL=F',         // Crude Oil WTI Futures
  DXY: 'DX-Y.NYB',     // US Dollar Index
};

// Treasury ticker symbols for debt/credit section
export const TREASURY_SYMBOLS = {
  TREASURY_2Y: '^IRX',     // 13 Week Treasury Bill (closest to 2Y available)
  TREASURY_10Y: '^TNX',    // 10 Year Treasury Yield
  TREASURY_30Y: '^TYX',    // 30 Year Treasury Yield
};

interface YahooQuote {
  symbol: string;
  regularMarketPrice?: number;
  regularMarketChange?: number;
  regularMarketChangePercent?: number;
  regularMarketPreviousClose?: number;
}

export interface MacroMetricData {
  name: string;
  value: string;
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
  unit: string;
  frequency: string;
  lens: string;
  btcExplanation: string;
  btcWhenUp: string;
  btcWhenDown: string;
  sources: string[];
}

function formatValue(value: number | undefined, decimals: number = 2): string {
  if (value === undefined || isNaN(value)) return 'N/A';
  return value.toFixed(decimals);
}

function formatChange(changePercent: number | undefined): { change: string; changeType: 'positive' | 'negative' | 'neutral' } {
  if (changePercent === undefined || isNaN(changePercent)) {
    return { change: 'N/A', changeType: 'neutral' };
  }
  
  const sign = changePercent >= 0 ? '+' : '';
  return {
    change: `${sign}${changePercent.toFixed(2)}%`,
    changeType: changePercent > 0 ? 'positive' : changePercent < 0 ? 'negative' : 'neutral'
  };
}

export async function fetchMacroMetrics(): Promise<MacroMetricData[]> {
  try {
    // Fetch all quotes using direct API calls
    const symbols = Object.values(TICKER_SYMBOLS);
    const quotePromises = symbols.map(symbol => fetchQuoteData(symbol));
    const quotes = await Promise.all(quotePromises);
    
    // Create a map for easy lookup
    const quoteMap = new Map<string, any>();
    quotes.forEach((quote, index) => {
      if (quote) {
        quoteMap.set(symbols[index], quote);
      }
    });
    
    const metrics: MacroMetricData[] = [];
    
    // S&P 500
    const sp500Quote = quoteMap.get(TICKER_SYMBOLS.SP500);
    const sp500Change = formatChange(sp500Quote?.regularMarketChangePercent);
    metrics.push({
      name: "S&P 500",
      value: formatValue(sp500Quote?.regularMarketPrice, 2),
      change: sp500Change.change,
      changeType: sp500Change.changeType,
      unit: "",
      frequency: "live",
      lens: "Risk",
      btcExplanation: "When stocks rally on risk appetite, institutional flows often extend to Bitcoin",
      btcWhenUp: "BTC typically follows as 'risk-on' sentiment drives speculation",
      btcWhenDown: "BTC often falls harder during stock crashes due to liquidity crunches",
      sources: ["30-day correlation typically +0.4 to +0.7"]
    });
    
    // Nasdaq
    const nasdaqQuote = quoteMap.get(TICKER_SYMBOLS.NASDAQ);
    const nasdaqChange = formatChange(nasdaqQuote?.regularMarketChangePercent);
    metrics.push({
      name: "Nasdaq",
      value: formatValue(nasdaqQuote?.regularMarketPrice, 2),
      change: nasdaqChange.change,
      changeType: nasdaqChange.changeType,
      unit: "",
      frequency: "live",
      lens: "Risk",
      btcExplanation: "Tech-heavy index closely correlated with Bitcoin due to tech/innovation narrative",
      btcWhenUp: "BTC often outperforms when tech stocks lead markets higher",
      btcWhenDown: "BTC typically underperforms when tech selloffs accelerate",
      sources: ["Historical correlation stronger than S&P 500"]
    });
    
    // Gold
    const goldQuote = quoteMap.get(TICKER_SYMBOLS.GOLD);
    const goldChange = formatChange(goldQuote?.regularMarketChangePercent);
    metrics.push({
      name: "Gold Price",
      value: `$${formatValue(goldQuote?.regularMarketPrice, 2)}`,
      change: goldChange.change,
      changeType: goldChange.changeType,
      unit: "$",
      frequency: "live",
      lens: "Inflation",
      btcExplanation: "Traditional store of value - when gold rises, it validates Bitcoin's 'digital gold' narrative",
      btcWhenUp: "BTC often follows gold when driven by inflation/debasement fears",
      btcWhenDown: "BTC may diverge if gold falls due to deflation vs. tech adoption themes",
      sources: ["Correlation varies by regime: +0.5 during inflation scares, near 0 otherwise"]
    });
    
    // Silver
    const silverQuote = quoteMap.get(TICKER_SYMBOLS.SILVER);
    const silverChange = formatChange(silverQuote?.regularMarketChangePercent);
    metrics.push({
      name: "Silver",
      value: `$${formatValue(silverQuote?.regularMarketPrice, 2)}`,
      change: silverChange.change,
      changeType: silverChange.changeType,
      unit: "$",
      frequency: "live",
      lens: "Inflation",
      btcExplanation: "Industrial metal that tracks inflation fears and precious metal demand",
      btcWhenUp: "BTC often follows silver rallies driven by inflation hedging demand",
      btcWhenDown: "BTC may face pressure if silver falls on industrial demand concerns",
      sources: ["Silver combines industrial demand with store-of-value properties"]
    });
    
    // Oil (WTI)
    const oilQuote = quoteMap.get(TICKER_SYMBOLS.OIL);
    const oilChange = formatChange(oilQuote?.regularMarketChangePercent);
    metrics.push({
      name: "Oil (WTI)",
      value: `$${formatValue(oilQuote?.regularMarketPrice, 2)}`,
      change: oilChange.change,
      changeType: oilChange.changeType,
      unit: "$",
      frequency: "live",
      lens: "Inflation",
      btcExplanation: "Energy prices drive inflation expectations, affecting Bitcoin's inflation hedge narrative",
      btcWhenUp: "BTC can benefit as an inflation hedge when oil drives broader price increases",
      btcWhenDown: "BTC may fall short-term due to deflationary pressures, but mining costs decrease",
      sources: ["Oil supply shocks historically boost store-of-value assets"]
    });
    
    // DXY Index
    const dxyQuote = quoteMap.get(TICKER_SYMBOLS.DXY);
    const dxyChange = formatChange(dxyQuote?.regularMarketChangePercent);
    metrics.push({
      name: "DXY Index",
      value: formatValue(dxyQuote?.regularMarketPrice, 2),
      change: dxyChange.change,
      changeType: dxyChange.changeType === 'positive' ? 'negative' : dxyChange.changeType === 'negative' ? 'positive' : 'neutral', // Inverse for Bitcoin perspective
      unit: "",
      frequency: "live",
      lens: "Liquidity",
      btcExplanation: "Strong dollar drains global liquidity, making all risk assets more expensive for foreign investors",
      btcWhenUp: "BTC typically falls as strong dollar creates headwinds for all commodities/alternatives",
      btcWhenDown: "BTC often rallies on dollar weakness as global liquidity increases",
      sources: ["Historically negative correlation -0.3 to -0.7"]
    });
    
    // Fetch treasury yields for debt/credit section
    const treasurySymbols = Object.values(TREASURY_SYMBOLS);
    const treasuryPromises = treasurySymbols.map(symbol => fetchQuoteData(symbol));
    const treasuryQuotes = await Promise.all(treasuryPromises);
    
    const treasuryMap = new Map<string, any>();
    treasuryQuotes.forEach((quote, index) => {
      if (quote) {
        treasuryMap.set(treasurySymbols[index], quote);
      }
    });
    
    // 2Y Treasury (using 13 Week Treasury Bill as proxy)
    const t2yQuote = treasuryMap.get(TREASURY_SYMBOLS.TREASURY_2Y);
    const t2yChange = formatChange(t2yQuote?.regularMarketChangePercent);
    metrics.push({
      name: "2Y Treasury",
      value: `${formatValue(t2yQuote?.regularMarketPrice, 2)}%`,
      change: t2yChange.change,
      changeType: t2yChange.changeType,
      unit: "%",
      frequency: "live",
      lens: "Debt",
      btcExplanation: "Short-term rates signal Fed policy tightness - high rates drain liquidity from risk assets",
      btcWhenUp: "BTC faces headwinds as higher rates make cash more attractive than speculation",
      btcWhenDown: "BTC often rallies as falling rates signal easier money and Fed accommodation",
      sources: ["Fed policy indicator"]
    });
    
    // 10Y Treasury
    const t10yQuote = treasuryMap.get(TREASURY_SYMBOLS.TREASURY_10Y);
    const t10yChange = formatChange(t10yQuote?.regularMarketChangePercent);
    metrics.push({
      name: "10Y Treasury",
      value: `${formatValue(t10yQuote?.regularMarketPrice, 2)}%`,
      change: t10yChange.change,
      changeType: t10yChange.changeType,
      unit: "%",
      frequency: "live",
      lens: "Debt",
      btcExplanation: "Long-term rates reflect inflation expectations and economic growth outlook",
      btcWhenUp: "BTC can rally on inflation fears, but high real rates create competition for capital",
      btcWhenDown: "BTC often benefits from falling long-term rates signaling economic weakness",
      sources: ["Inflation expectations benchmark"]
    });
    
    // 30Y Treasury
    const t30yQuote = treasuryMap.get(TREASURY_SYMBOLS.TREASURY_30Y);
    const t30yChange = formatChange(t30yQuote?.regularMarketChangePercent);
    metrics.push({
      name: "30Y Treasury",
      value: `${formatValue(t30yQuote?.regularMarketPrice, 2)}%`,
      change: t30yChange.change,
      changeType: t30yChange.changeType,
      unit: "%",
      frequency: "live",
      lens: "Debt",
      btcExplanation: "Ultra-long rates show the market's view of debt sustainability and inflation over decades",
      btcWhenUp: "BTC benefits as high long-term rates signal debt concerns and potential debasement",
      btcWhenDown: "BTC may face pressure if falling rates suggest deflation rather than currency strength",
      sources: ["Long-term debt sustainability indicator"]
    });
    
    // Fetch FRED data for Debt-to-GDP and Fiscal Deficit
    const [debtToGDP, fiscalDeficit] = await Promise.all([
      fetchDebtToGDP(),
      fetchFiscalDeficit()
    ]);
    
    // US Debt-to-GDP (quarterly data from FRED)
    if (debtToGDP) {
      const debtChange = formatChange(debtToGDP.changePercent);
      metrics.push({
        name: "US Debt-to-GDP",
        value: `${formatValue(debtToGDP.value, 1)}%`,
        change: debtChange.change,
        changeType: debtChange.changeType === 'positive' ? 'negative' : debtChange.changeType === 'negative' ? 'positive' : 'neutral', // Inverse: rising debt is negative
        unit: "%",
        frequency: "quarterly",
        lens: "Debt",
        btcExplanation: "Rising debt-to-GDP shows unsustainable fiscal path requiring money printing to service debt",
        btcWhenUp: "BTC benefits as investors seek alternatives to debt-backed fiat currency",
        btcWhenDown: "BTC may face short-term pressure but long-term thesis strengthens",
        sources: [`FRED GFDEGDQ188S, updated ${debtToGDP.date}`]
      });
    }
    
    // Fiscal Deficit % GDP (annual data from FRED)
    // Note: FRED reports surplus/deficit where negative = deficit
    if (fiscalDeficit) {
      const deficitChange = formatChange(fiscalDeficit.changePercent);
      // The value from FRED is negative when there's a deficit
      const deficitValue = Math.abs(fiscalDeficit.value);
      metrics.push({
        name: "Fiscal Deficit % GDP",
        value: `${formatValue(deficitValue, 1)}%`,
        change: deficitChange.change,
        changeType: deficitChange.changeType === 'positive' ? 'negative' : deficitChange.changeType === 'negative' ? 'positive' : 'neutral', // Inverse: growing deficit is negative
        unit: "%",
        frequency: "annual",
        lens: "Debt",
        btcExplanation: "Persistent deficits require continuous money printing, validating Bitcoin's fixed supply",
        btcWhenUp: "BTC rallies as deficit spending drives inflation and currency debasement fears",
        btcWhenDown: "BTC may pause but deficit reduction is rarely sustained long-term",
        sources: [`FRED FYFSGDA188S, updated ${fiscalDeficit.date}`]
      });
    }
    
    return metrics;
  } catch (error) {
    console.error('Error fetching Yahoo Finance data:', error);
    throw error;
  }
}

// Fetch treasury yields
export async function fetchTreasuryYields(): Promise<{ treasury2Y: number | null; treasury10Y: number | null; treasury30Y: number | null }> {
  try {
    const symbols = Object.values(TREASURY_SYMBOLS);
    const quotePromises = symbols.map(symbol => fetchQuoteData(symbol));
    const quotes = await Promise.all(quotePromises);
    
    const quoteMap = new Map<string, any>();
    quotes.forEach((quote, index) => {
      if (quote) {
        quoteMap.set(symbols[index], quote);
      }
    });
    
    return {
      treasury2Y: quoteMap.get(TREASURY_SYMBOLS.TREASURY_2Y)?.regularMarketPrice ?? null,
      treasury10Y: quoteMap.get(TREASURY_SYMBOLS.TREASURY_10Y)?.regularMarketPrice ?? null,
      treasury30Y: quoteMap.get(TREASURY_SYMBOLS.TREASURY_30Y)?.regularMarketPrice ?? null,
    };
  } catch (error) {
    console.error('Error fetching Treasury yields:', error);
    return { treasury2Y: null, treasury10Y: null, treasury30Y: null };
  }
}
