// Multi-source Bitcoin price service for maximum accuracy
// Fetches from Coinbase and Kraken, then uses median price
// Note: Binance API returns 451 (Unavailable For Legal Reasons) from this environment

interface PriceSource {
  name: string;
  price: number | null;
  timestamp: number;
}

interface BitcoinPriceData {
  price: number;
  change24h: number;
  changePercent24h: number;
  marketCap: number | null;
  volume24h: number | null;
  sources: string[];
  timestamp: number;
}

// Fetch price from Coinbase
async function fetchCoinbasePrice(): Promise<PriceSource> {
  try {
    const response = await fetch('https://api.coinbase.com/v2/prices/BTC-USD/spot', {
      signal: AbortSignal.timeout(3000)
    });
    
    if (!response.ok) {
      throw new Error(`Coinbase API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    return {
      name: 'Coinbase',
      price: parseFloat(data.data.amount),
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('Coinbase fetch error:', error);
    return { name: 'Coinbase', price: null, timestamp: Date.now() };
  }
}

// Fetch price from Kraken
async function fetchKrakenPrice(): Promise<PriceSource> {
  try {
    const response = await fetch('https://api.kraken.com/0/public/Ticker?pair=XBTUSD', {
      signal: AbortSignal.timeout(3000)
    });
    
    if (!response.ok) {
      throw new Error(`Kraken API error: ${response.statusText}`);
    }
    
    const data = await response.json();
    const result = data.result?.XXBTZUSD || data.result?.XBTUSD;
    
    if (!result) {
      throw new Error('Invalid Kraken response format');
    }
    
    return {
      name: 'Kraken',
      price: parseFloat(result.c[0]), // Current price
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('Kraken fetch error:', error);
    return { name: 'Kraken', price: null, timestamp: Date.now() };
  }
}

// Calculate median of an array of numbers
function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0;
  
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  
  if (sorted.length % 2 === 0) {
    return (sorted[middle - 1] + sorted[middle]) / 2;
  }
  return sorted[middle];
}

// Fetch Bitcoin price from multiple sources and return median
export async function fetchMultiSourceBitcoinPrice(): Promise<BitcoinPriceData> {
  try {
    // Fetch from Coinbase and Kraken in parallel for speed
    // Binance is excluded due to 451 error (geo-restrictions)
    const [coinbase, kraken] = await Promise.all([
      fetchCoinbasePrice(),
      fetchKrakenPrice()
    ]);
    
    // Collect valid prices
    const sources: PriceSource[] = [coinbase, kraken];
    const validPrices = sources
      .filter(s => s.price !== null && s.price > 0)
      .map(s => s.price as number);
    
    if (validPrices.length === 0) {
      throw new Error('No valid prices from any exchange');
    }
    
    // Calculate median/average price for maximum accuracy
    const medianPrice = calculateMedian(validPrices);
    
    // Get source names that contributed to the price
    const activeSourceNames = sources
      .filter(s => s.price !== null && s.price > 0)
      .map(s => s.name);
    
    // Fetch 24h data, market cap, and volume from CoinGecko (most reliable for this data)
    let change24h = 0;
    let changePercent24h = 0;
    let marketCap: number | null = null;
    let volume24h: number | null = null;
    
    try {
      const cgResponse = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true',
        { signal: AbortSignal.timeout(3000) }
      );
      
      if (cgResponse.ok) {
        const cgData = await cgResponse.json();
        const bitcoin = cgData.bitcoin;
        
        if (bitcoin) {
          changePercent24h = bitcoin.usd_24h_change || 0;
          // Calculate change24h from percentage and current price
          change24h = (medianPrice * changePercent24h) / 100;
          marketCap = bitcoin.usd_market_cap || null;
          volume24h = bitcoin.usd_24h_vol || null;
        }
      }
    } catch (error) {
      console.error('Error fetching 24h data from CoinGecko:', error);
      
      // Fallback: Try to get 24h change from Kraken if CoinGecko fails
      try {
        const krakenResponse = await fetch('https://api.kraken.com/0/public/Ticker?pair=XBTUSD', {
          signal: AbortSignal.timeout(3000)
        });
        
        if (krakenResponse.ok) {
          const krakenData = await krakenResponse.json();
          const result = krakenData.result?.XXBTZUSD || krakenData.result?.XBTUSD;
          
          if (result && result.o) {
            // 'o' is opening price array (24h ago), take first element
            const openingPriceStr = Array.isArray(result.o) ? result.o[0] : result.o;
            const openingPrice = parseFloat(openingPriceStr);
            
            // Guard against malformed/invalid opening price
            if (!isNaN(openingPrice) && openingPrice > 1000) {
              change24h = medianPrice - openingPrice;
              changePercent24h = (change24h / openingPrice) * 100;
            } else {
              console.warn('Invalid Kraken opening price:', openingPriceStr);
            }
          }
        }
      } catch (krakenError) {
        console.error('Error fetching 24h data from Kraken:', krakenError);
      }
    }
    
    console.log(`Bitcoin price sources: ${activeSourceNames.join(', ')} | Median: $${medianPrice.toFixed(2)}`);
    
    return {
      price: medianPrice,
      change24h,
      changePercent24h,
      marketCap,
      volume24h,
      sources: activeSourceNames,
      timestamp: Date.now()
    };
  } catch (error) {
    console.error('Multi-source Bitcoin price fetch failed:', error);
    throw error;
  }
}

// Multi-source block height fetching for maximum accuracy
// Fetches from blockchain.info, blockstream.info, and mempool.space

interface BlockHeightSource {
  name: string;
  height: number | null;
}

// Fetch block height from blockchain.info
async function fetchBlockchainInfoHeight(): Promise<BlockHeightSource> {
  try {
    const response = await fetch('https://blockchain.info/q/getblockcount', {
      signal: AbortSignal.timeout(3000)
    });
    
    if (!response.ok) {
      throw new Error(`Blockchain.info error: ${response.status}`);
    }
    
    const blockText = await response.text();
    const blockHeight = parseInt(blockText);
    
    if (isNaN(blockHeight)) {
      throw new Error('Invalid block height format');
    }
    
    return { name: 'Blockchain.info', height: blockHeight };
  } catch (error) {
    console.error('Blockchain.info block height error:', error);
    return { name: 'Blockchain.info', height: null };
  }
}

// Fetch block height from blockstream.info
async function fetchBlockstreamHeight(): Promise<BlockHeightSource> {
  try {
    const response = await fetch('https://blockstream.info/api/blocks/tip/height', {
      signal: AbortSignal.timeout(3000)
    });
    
    if (!response.ok) {
      throw new Error(`Blockstream error: ${response.status}`);
    }
    
    const blockText = await response.text();
    const blockHeight = parseInt(blockText);
    
    if (isNaN(blockHeight)) {
      throw new Error('Invalid block height format');
    }
    
    return { name: 'Blockstream', height: blockHeight };
  } catch (error) {
    console.error('Blockstream block height error:', error);
    return { name: 'Blockstream', height: null };
  }
}

// Fetch block height from mempool.space
async function fetchMempoolSpaceHeight(): Promise<BlockHeightSource> {
  try {
    const response = await fetch('https://mempool.space/api/blocks/tip/height', {
      signal: AbortSignal.timeout(3000)
    });
    
    if (!response.ok) {
      throw new Error(`Mempool.space error: ${response.status}`);
    }
    
    const blockText = await response.text();
    const blockHeight = parseInt(blockText);
    
    if (isNaN(blockHeight)) {
      throw new Error('Invalid block height format');
    }
    
    return { name: 'Mempool.space', height: blockHeight };
  } catch (error) {
    console.error('Mempool.space block height error:', error);
    return { name: 'Mempool.space', height: null };
  }
}

// Fetch block height from multiple sources and return the highest (most current)
// Includes monotonic validation to ensure block heights never decrease
export async function fetchBlockHeight(lastKnownHeight?: number | null): Promise<number | null> {
  try {
    // Fetch from all sources in parallel
    const [blockchainInfo, blockstream, mempoolSpace] = await Promise.all([
      fetchBlockchainInfoHeight(),
      fetchBlockstreamHeight(),
      fetchMempoolSpaceHeight()
    ]);
    
    // Collect valid block heights
    const sources: BlockHeightSource[] = [blockchainInfo, blockstream, mempoolSpace];
    const validHeights = sources
      .filter(s => s.height !== null && s.height > 800000) // Sanity check: Bitcoin is well past block 800k
      .map(s => ({ name: s.name, height: s.height as number }));
    
    if (validHeights.length === 0) {
      console.warn('No valid block heights from any source');
      // If we have a last known height, keep using it
      if (lastKnownHeight && lastKnownHeight > 800000) {
        console.warn(`Using last known block height: ${lastKnownHeight}`);
        return lastKnownHeight;
      }
      return null;
    }
    
    // Use the highest block height (most current)
    const maxHeight = Math.max(...validHeights.map(h => h.height));
    
    // Monotonic validation: block heights should never decrease
    if (lastKnownHeight && maxHeight < lastKnownHeight) {
      console.warn(`Block height regression detected: ${maxHeight} < ${lastKnownHeight}. Keeping last known height.`);
      return lastKnownHeight;
    }
    
    // Additional sanity check: reject heights that are suspiciously high
    // Bitcoin blocks are mined ~every 10 minutes, so max ~144 blocks per day
    if (lastKnownHeight && maxHeight > lastKnownHeight + 1000) {
      console.warn(`Block height suspiciously high: ${maxHeight} vs last known ${lastKnownHeight}. Rejecting.`);
      return lastKnownHeight;
    }
    
    const sourceWithMax = validHeights.find(h => h.height === maxHeight);
    console.log(`Block height sources: ${validHeights.map(h => `${h.name}:${h.height}`).join(', ')} | Using: ${maxHeight} from ${sourceWithMax?.name}`);
    
    return maxHeight;
  } catch (error) {
    console.error('Multi-source block height fetch failed:', error);
    // If we have a last known height, keep using it during errors
    if (lastKnownHeight && lastKnownHeight > 800000) {
      console.warn(`Using last known block height due to error: ${lastKnownHeight}`);
      return lastKnownHeight;
    }
    return null;
  }
}
