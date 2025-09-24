import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertNewsletterSchema, insertBookSchema, insertVideoSchema, insertNewsletterArticleSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Bitcoin data endpoint
  app.get("/api/bitcoin", async (req, res) => {
    try {
      const data = await storage.getLatestBitcoinData();
      if (!data) {
        // Fetch from CoinGecko API and blockchain.info for block height
        const [priceResponse, blockResponse] = await Promise.all([
          fetch(`https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true&include_market_cap=true&include_24hr_vol=true`),
          fetch(`https://blockchain.info/q/getblockcount`)
        ]);
        
        if (!priceResponse.ok) {
          throw new Error("Failed to fetch Bitcoin price data");
        }
        
        if (!blockResponse.ok) {
          console.warn("Failed to fetch Bitcoin block height from blockchain.info:", blockResponse.status, blockResponse.statusText);
        }
        
        const apiData = await priceResponse.json();
        const bitcoin = apiData.bitcoin;
        
        let blockHeight = null;
        if (blockResponse.ok) {
          try {
            const blockText = await blockResponse.text();
            console.log("Block height response text:", blockText);
            blockHeight = parseInt(blockText);
            if (isNaN(blockHeight)) {
              console.warn("Block height response is not a valid number:", blockText);
              blockHeight = null;
            }
          } catch (error) {
            console.error("Error parsing block height:", error);
            blockHeight = null;
          }
        }
        
        const bitcoinData = {
          price: bitcoin.usd,
          change24h: bitcoin.usd_24h_change || 0,
          changePercent24h: bitcoin.usd_24h_change || 0,
          marketCap: bitcoin.usd_market_cap || null,
          volume24h: bitcoin.usd_24h_vol || null,
          blockHeight: blockHeight || null,
        };
        
        const savedData = await storage.updateBitcoinData(bitcoinData);
        res.json(savedData);
      } else {
        res.json(data);
      }
    } catch (error) {
      console.error("Error fetching Bitcoin data:", error);
      res.status(500).json({ message: "Failed to fetch Bitcoin data" });
    }
  });

  // Macro metrics endpoint
  app.get("/api/macro-metrics", async (req, res) => {
    try {
      const metrics = await storage.getAllMacroMetrics();
      
      // If no metrics exist, populate with initial data
      if (metrics.length === 0) {
        const defaultMetrics = [
          // Traditional Market Indices
          { name: "S&P 500", value: "4,567.80", change: "+0.75%", changeType: "positive", unit: "", frequency: "live" },
          { name: "Nasdaq", value: "14,234.56", change: "+1.12%", changeType: "positive", unit: "", frequency: "live" },
          { name: "Dow Jones", value: "34,892.45", change: "+0.54%", changeType: "positive", unit: "", frequency: "live" },
          { name: "Russell 2000", value: "1,987.34", change: "-0.23%", changeType: "negative", unit: "", frequency: "live" },
          
          // Volatility & Risk
          { name: "VIX", value: "15.67", change: "-1.23%", changeType: "positive", unit: "", frequency: "live" },
          { name: "BTC Fear & Greed", value: "62", change: "+5", changeType: "negative", unit: "", frequency: "daily" },
          
          // Currency & Dollar Strength
          { name: "DXY Index", value: "103.45", change: "+0.12%", changeType: "negative", unit: "", frequency: "live" },
          { name: "EUR/USD", value: "1.0876", change: "-0.08%", changeType: "negative", unit: "", frequency: "live" },
          { name: "GBP/USD", value: "1.2734", change: "+0.15%", changeType: "positive", unit: "", frequency: "live" },
          { name: "JPY/USD", value: "148.92", change: "+0.23%", changeType: "negative", unit: "", frequency: "live" },
          
          // Commodities
          { name: "Gold Price", value: "$2,067", change: "+0.45%", changeType: "positive", unit: "$", frequency: "live" },
          { name: "Silver Price", value: "$24.78", change: "+0.67%", changeType: "positive", unit: "$", frequency: "live" },
          { name: "Oil (WTI)", value: "$78.92", change: "-1.67%", changeType: "negative", unit: "$", frequency: "live" },
          { name: "Oil (Brent)", value: "$83.45", change: "-1.45%", changeType: "negative", unit: "$", frequency: "live" },
          { name: "Copper", value: "$8,456", change: "-0.34%", changeType: "negative", unit: "$", frequency: "live" },
          
          // Interest Rates & Bonds
          { name: "Fed Funds Rate", value: "5.25%", change: "Unchanged", changeType: "neutral", unit: "%", frequency: "meeting" },
          { name: "Fed Funds Futures", value: "4.85%", change: "-0.15%", changeType: "positive", unit: "%", frequency: "live" },
          { name: "10Y Treasury", value: "4.47%", change: "-0.03%", changeType: "positive", unit: "%", frequency: "live" },
          { name: "2Y Treasury", value: "4.92%", change: "-0.05%", changeType: "positive", unit: "%", frequency: "live" },
          { name: "30Y Treasury", value: "4.61%", change: "-0.02%", changeType: "positive", unit: "%", frequency: "live" },
          { name: "10Y-2Y Spread", value: "-45 bps", change: "+2 bps", changeType: "positive", unit: "bps", frequency: "live" },
          { name: "Int'l Bond Spreads", value: "+67 bps", change: "+3 bps", changeType: "negative", unit: "bps", frequency: "live" },
          
          // Economic Indicators
          { name: "CPI (YoY)", value: "3.2%", change: "+0.1%", changeType: "negative", unit: "%", frequency: "monthly" },
          { name: "PPI (YoY)", value: "2.4%", change: "-0.2%", changeType: "positive", unit: "%", frequency: "monthly" },
          { name: "Employment Rate", value: "3.7%", change: "-0.1%", changeType: "positive", unit: "%", frequency: "monthly" },
          { name: "Global M2", value: "$87.2T", change: "+2.1%", changeType: "negative", unit: "$", frequency: "quarterly" },
        ];
        
        for (const metric of defaultMetrics) {
          await storage.updateMacroMetric(metric);
        }
        
        const updatedMetrics = await storage.getAllMacroMetrics();
        res.json(updatedMetrics);
      } else {
        res.json(metrics);
      }
    } catch (error) {
      console.error("Error fetching macro metrics:", error);
      res.status(500).json({ message: "Failed to fetch macro metrics" });
    }
  });

  // Correlations endpoint
  app.get("/api/correlations", async (req, res) => {
    try {
      const correlations = await storage.getAllCorrelations();
      
      // If no correlations exist, populate with initial data
      if (correlations.length === 0) {
        const defaultCorrelations = [
          { asset1: "Bitcoin", asset2: "Gold", correlation: 0.23, period: "30d" },
          { asset1: "Bitcoin", asset2: "DXY", correlation: -0.67, period: "30d" },
          { asset1: "Bitcoin", asset2: "10Y Treasury", correlation: 0.12, period: "30d" },
        ];
        
        for (const correlation of defaultCorrelations) {
          await storage.updateCorrelation(correlation);
        }
        
        const updatedCorrelations = await storage.getAllCorrelations();
        res.json(updatedCorrelations);
      } else {
        res.json(correlations);
      }
    } catch (error) {
      console.error("Error fetching correlations:", error);
      res.status(500).json({ message: "Failed to fetch correlations" });
    }
  });

  // Books endpoint
  app.get("/api/books", async (req, res) => {
    try {
      const books = await storage.getAllBooks();
      
      // If no books exist, populate with initial data
      if (books.length === 0) {
        const defaultBooks = [
          {
            title: "The Bitcoin Standard",
            author: "Saifedean Ammous",
            description: "The decentralized alternative to central banking",
            category: "Essential",
            imageUrl: "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1543944264i/36448501.jpg",
            amazonUrl: "https://www.amazon.com/Bitcoin-Standard-Decentralized-Alternative-Central/dp/1119473861",
          },
          {
            title: "The Fiat Standard",
            author: "Saifedean Ammous", 
            description: "The debt slavery alternative to human civilization",
            category: "Critical",
            imageUrl: "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1640027546i/59542108.jpg",
            amazonUrl: "https://www.amazon.com/Fiat-Standard-Debt-Slavery-Alternative/dp/1544526474",
          },
          {
            title: "Layered Money",
            author: "Nik Bhatia",
            description: "From gold and dollars to Bitcoin and central bank digital currencies",
            category: "Foundation",
            imageUrl: "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1577896524i/49810315.jpg",
            amazonUrl: "https://www.amazon.com/Layered-Money-Bitcoin-Digital-Currencies/dp/1544505671",
          },
          {
            title: "Human Action",
            author: "Ludwig von Mises",
            description: "A treatise on economics",
            category: "Advanced",
            imageUrl: "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1320481972i/81912.jpg",
            amazonUrl: "https://www.amazon.com/Human-Action-Treatise-Economics/dp/0865976317",
          },
          {
            title: "The Price of Tomorrow",
            author: "Jeff Booth",
            description: "Why deflation is the key to an abundant future",
            category: "Future",
            imageUrl: "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1569287084i/46932993.jpg",
            amazonUrl: "https://www.amazon.com/Price-Tomorrow-Deflation-Abundant-Future/dp/1999257405",
          },
          {
            title: "Broken Money",
            author: "Lyn Alden",
            description: "Why our financial system is failing us and how we can make it better",
            category: "Current",
            imageUrl: "https://images-na.ssl-images-amazon.com/images/S/compressed.photo.goodreads.com/books/1677686774i/123145944.jpg",
            amazonUrl: "https://www.amazon.com/Broken-Money-Financial-System-Failing/dp/1544526474",
          },
        ];
        
        for (const book of defaultBooks) {
          await storage.createBook(book);
        }
        
        const updatedBooks = await storage.getAllBooks();
        res.json(updatedBooks);
      } else {
        res.json(books);
      }
    } catch (error) {
      console.error("Error fetching books:", error);
      res.status(500).json({ message: "Failed to fetch books" });
    }
  });

  // Videos endpoint
  app.get("/api/videos", async (req, res) => {
    try {
      const videos = await storage.getAllVideos();
      
      // If no videos exist, populate with initial data
      if (videos.length === 0) {
        const defaultVideos = [
          {
            title: "The Bitcoin Standard Explained",
            creator: "@econexplainer",
            thumbnailUrl: null,
            videoUrl: null,
          },
          {
            title: "Fed Policy & Bitcoin",
            creator: "@macroanalyst",
            thumbnailUrl: null,
            videoUrl: null,
          },
          {
            title: "Dollar Collapse Theory",
            creator: "@dollardebate",
            thumbnailUrl: null,
            videoUrl: null,
          },
          {
            title: "Inflation Reality Check",
            creator: "@realinflation",
            thumbnailUrl: null,
            videoUrl: null,
          },
        ];
        
        for (const video of defaultVideos) {
          await storage.createVideo(video);
        }
        
        const updatedVideos = await storage.getAllVideos();
        res.json(updatedVideos);
      } else {
        res.json(videos);
      }
    } catch (error) {
      console.error("Error fetching videos:", error);
      res.status(500).json({ message: "Failed to fetch videos" });
    }
  });

  // Newsletter subscription
  app.post("/api/newsletter", async (req, res) => {
    try {
      const validatedData = insertNewsletterSchema.parse(req.body);
      const subscription = await storage.subscribeNewsletter(validatedData);
      res.json({ message: "Successfully subscribed to BOLT newsletter", subscription });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: "Invalid email format", errors: error.errors });
      } else {
        console.error("Error subscribing to newsletter:", error);
        res.status(500).json({ message: "Failed to subscribe to newsletter" });
      }
    }
  });

  // Newsletter subscriber count
  app.get("/api/newsletter/count", async (req, res) => {
    try {
      const count = await storage.getNewsletterCount();
      res.json({ count });
    } catch (error) {
      console.error("Error getting newsletter count:", error);
      res.status(500).json({ message: "Failed to get newsletter count" });
    }
  });

  // Historical data endpoint
  app.get("/api/historical/:asset/:period", async (req, res) => {
    try {
      const { asset, period } = req.params;
      
      // Validate asset
      if (!['BTC', 'SPX', 'GOLD'].includes(asset)) {
        return res.status(400).json({ message: "Invalid asset. Must be BTC, SPX, or GOLD" });
      }
      
      // Validate period
      if (!['1M', '3M', '6M'].includes(period)) {
        return res.status(400).json({ message: "Invalid period. Must be 1M, 3M, or 6M" });
      }

      const data = await storage.getHistoricalData(asset, period);
      
      // If no data exists, populate with sample data
      if (data.length === 0) {
        const sampleData = generateSampleHistoricalData(asset, period);
        for (const dataPoint of sampleData) {
          await storage.insertHistoricalData(dataPoint);
        }
        const updatedData = await storage.getHistoricalData(asset, period);
        res.json(updatedData);
      } else {
        res.json(data);
      }
    } catch (error) {
      console.error("Error fetching historical data:", error);
      res.status(500).json({ message: "Failed to fetch historical data" });
    }
  });

  // Newsletter articles endpoints
  app.get("/api/newsletter-articles", async (req, res) => {
    try {
      const articles = await storage.getAllNewsletterArticles();
      res.json(articles);
    } catch (error) {
      console.error("Error fetching newsletter articles:", error);
      res.status(500).json({ message: "Failed to fetch newsletter articles" });
    }
  });

  app.get("/api/newsletter-articles/featured", async (req, res) => {
    try {
      const articles = await storage.getFeaturedNewsletterArticles();
      
      // If no articles exist, populate with initial data
      if (articles.length === 0) {
        const defaultArticles = [
          {
            title: "The Fed's Next Move: Reading the Economic Tea Leaves",
            excerpt: "Powell's latest speech hints at a potential pause in rate hikes. We break down what this means for Bitcoin and traditional markets in the coming quarters.",
            readTime: "4 min read",
            category: "Federal Reserve",
            featured: true,
            publishedAt: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
          },
          {
            title: "Bitcoin's Correlation with Gold Hits New Highs",
            excerpt: "Our analysis shows Bitcoin's 30-day correlation with gold has reached 0.67, the highest in two years. What's driving this convergence?",
            readTime: "3 min read",
            category: "Market Analysis",
            featured: true,
            publishedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
          },
          {
            title: "The Real Inflation Picture: Beyond the CPI Headlines",
            excerpt: "While headline CPI showed 3.2%, our basket of everyday goods tells a different story. See which sectors are still experiencing double-digit inflation.",
            readTime: "5 min read",
            category: "Inflation",
            featured: true,
            publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
          },
        ];
        
        for (const article of defaultArticles) {
          await storage.createNewsletterArticle(article);
        }
        
        const updatedArticles = await storage.getFeaturedNewsletterArticles();
        res.json(updatedArticles);
      } else {
        res.json(articles);
      }
    } catch (error) {
      console.error("Error fetching featured newsletter articles:", error);
      res.status(500).json({ message: "Failed to fetch featured newsletter articles" });
    }
  });

  // Deep dive articles endpoints
  app.get("/api/deep-dive-articles", async (req, res) => {
    try {
      const articles = await storage.getAllDeepDiveArticles();
      res.json(articles);
    } catch (error) {
      console.error("Error fetching deep dive articles:", error);
      res.status(500).json({ message: "Failed to fetch deep dive articles" });
    }
  });

  app.get("/api/deep-dive-articles/featured", async (req, res) => {
    try {
      const articles = await storage.getFeaturedDeepDiveArticles();
      
      // If no articles exist, populate with initial data
      if (articles.length === 0) {
        const defaultArticles = [
          {
            title: "The GENIUS Act: Bitcoin's Path to Federal Adoption",
            description: "Comprehensive analysis of the proposed GENIUS Act and how it could position Bitcoin as a strategic national asset. We examine the legislative framework, bipartisan support, and implications for monetary policy.",
            content: null, // Will link to external source
            category: "Legislation",
            tags: ["GENIUS Act", "Federal Policy", "Strategic Reserve", "Congressional Bills"],
            readTime: "12 min read",
            externalUrl: "https://cynthialummis.senate.gov/genius-act/",
            featured: true,
            publishedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          },
          {
            title: "Central Bank Digital Currencies: The Global Race Intensifies",
            description: "As China's digital yuan gains traction and the EU accelerates CBDC development, we analyze how digital sovereign currencies could reshape global monetary systems and Bitcoin's role as neutral money.",
            content: null,
            category: "Geopolitics",
            tags: ["CBDC", "Digital Yuan", "Monetary Sovereignty", "Global Finance"],
            readTime: "15 min read",
            externalUrl: null,
            featured: true,
            publishedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
          },
          {
            title: "The Energy Nexus: Bitcoin Mining and National Grid Stability",
            description: "Deep dive into how Bitcoin mining operations are increasingly becoming grid stabilizers, providing demand response services, and supporting renewable energy development across Texas, Wyoming, and beyond.",
            content: null,
            category: "Macro Economics",
            tags: ["Energy Markets", "Grid Stability", "Renewable Energy", "Mining Economics"],
            readTime: "18 min read",
            externalUrl: null,
            featured: true,
            publishedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
          },
          {
            title: "Dedollarization Accelerates: BRICS Currency Basket Analysis",
            description: "Examining the implications of BRICS nations' push for alternative settlement systems. How the proposed currency basket affects US dollar dominance and Bitcoin's emergence as apolitical settlement layer.",
            content: null,
            category: "Geopolitics",
            tags: ["BRICS", "Dedollarization", "Settlement Systems", "Currency Wars"],
            readTime: "14 min read",
            externalUrl: null,
            featured: true,
            publishedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
          },
          {
            title: "Federal Reserve's Balance Sheet Normalization: The Bitcoin Correlation",
            description: "Quantitative analysis of Bitcoin's price behavior during previous Fed tightening cycles. We model potential scenarios for Bitcoin during continued balance sheet reduction and what it means for macro investors.",
            content: null,
            category: "Macro Economics",
            tags: ["Federal Reserve", "Balance Sheet", "Quantitative Tightening", "Correlation Analysis"],
            readTime: "16 min read",
            externalUrl: null,
            featured: true,
            publishedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), // 2 weeks ago
          },
          {
            title: "The Silicon Valley Bank Collapse: Systemic Risk in the Digital Age",
            description: "Post-mortem analysis of SVB's failure and its implications for the traditional banking system. How duration risk, deposit flight, and digital bank runs accelerate financial instability in modern markets.",
            content: null,
            category: "Macro Economics",
            tags: ["Banking Crisis", "Systemic Risk", "Duration Risk", "Financial Stability"],
            readTime: "20 min read",
            externalUrl: null,
            featured: true,
            publishedAt: new Date(Date.now() - 21 * 24 * 60 * 60 * 1000), // 3 weeks ago
          },
        ];
        
        for (const article of defaultArticles) {
          await storage.createDeepDiveArticle(article);
        }
        
        const updatedArticles = await storage.getFeaturedDeepDiveArticles();
        res.json(updatedArticles);
      } else {
        res.json(articles);
      }
    } catch (error) {
      console.error("Error fetching featured deep dive articles:", error);
      res.status(500).json({ message: "Failed to fetch featured deep dive articles" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Sample data generation for historical charts
function generateSampleHistoricalData(asset: string, period: string) {
  const now = new Date();
  const periodDays = period === '1M' ? 30 : period === '3M' ? 90 : 180; // 6M
  const dataPoints = [];
  
  // Base prices
  const basePrices = {
    'BTC': 43500,
    'SPX': 4500,
    'GOLD': 2000
  };
  
  const basePrice = basePrices[asset as keyof typeof basePrices];
  
  for (let i = periodDays; i >= 0; i--) {
    const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
    // Generate realistic price variations
    const volatility = asset === 'BTC' ? 0.03 : asset === 'SPX' ? 0.015 : 0.01;
    const randomChange = (Math.random() - 0.5) * 2 * volatility;
    const trend = asset === 'BTC' ? 0.001 : asset === 'SPX' ? 0.0005 : 0.0003;
    
    const price = basePrice * (1 + (periodDays - i) * trend + randomChange);
    
    dataPoints.push({
      asset,
      price,
      date,
    });
  }
  
  return dataPoints;
}
