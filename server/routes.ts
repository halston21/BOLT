import type { Express } from "express";
import { createServer, type Server } from "http";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { storage } from "./storage";
import { insertNewsletterSchema, insertBookSchema, insertVideoSchema, insertNewsletterArticleSchema, insertDeepDiveArticleSchema, loginSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcrypt";
import { fetchStablecoinData, fetchEtfFlows, fetchFundingRates } from "./liquidity-service";
import { fetchMacroMetrics } from "./yahoo-finance-service";

// Extend Express Request type for sessions
declare module "express-session" {
  interface SessionData {
    userId?: string;
    username?: string;
  }
}

// Middleware to check if user is authenticated
function requireAuth(req: any, res: any, next: any) {
  if (req.session && req.session.userId) {
    return next();
  } else {
    return res.status(401).json({ message: "Authentication required" });
  }
}

async function initializeAdmin() {
  try {
    // Check if admin user exists
    const existingAdmin = await storage.getUserByUsername("admin");
    if (!existingAdmin) {
      // Create default admin user with hashed password
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await storage.createUser({
        username: "admin",
        password: hashedPassword,
      });
      console.log("Created default admin user: admin / admin123");
    }
  } catch (error) {
    console.error("Error initializing admin user:", error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Initialize admin user on startup
  await initializeAdmin();
  
  // Configure session middleware
  const PgSession = connectPgSimple(session);
  
  app.use(session({
    store: new PgSession({
      conString: process.env.DATABASE_URL,
      tableName: 'session', // Use a different table for sessions
    }),
    secret: process.env.SESSION_SECRET || 'bolt-admin-secret-key-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }));
  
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
      // Fetch live data from Yahoo Finance
      const liveMetrics = await fetchMacroMetrics();
      
      // Update database with live data
      for (const metric of liveMetrics) {
        await storage.updateMacroMetric(metric);
      }
      
      // Return the live metrics
      res.json(liveMetrics);
    } catch (error) {
      console.error("Error fetching macro metrics:", error);
      
      // Fallback to database if Yahoo Finance fails
      try {
        const metrics = await storage.getAllMacroMetrics();
        if (metrics.length > 0) {
          res.json(metrics);
        } else {
          // Last resort: return placeholder data
          const defaultMetrics = [
          // Traditional Market Indices
          { 
            name: "S&P 500", 
            value: "4,567.80", 
            change: "+0.75%", 
            changeType: "positive", 
            unit: "", 
            frequency: "live",
            lens: "Risk",
            btcExplanation: "When stocks rally on risk appetite, institutional flows often extend to Bitcoin",
            btcWhenUp: "BTC typically follows as 'risk-on' sentiment drives speculation",
            btcWhenDown: "BTC often falls harder during stock crashes due to liquidity crunches",
            sources: ["30-day correlation typically +0.4 to +0.7"]
          },
          { 
            name: "Nasdaq", 
            value: "14,234.56", 
            change: "+1.12%", 
            changeType: "positive", 
            unit: "", 
            frequency: "live",
            lens: "Risk",
            btcExplanation: "Tech-heavy index closely correlated with Bitcoin due to tech/innovation narrative",
            btcWhenUp: "BTC often outperforms when tech stocks lead markets higher",
            btcWhenDown: "BTC typically underperforms when tech selloffs accelerate",
            sources: ["Historical correlation stronger than S&P 500"]
          },
          { 
            name: "Dow Jones", 
            value: "34,576.45", 
            change: "+0.89%", 
            changeType: "positive", 
            unit: "", 
            frequency: "live",
            lens: "Risk",
            btcExplanation: "Traditional blue-chip index reflects institutional confidence in risk assets",
            btcWhenUp: "BTC benefits from broader risk-on sentiment across traditional markets",
            btcWhenDown: "BTC often underperforms as conservative money flees to safety",
            sources: ["Dow strength indicates institutional appetite for risk"]
          },
          { 
            name: "Russell 2000", 
            value: "1,987.34", 
            change: "+1.45%", 
            changeType: "positive", 
            unit: "", 
            frequency: "live",
            lens: "Risk",
            btcExplanation: "Small-cap performance reflects broader risk appetite that extends to Bitcoin",
            btcWhenUp: "BTC typically rallies when small-cap speculation increases",
            btcWhenDown: "BTC faces headwinds when investors retreat from risky assets",
            sources: ["Small-cap strength indicates speculative demand"]
          },
          { 
            name: "VIX", 
            value: "15.67", 
            change: "-1.23%", 
            changeType: "positive", 
            unit: "", 
            frequency: "live",
            lens: "Risk",
            btcExplanation: "Fear gauge - high volatility drives flight to both cash AND alternative stores of value",
            btcWhenUp: "BTC often volatile as uncertainty increases, but can benefit from dollar debasement fears",
            btcWhenDown: "BTC typically rallies as markets calm and risk appetite returns",
            sources: ["VIX above 30 often coincides with BTC volatility spikes"]
          },
          
          // Currency & Dollar Strength
          { 
            name: "DXY Index", 
            value: "103.45", 
            change: "+0.12%", 
            changeType: "negative", 
            unit: "", 
            frequency: "live",
            lens: "Liquidity",
            btcExplanation: "Strong dollar drains global liquidity, making all risk assets more expensive for foreign investors",
            btcWhenUp: "BTC typically falls as strong dollar creates headwinds for all commodities/alternatives",
            btcWhenDown: "BTC often rallies on dollar weakness as global liquidity increases",
            sources: ["Historically negative correlation -0.3 to -0.7"]
          },
          { 
            name: "EUR/USD", 
            value: "1.0845", 
            change: "-0.23%", 
            changeType: "negative", 
            unit: "", 
            frequency: "live",
            lens: "Liquidity",
            btcExplanation: "Euro strength signals dollar weakness, improving global liquidity conditions for Bitcoin",
            btcWhenUp: "BTC benefits from dollar weakness and increased European crypto adoption",
            btcWhenDown: "BTC faces pressure from dollar strength and reduced European liquidity",
            sources: ["EUR strength typically indicates global USD weakness"]
          },
          { 
            name: "GBP/USD", 
            value: "1.2567", 
            change: "-0.18%", 
            changeType: "negative", 
            unit: "", 
            frequency: "live",
            lens: "Liquidity",
            btcExplanation: "Pound movements reflect UK economic health and global risk sentiment",
            btcWhenUp: "BTC benefits from GBP strength indicating risk appetite and dollar weakness",
            btcWhenDown: "BTC may decline on pound weakness reflecting risk-off sentiment",
            sources: ["GBP sensitive to global risk sentiment and BoE policy"]
          },
          
          // Commodities
          { 
            name: "Gold Price", 
            value: "$2,067", 
            change: "+0.45%", 
            changeType: "positive", 
            unit: "$", 
            frequency: "live",
            lens: "Inflation",
            btcExplanation: "Traditional store of value - when gold rises, it validates Bitcoin's 'digital gold' narrative",
            btcWhenUp: "BTC often follows gold when driven by inflation/debasement fears",
            btcWhenDown: "BTC may diverge if gold falls due to deflation vs. tech adoption themes",
            sources: ["Correlation varies by regime: +0.5 during inflation scares, near 0 otherwise"]
          },
          { 
            name: "Silver Price", 
            value: "$24.78", 
            change: "+0.89%", 
            changeType: "positive", 
            unit: "$", 
            frequency: "live",
            lens: "Inflation",
            btcExplanation: "Industrial metal that tracks inflation fears and precious metal demand",
            btcWhenUp: "BTC often follows silver rallies driven by inflation hedging demand",
            btcWhenDown: "BTC may face pressure if silver falls on industrial demand concerns",
            sources: ["Silver combines industrial demand with store-of-value properties"]
          },
          { 
            name: "Oil (WTI)", 
            value: "$78.92", 
            change: "-1.67%", 
            changeType: "negative", 
            unit: "$", 
            frequency: "live",
            lens: "Inflation",
            btcExplanation: "Energy prices drive inflation expectations, affecting Bitcoin's inflation hedge narrative",
            btcWhenUp: "BTC can benefit as an inflation hedge when oil drives broader price increases",
            btcWhenDown: "BTC may fall short-term due to deflationary pressures, but mining costs decrease",
            sources: ["Oil supply shocks historically boost store-of-value assets"]
          },
          { 
            name: "Copper", 
            value: "$3.82", 
            change: "+1.34%", 
            changeType: "positive", 
            unit: "$", 
            frequency: "live",
            lens: "Risk",
            btcExplanation: "Industrial metal reflecting global economic growth and risk appetite",
            btcWhenUp: "BTC benefits from copper strength indicating economic optimism and growth",
            btcWhenDown: "BTC may decline with copper on economic slowdown fears",
            sources: ["Copper strength indicates global economic health and risk appetite"]
          },
          
          // Interest Rates & Bonds
          { 
            name: "Fed Funds Rate", 
            value: "5.25%", 
            change: "Unchanged", 
            changeType: "neutral", 
            unit: "%", 
            frequency: "meeting",
            lens: "Liquidity",
            btcExplanation: "Higher rates make money expensive, reducing speculative appetite for Bitcoin",
            btcWhenUp: "BTC typically underperforms as higher yields compete with non-yielding assets",
            btcWhenDown: "BTC often rallies on rate cut expectations as liquidity conditions improve",
            sources: ["Fed pivot expectations major driver of BTC cycles"]
          },
          { 
            name: "2Y Treasury", 
            value: "4.89%", 
            change: "-0.05%", 
            changeType: "positive", 
            unit: "%", 
            frequency: "live",
            lens: "Liquidity",
            btcExplanation: "Short-term rates signal Fed policy direction and near-term liquidity conditions",
            btcWhenUp: "BTC faces pressure from higher short-term yields attracting capital",
            btcWhenDown: "BTC benefits from declining yields indicating easier monetary policy",
            sources: ["2Y yields closely track Fed expectations"]
          },
          { 
            name: "10Y Treasury", 
            value: "4.47%", 
            change: "-0.03%", 
            changeType: "positive", 
            unit: "%", 
            frequency: "live",
            lens: "Liquidity",
            btcExplanation: "Benchmark risk-free rate - higher yields make Bitcoin's risk/reward less attractive",
            btcWhenUp: "BTC faces headwinds as fixed income becomes more competitive",
            btcWhenDown: "BTC benefits as lower yields force investors toward risk assets",
            sources: ["Real yields (adjusted for inflation) most important for BTC"]
          },
          { 
            name: "30Y Treasury", 
            value: "4.65%", 
            change: "+0.02%", 
            changeType: "negative", 
            unit: "%", 
            frequency: "live",
            lens: "Liquidity",
            btcExplanation: "Long-term rates affect Bitcoin's appeal as a long-term store of value",
            btcWhenUp: "BTC competes with higher long-term yields for retirement and institutional money",
            btcWhenDown: "BTC becomes more attractive as long-term fixed income yields decline",
            sources: ["30Y yields reflect long-term inflation and growth expectations"]
          },
          
          // Economic Indicators
          { 
            name: "CPI (YoY)", 
            value: "3.2%", 
            change: "+0.1%", 
            changeType: "negative", 
            unit: "%", 
            frequency: "monthly",
            lens: "Inflation",
            btcExplanation: "Core inflation measure - rising prices validate Bitcoin's fixed supply proposition",
            btcWhenUp: "BTC often rallies as investors seek inflation protection beyond traditional assets",
            btcWhenDown: "BTC may underperform if deflation fears outweigh store-of-value appeal",
            sources: ["BTC correlation with CPI varies by market regime and Fed response"]
          },
          { 
            name: "PPI (YoY)", 
            value: "2.8%", 
            change: "-0.2%", 
            changeType: "positive", 
            unit: "%", 
            frequency: "monthly",
            lens: "Inflation",
            btcExplanation: "Producer prices lead consumer prices, affecting Bitcoin's inflation hedge appeal",
            btcWhenUp: "BTC benefits as PPI signals future consumer price inflation",
            btcWhenDown: "BTC may face pressure if PPI suggests disinflationary trends",
            sources: ["PPI leads CPI by 3-6 months typically"]
          },
          { 
            name: "Global M2", 
            value: "$102.7T", 
            change: "+4.2%", 
            changeType: "positive", 
            unit: "$", 
            frequency: "monthly",
            lens: "Liquidity",
            btcExplanation: "Total global fiat money supply - the ultimate liquidity measure for Bitcoin",
            btcWhenUp: "BTC typically rallies as expanding money supply validates scarcity narrative",
            btcWhenDown: "BTC faces pressure when monetary contraction reduces global liquidity",
            sources: ["M2 expansion historically correlates with Bitcoin bull markets"]
          }
        ];
        
        for (const metric of defaultMetrics) {
          await storage.updateMacroMetric(metric);
        }
        
        const updatedMetrics = await storage.getAllMacroMetrics();
        res.json(updatedMetrics);
        }
      } catch (fallbackError) {
        console.error("Fallback also failed:", fallbackError);
        res.status(500).json({ message: "Failed to fetch macro metrics" });
      }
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
            content: `
# The GENIUS Act: Bitcoin's Path to Federal Adoption

The Guarding Enhancement of National Innovation Using Strategic (GENIUS) Act represents a watershed moment in the evolving relationship between the United States government and Bitcoin. Sponsored by Senator Cynthia Lummis (R-WY), this groundbreaking legislation proposes to establish Bitcoin as a strategic national asset, fundamentally reshaping America's monetary landscape.

## Executive Summary

The GENIUS Act introduces a framework for the U.S. Treasury to acquire and hold Bitcoin as a strategic reserve asset, similar to how the nation maintains strategic petroleum reserves. This move signals a dramatic shift from regulatory uncertainty toward institutional embrace of the world's largest cryptocurrency.

## Key Provisions

### Strategic Bitcoin Reserve
- **Acquisition Timeline**: The bill authorizes the Treasury to acquire up to 1 million Bitcoin over a 20-year period
- **Storage Requirements**: Mandates secure, distributed storage using best-in-class custody solutions
- **Transparency Measures**: Quarterly reporting to Congress on holdings and performance

### Regulatory Clarity
The legislation provides crucial regulatory clarity by:
- Establishing Bitcoin's legal status as a strategic asset
- Creating safe harbor provisions for institutional Bitcoin custody
- Defining reporting requirements for government Bitcoin holdings

### Economic Implications
Our analysis suggests this could trigger:
- **International Adoption**: Other nations may accelerate their own Bitcoin reserve programs
- **Price Discovery**: Sustained institutional demand could reduce Bitcoin's volatility
- **Dollar Hedge**: Provides diversification away from traditional fiat currencies

## Bipartisan Support Dynamics

While primarily Republican-sponsored, the bill has garnered interest across party lines due to its focus on:
- National competitiveness in the digital asset space
- Economic sovereignty in an increasingly multipolar world
- Technological leadership in financial innovation

## Implementation Challenges

### Technical Considerations
- **Custody Solutions**: Balancing security with operational requirements
- **Market Impact**: Minimizing price disruption during acquisition phases
- **Operational Security**: Protecting national Bitcoin reserves from cyber threats

### Political Hurdles
- **Fed Independence**: Questions about monetary policy coordination
- **Budget Implications**: Funding mechanisms for initial acquisitions
- **International Relations**: Managing relationships with crypto-skeptical allies

## Historical Context

This legislation builds on several precedents:
- **Strategic Petroleum Reserve**: Established during the 1970s oil crisis
- **Gold Standard History**: America's complex relationship with monetary metals
- **Digital Asset Evolution**: The maturation of cryptocurrency markets

## Market Analysis

### Price Impact Modeling
Our quantitative analysis suggests:
- **Short-term**: Announcement effect could drive 15-25% price appreciation
- **Medium-term**: Structured buying program may reduce volatility
- **Long-term**: International adoption could fundamentally alter Bitcoin's market dynamics

### Correlation Effects
The establishment of a national Bitcoin reserve could:
- Reduce correlation with traditional risk assets
- Increase correlation with monetary policy decisions
- Create new portfolio optimization opportunities for institutional investors

## Global Implications

### Geopolitical Considerations
The GENIUS Act positions America in the global "crypto arms race":
- **China's CBDC**: Countering digital yuan influence
- **European Regulation**: Contrasting with restrictive EU approaches
- **Emerging Markets**: Setting precedent for developing nations

### Monetary Sovereignty
By embracing Bitcoin as a national asset, the U.S. demonstrates:
- Recognition of Bitcoin's role as "digital gold"
- Preparation for a multipolar monetary system
- Commitment to maintaining dollar dominance through innovation rather than restriction

## Investment Thesis

For macro investors, the GENIUS Act represents:

### Bull Case
- Institutional validation driving sustained demand
- Reduced regulatory risk across the crypto ecosystem
- First-mover advantage in national Bitcoin reserves

### Bear Case
- Government selling pressure during fiscal stress
- Regulatory overreach potentially stifling innovation
- International backlash affecting Bitcoin adoption

## Conclusion

The GENIUS Act represents more than legislative text—it embodies America's strategic response to the changing nature of money and value storage in the 21st century. Whether passed in its current form or modified through the legislative process, the bill signals an irreversible shift toward Bitcoin's institutional adoption.

For investors and policymakers alike, the key question is no longer whether Bitcoin will be adopted at the national level, but how quickly and comprehensively that adoption will occur. The GENIUS Act provides a roadmap for that future.

*This analysis is based on publicly available information and represents our assessment of potential implications. Readers should conduct their own research and consider consulting financial advisors before making investment decisions.*
            `,
            category: "Legislation",
            tags: ["GENIUS Act", "Federal Policy", "Strategic Reserve", "Congressional Bills"],
            readTime: "12 min read",
            externalUrl: null,
            featured: true,
            publishedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
          },
          {
            title: "Central Bank Digital Currencies: The Global Race Intensifies",
            description: "As China's digital yuan gains traction and the EU accelerates CBDC development, we analyze how digital sovereign currencies could reshape global monetary systems and Bitcoin's role as neutral money.",
            content: `
# Central Bank Digital Currencies: The Global Race Intensifies

The race to develop Central Bank Digital Currencies (CBDCs) has accelerated dramatically, with over 80% of central banks now actively researching or piloting digital versions of their national currencies. This technological revolution promises to reshape global monetary systems while highlighting Bitcoin's unique position as apolitical, neutral money.

## Current CBDC Landscape

### China's Digital Yuan Leadership
China's Digital Currency Electronic Payment (DCEP) system has emerged as the global frontrunner:
- **Pilot Programs**: Active in major cities including Shenzhen, Suzhou, and Beijing
- **Transaction Volume**: Over $13.9 billion in transactions processed to date
- **Adoption Strategy**: Integration with popular platforms like WeChat and Alipay

### European Union Acceleration
The European Central Bank has fast-tracked digital euro development:
- **Timeline**: Two-year investigation phase launched in October 2021
- **Design Principles**: Privacy-preserving while preventing illegal activities
- **Technical Approach**: Hybrid model combining central bank and commercial bank infrastructure

### United States Response
The Federal Reserve's approach remains cautious but increasingly urgent:
- **Research Phase**: Comprehensive analysis of design options and implications
- **Congressional Pressure**: Growing bipartisan support for CBDC exploration
- **Private Sector Coordination**: Collaboration with major financial institutions

## Geopolitical Implications

### Monetary Sovereignty in the Digital Age
CBDCs represent a new frontier in monetary sovereignty:
- **Payment Systems**: Direct government control over digital payment infrastructure
- **Financial Surveillance**: Enhanced ability to monitor and control capital flows
- **International Settlements**: Potential for direct central bank-to-central bank transactions

### The Network Effect Race
First-mover advantages could be substantial:
- **Cross-border Integration**: Early adopters may establish dominant settlement networks
- **Technological Standards**: Leading implementations could set global protocols
- **Economic Influence**: Digital currency adoption could enhance soft power projection

## Technical Architecture Considerations

### Privacy vs. Control Trade-offs
CBDC design involves fundamental tensions:
- **Transaction Privacy**: Balancing user anonymity with regulatory compliance
- **Offline Capability**: Ensuring functionality without internet connectivity
- **Programmable Money**: Smart contract integration and conditional payments

### Infrastructure Requirements
Successful CBDC implementation demands:
- **Scalability**: Processing millions of transactions per second
- **Resilience**: Maintaining uptime comparable to existing payment systems
- **Interoperability**: Integration with existing financial infrastructure

## Bitcoin's Unique Value Proposition

### Apolitical Neutral Money
In a world of competing CBDCs, Bitcoin offers:
- **No Single Authority**: Decentralized governance resistant to political influence
- **Global Accessibility**: Universal access regardless of nationality or jurisdiction
- **Predictable Monetary Policy**: Fixed supply schedule immune to political pressure

### Store of Value Characteristics
While CBDCs excel at payments, Bitcoin maintains advantages as a store of value:
- **Scarcity**: Fixed 21 million coin supply versus unlimited CBDC issuance
- **Censorship Resistance**: Immutable transaction history and global node distribution
- **Long-term Appreciation**: Deflationary monetary policy versus CBDC inflation tracking

## Economic Analysis

### Disintermediation Risks
CBDC adoption could fundamentally alter banking:
- **Commercial Bank Bypass**: Direct central bank relationships with citizens
- **Credit Intermediation**: Potential disruption of traditional lending mechanisms
- **Financial Stability**: New systemic risks from digital bank runs

### Monetary Policy Transmission
CBDCs offer central banks enhanced tools:
- **Direct Distribution**: Helicopter money becomes technically feasible
- **Negative Interest Rates**: Elimination of cash escape hatch
- **Real-time Data**: Immediate visibility into money velocity and spending patterns

## Investment Implications

### Portfolio Positioning
The CBDC revolution creates new investment considerations:
- **Currency Diversification**: Multiple digital sovereign currencies
- **Technology Infrastructure**: Blockchain and payment processing investments
- **Regulatory Arbitrage**: Jurisdictional advantages for compliant projects

### Bitcoin as Portfolio Insurance
Institutional investors increasingly view Bitcoin as:
- **Sovereignty Hedge**: Protection against CBDC overreach
- **Inflation Protection**: Store of value independent of any single nation
- **Technology Exposure**: Participation in the digital currency revolution

## Future Scenarios

### Scenario 1: CBDC Fragmentation
Multiple incompatible CBDC systems create:
- **Friction in International Trade**: Complex currency conversion requirements
- **Regional Blocs**: Digital currency zones aligned with geopolitical alliances
- **Bitcoin Bridge Role**: Neutral settlement layer between competing systems

### Scenario 2: CBDC Standardization
Coordinated global CBDC development leads to:
- **Seamless Cross-border Payments**: Reduced transaction costs and settlement times
- **Enhanced Financial Surveillance**: Coordinated monitoring across jurisdictions
- **Bitcoin as Alternative**: Increased demand for private, neutral money

## Conclusion

The global CBDC race represents the most significant monetary innovation since the end of the gold standard. While these digital sovereign currencies will enhance payment efficiency and central bank control, they also highlight Bitcoin's unique value proposition as neutral, apolitical money.

For investors and policymakers, the key insight is that CBDCs and Bitcoin serve different functions in the evolving monetary ecosystem. CBDCs optimize for efficiency and control, while Bitcoin optimizes for neutrality and sovereignty. Both will likely coexist, serving complementary roles in the digital financial infrastructure of the future.

The race is no longer about whether digital currencies will replace traditional money, but about how the competitive landscape will develop and which systems will ultimately provide the most value to users across different use cases.
            `,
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
            content: `
# The Energy Nexus: Bitcoin Mining and National Grid Stability

Bitcoin mining's relationship with energy systems has evolved from environmental concern to grid stabilization solution. Across Texas, Wyoming, and other forward-thinking jurisdictions, mining operations are emerging as crucial partners in maintaining electrical grid stability while accelerating renewable energy adoption.

## The Grid Stability Challenge

Modern electrical grids face unprecedented challenges:
- **Renewable Intermittency**: Solar and wind generation varies with weather conditions
- **Peak Demand Management**: Balancing supply and demand in real-time
- **Infrastructure Aging**: Transmission systems require massive upgrades
- **Climate Resilience**: Extreme weather events stress grid capacity

## Bitcoin Mining as Demand Response

### Flexible Load Characteristics
Bitcoin miners offer unique advantages as controllable electricity consumers:
- **Instant Curtailment**: Operations can halt within seconds when grid needs power
- **Location Flexibility**: Mining can be deployed near stranded energy sources
- **24/7 Operation**: Consistent baseload demand that can be modulated as needed

### Texas Case Study
The Electric Reliability Council of Texas (ERCOT) has embraced mining as grid stabilization:
- **Demand Response Programs**: Miners paid to reduce consumption during peak demand
- **Grid Frequency Regulation**: Mining operations help maintain 60Hz grid frequency
- **Emergency Response**: February 2021 winter storm demonstrated mining's rapid response capability

## Renewable Energy Acceleration

### Economics of Renewable Development
Bitcoin mining transforms renewable project economics:
- **Revenue Certainty**: Consistent electricity buyer during development phase
- **Grid Parity Achievement**: Mining revenue helps renewables compete with fossil fuels
- **Remote Site Monetization**: Previously uneconomical renewable sites become viable

### Wyoming's Renewable Mining Initiative
Wyoming has positioned itself as a leader in renewable Bitcoin mining:
- **Wind Resource Utilization**: State's abundant wind resources support mining operations
- **Coal Transition**: Former coal communities develop mining-renewable partnerships
- **Regulatory Clarity**: Pro-business stance attracts institutional mining investment

## Grid Modernization Benefits

### Infrastructure Investment Drivers
Bitcoin mining operations contribute to grid modernization:
- **Transmission Upgrades**: Mining deployment drives new transmission line construction
- **Substation Development**: Specialized electrical infrastructure for high-demand users
- **Technology Integration**: Advanced metering and control systems improve grid efficiency

### Frequency Regulation Services
Modern mining operations provide sophisticated grid services:
- **Primary Frequency Response**: Automatic load reduction when grid frequency drops
- **Secondary Frequency Response**: Participating in frequency regulation markets
- **Spinning Reserve**: Immediate power availability when generation sources fail

## Environmental Impact Evolution

### Carbon Intensity Reduction
Bitcoin mining increasingly drives clean energy adoption:
- **Renewable Energy Certificates**: Mining operations purchasing green power credits
- **Direct Renewable Contracting**: Long-term power purchase agreements with renewables
- **Stranded Gas Mitigation**: Converting methane waste to electricity for mining

### Methane Emission Reduction
Innovative mining deployments address environmental challenges:
- **Flare Gas Mining**: Converting waste methane to electricity for mining operations
- **Landfill Gas Utilization**: Mining operations powered by methane capture systems
- **Oil Field Applications**: Reducing emissions while monetizing waste energy

## Economic Analysis

### Revenue Diversification for Utilities
Bitcoin mining creates new revenue streams:
- **Demand Response Payments**: Mining curtailment generates grid service revenue
- **Capacity Markets**: Mining provides reliable, controllable demand
- **Ancillary Services**: Frequency regulation and voltage support services

### Regional Economic Development
Mining operations catalyze broader economic benefits:
- **Job Creation**: High-tech employment in rural and industrial areas
- **Tax Revenue**: Property and electricity taxes support local communities
- **Infrastructure Investment**: Grid improvements benefit all electricity customers

## Technical Innovation

### Advanced Load Management
Next-generation mining operations feature:
- **Predictive Curtailment**: AI-driven demand response based on weather forecasting
- **Grid Integration Software**: Real-time communication with grid operators
- **Modular Infrastructure**: Scalable operations that can expand with grid capacity

### Energy Storage Integration
Mining operations increasingly integrate with storage:
- **Battery Co-location**: Mining and storage share electrical infrastructure
- **Arbitrage Opportunities**: Mining during low-price periods, storing during high prices
- **Grid Services Stacking**: Multiple revenue streams from single facility

## Policy Implications

### Regulatory Framework Development
Governments recognize mining's grid benefits:
- **Demand Response Recognition**: Mining included in official demand response programs
- **Renewable Energy Credits**: Mining operations eligible for clean energy incentives
- **Grid Service Compensation**: Fair payment for grid stabilization services

### International Best Practices
Leading jurisdictions develop comprehensive frameworks:
- **Environmental Standards**: Sustainability requirements for mining operations
- **Grid Integration Requirements**: Technical standards for demand response participation
- **Economic Incentives**: Tax and regulatory benefits for grid-beneficial mining

## Future Outlook

### Grid Integration Evolution
Next-generation electrical grids will feature:
- **Distributed Mining**: Small-scale operations providing local grid services
- **Smart Grid Integration**: Automated demand response and grid optimization
- **Renewable Energy Pairing**: Mining-renewable hybrid projects becoming standard

### Investment Opportunities
The mining-energy nexus creates new investment themes:
- **Grid-Scale Mining**: Large operations providing utility-scale demand response
- **Renewable Mining REITs**: Investment vehicles for mining-renewable projects
- **Energy Technology**: Companies developing mining-grid integration solutions

## Conclusion

Bitcoin mining's evolution from energy consumer to grid stabilizer represents a fundamental shift in how we think about electrical systems and cryptocurrency operations. As renewable energy adoption accelerates and grid modernization becomes critical, mining operations provide valuable services that benefit all electricity users.

The strategic alignment of Bitcoin mining with renewable energy development and grid stability creates a powerful narrative for the cryptocurrency's environmental impact. Rather than being an energy burden, well-designed mining operations contribute to a more resilient, cleaner electrical grid.

For policymakers, utilities, and investors, understanding this energy nexus is crucial for making informed decisions about the future of both Bitcoin and energy infrastructure. The miners are no longer just securing the Bitcoin network—they're helping secure the electrical grid itself.
            `,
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
            content: `
# Dedollarization Accelerates: BRICS Currency Basket Analysis

The BRICS alliance's push for alternative settlement systems represents the most significant challenge to U.S. dollar dominance since the Bretton Woods system's establishment. As Brazil, Russia, India, China, and South Africa develop new financial architecture, Bitcoin emerges as a potential neutral settlement layer in an increasingly multipolar world.

## Historical Context of Dollar Dominance

### Bretton Woods Legacy
The dollar's international role stems from:
- **Post-WWII Supremacy**: America's economic dominance in 1944
- **Gold Convertibility**: Initial dollar-gold peg providing stability
- **Network Effects**: Self-reinforcing adoption across global trade

### Petrodollar System
The 1970s established modern dollar dominance through:
- **Saudi Agreement**: Oil sales denominated in dollars
- **Recycling Mechanism**: Petrodollars invested in U.S. Treasury securities
- **Military Protection**: U.S. security guarantees for oil producers

## BRICS Currency Basket Proposal

### Composition and Structure
The proposed BRICS currency basket features:
- **Multi-Currency Base**: Weighted combination of member currencies
- **Gold Backing**: Potential partial gold reserve backing
- **Trade Settlement**: Initial focus on bilateral trade between members

### Technical Implementation
Key design considerations include:
- **Exchange Rate Mechanism**: Floating basket weights based on economic fundamentals
- **Clearing System**: Alternative to SWIFT for international payments
- **Reserve Requirements**: Member nation commitments to support the system

## Geopolitical Drivers

### Sanctions Circumvention
Recent geopolitical tensions have accelerated dedollarization:
- **Russia-Ukraine Conflict**: Swift disconnections highlighting dollar system vulnerabilities
- **Iranian Sanctions**: Years of isolation creating alternative payment mechanisms
- **Chinese Concerns**: Potential Taiwan conflict driving payment system diversification

### Economic Sovereignty
BRICS nations seek to reduce dependence on:
- **U.S. Monetary Policy**: Federal Reserve decisions affecting global liquidity
- **Dollar Shortages**: BIS studies showing $13 trillion in dollar-denominated debt outside U.S.
- **Payment System Control**: Reducing reliance on Western financial infrastructure

## Current Dedollarization Progress

### Bilateral Trade Agreements
BRICS members are expanding non-dollar trade:
- **China-Russia Energy**: Natural gas and oil payments in yuan and rubles
- **India-Iran Oil**: Rupee-rial transactions for petroleum imports
- **Brazil-China Agriculture**: Soybean trades denominated in local currencies

### Central Bank Reserves
Global reserve diversification trends show:
- **Dollar Share Decline**: From 71% in 1999 to 58% in 2023
- **Gold Accumulation**: Central banks adding 1,000+ tons annually since 2010
- **Yuan Holdings**: Chinese currency reaching 2.7% of global reserves

## Technical Challenges

### Liquidity Requirements
Creating a viable dollar alternative requires:
- **Deep Markets**: Sufficient trading volume for price discovery
- **Market Making**: Institutional support for currency convertibility
- **Emergency Facilities**: Crisis lending mechanisms between member nations

### Exchange Rate Stability
Basket currency success depends on:
- **Economic Convergence**: Similar inflation and growth rates among members
- **Policy Coordination**: Synchronized monetary policies
- **Crisis Management**: Unified response to external shocks

## Bitcoin's Neutral Settlement Role

### Apolitical Characteristics
Bitcoin offers unique advantages as settlement medium:
- **No Sovereign Control**: Decentralized network immune to political pressure
- **Global Accessibility**: 24/7 settlement without intermediaries
- **Predictable Monetary Policy**: Fixed supply schedule providing stability

### BRICS Integration Potential
Bitcoin could serve BRICS objectives by:
- **Neutral Reserve Asset**: Supplementing gold in basket backing
- **Settlement Layer**: Final settlement for currency basket transactions
- **Emergency Liquidity**: Crisis asset independent of any member nation

## Economic Impact Analysis

### Dollar Demand Implications
BRICS currency adoption could affect:
- **Treasury Demand**: Reduced need for dollar reserves
- **Exchange Rate**: Potential dollar weakness from decreased demand
- **Interest Rates**: Higher borrowing costs if foreign Treasury demand falls

### Trade Flow Redirection
Successful implementation might create:
- **BRICS Trade Bloc**: Preferential trading relationships within alliance
- **Currency Zone Effects**: Regional economic integration similar to eurozone
- **Supply Chain Realignment**: Trade patterns shifting away from dollar-centric flows

## Investment Implications

### Portfolio Positioning
Investors should consider:
- **Currency Diversification**: Exposure to BRICS currencies and alternatives
- **Commodity Exposure**: Gold and energy as potential basket components
- **Geographic Allocation**: Increased weights in non-dollar economic zones

### Bitcoin Strategic Role
Cryptocurrency could benefit from:
- **Store of Value Demand**: Flight from fiat currencies during transition
- **Settlement Infrastructure**: Technical advantage over traditional systems
- **Regulatory Arbitrage**: Jurisdictions embracing neutral money alternatives

## Scenario Analysis

### Scenario 1: Gradual Adoption
Slow BRICS currency development leads to:
- **Coexistence**: Dollar and BRICS systems serving different regions
- **Reduced Dollar Dominance**: Gradual decline rather than collapse
- **Bitcoin Bridge Role**: Neutral asset facilitating system interoperability

### Scenario 2: Crisis-Driven Adoption
Geopolitical crisis accelerates dedollarization:
- **Rapid Implementation**: Emergency launch of alternative payment systems
- **Dollar Shock**: Sudden reduction in international dollar demand
- **Bitcoin Safe Haven**: Flight to neutral, decentralized alternatives

### Scenario 3: Technical Failure
BRICS currency faces implementation challenges:
- **Coordination Problems**: Member disagreements derailing progress
- **Market Rejection**: Insufficient liquidity and adoption
- **Dollar Resilience**: Reinforced dominance through crisis management

## Global Financial System Evolution

### Multipolar Future
The emerging system features:
- **Regional Currency Blocs**: Dollar, BRICS, and potentially other groupings
- **Interoperability Requirements**: Need for cross-bloc settlement mechanisms
- **Neutral Assets**: Gold, Bitcoin, and potentially other reserve assets

### Central Bank Adaptation
Monetary authorities worldwide must navigate:
- **Reserve Diversification**: Reducing concentration in any single currency
- **Payment System Redundancy**: Multiple settlement options for resilience
- **Geopolitical Neutrality**: Avoiding alignment with any single monetary bloc

## Conclusion

The BRICS currency basket represents more than an alternative payment system—it embodies a fundamental restructuring of global financial architecture. While technical and political challenges remain substantial, the initiative's mere existence demonstrates the international community's desire for alternatives to dollar-dominated systems.

For investors and policymakers, the key insight is that monetary multipolarity appears inevitable. The question is not whether alternative systems will emerge, but how they will coexist and interact with existing dollar-based infrastructure.

Bitcoin's role in this transition remains uncertain but potentially significant. As a neutral, apolitical asset, it could serve as a bridge between competing monetary systems or as an alternative store of value during the transition period.

The dedollarization trend represents both opportunity and risk. Those who position appropriately for a multipolar monetary world may benefit significantly, while those who ignore these shifts risk being left behind by one of the most significant monetary transitions in modern history.
            `,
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
            content: `
# Federal Reserve's Balance Sheet Normalization: The Bitcoin Correlation

The Federal Reserve's ongoing balance sheet normalization represents one of the most significant monetary policy experiments in modern history. As the central bank unwinds unprecedented pandemic-era expansion, Bitcoin's price behavior during this tightening cycle provides crucial insights for macro investors navigating the intersection of traditional and digital assets.

## Balance Sheet Expansion Context

### Pandemic Response Scale
The Fed's COVID-19 response was historically unprecedented:
- **Asset Purchase Volume**: Balance sheet expanded from $4.2 trillion to $8.9 trillion
- **Purchase Pace**: Peak monthly purchases of $120 billion in Treasuries and MBS
- **Time Frame**: Rapid expansion concentrated in 18-month period

### Transmission Mechanisms
Balance sheet expansion affected markets through:
- **Portfolio Effect**: Forcing investors into riskier assets
- **Liquidity Provision**: Ensuring smooth functioning of Treasury markets
- **Forward Guidance**: Signaling commitment to accommodative policy

## Quantitative Tightening Mechanics

### Balance Sheet Reduction Process
The current normalization follows structured approach:
- **Passive Runoff**: Allowing maturing securities to roll off balance sheet
- **Monthly Caps**: $95 billion maximum monthly reduction ($60B Treasuries, $35B MBS)
- **Duration**: Estimated 2.5-3 years to reach neutral balance sheet size

### Market Impact Channels
QT affects markets through:
- **Duration Risk**: Increased Treasury supply pressuring long-term rates
- **Liquidity Withdrawal**: Reduced bank reserves constraining credit creation
- **Wealth Effects**: Portfolio rebalancing away from risk assets

## Bitcoin's Historical Fed Correlation

### Pre-2020 Relationship
Bitcoin exhibited limited Fed sensitivity:
- **Correlation Metrics**: Low correlation with Fed funds rate changes
- **Market Size**: Relatively small market cap limited institutional participation
- **Narrative Driven**: Price movements primarily driven by adoption and regulation

### Post-2020 Transformation
Institutional adoption changed Bitcoin's macro sensitivity:
- **Correlation Increase**: Bitcoin's 90-day correlation with Nasdaq reaching 0.8+
- **Treasury Yields**: Inverse correlation with 10-year Treasury prices
- **Dollar Strength**: Negative correlation with DXY during risk-off periods

## Quantitative Analysis Framework

### Correlation Methodology
Our analysis employs multiple time horizons:
- **Daily Returns**: Short-term Fed policy reaction function
- **Weekly Data**: Smoothing out noise while capturing policy impact
- **Monthly Analysis**: Long-term structural relationship changes

### Regression Models
We examine Bitcoin price response to:
- **Fed Funds Rate Changes**: Direct monetary policy impact
- **Balance Sheet Growth Rate**: QE/QT quantitative impact
- **Real Interest Rates**: TIPS-based real rate calculations
- **Financial Conditions**: Goldman Sachs Financial Conditions Index

## Current Cycle Analysis

### QT Phase 1 (June 2022 - Present)
Bitcoin's behavior during current tightening shows:
- **Initial Decline**: 70% peak-to-trough decline from November 2021 highs
- **Correlation Patterns**: High correlation with tech stocks and long-duration assets
- **Recovery Phases**: Bounces coinciding with Fed pivot expectations

### Comparison to 2017-2019 QT
Key differences from previous tightening cycle:
- **Institutional Base**: Significant corporate and institutional Bitcoin holdings
- **Market Structure**: Mature derivatives markets enabling sophisticated trading
- **Macro Awareness**: Widespread recognition of Fed policy impact

## Scenario Modeling

### Base Case: Continued Normalization
Assumptions include:
- **QT Duration**: 30 months of balance sheet reduction
- **Terminal Rate**: Fed funds reaching 5.25-5.50% before pause
- **Economic Resilience**: Soft landing without major recession

Bitcoin implications:
- **Price Range**: $25,000-$40,000 trading range during active QT
- **Volatility Pattern**: Elevated volatility around Fed meetings
- **Correlation Maintenance**: Continued high correlation with risk assets

### Scenario 1: Accelerated Tightening
Triggers include:
- **Persistent Inflation**: Core PCE remaining above 3%
- **Financial Stability**: Asset bubbles requiring aggressive intervention
- **Dollar Strength**: International pressure for tighter policy

Bitcoin impact:
- **Downside Risk**: Potential retest of $15,000-$20,000 support levels
- **Correlation Increase**: Higher correlation with distressed assets
- **Institutional Selling**: Forced liquidation from levered institutional holders

### Scenario 2: Policy Pivot
Catalysts might include:
- **Economic Weakness**: Recession forcing premature policy reversal
- **Financial Stress**: Banking sector difficulties requiring intervention
- **International Pressure**: Emerging market crises demanding dollar liquidity

Bitcoin response:
- **Rally Potential**: Rapid appreciation toward $60,000+ levels
- **Correlation Breakdown**: Temporary decoupling from traditional assets
- **Institutional Accumulation**: Renewed corporate and institutional buying

## Investment Implications

### Portfolio Construction
Macro investors should consider:
- **Position Sizing**: Reduced Bitcoin allocations during active QT
- **Hedging Strategies**: Options strategies to manage downside risk
- **Correlation Monitoring**: Dynamic adjustment based on correlation regime

### Timing Considerations
Key Fed communication dates:
- **FOMC Meetings**: Primary volatility catalysts
- **Jackson Hole**: Annual policy framework discussions
- **Fed Chair Testimony**: Congressional appearances providing policy clarity

### Risk Management
Critical risk factors include:
- **Liquidity Conditions**: Bitcoin's sensitivity to dollar funding markets
- **Leverage Monitoring**: Institutional and retail leverage indicators
- **Correlation Regime Changes**: Potential shifts in Fed sensitivity

## Technical Analysis Integration

### Support and Resistance Levels
Key technical levels during QT:
- **Support Zones**: Previous cycle lows providing downside protection
- **Resistance Areas**: Failed breakout levels capping upside
- **Volume Analysis**: Institutional accumulation/distribution patterns

### On-Chain Metrics
Blockchain data informing Fed correlation analysis:
- **Exchange Flows**: Institutional buying/selling patterns
- **Long-term Holder Behavior**: HODLer response to Fed policy
- **Derivatives Markets**: Options flow indicating institutional positioning

## Long-term Implications

### Structural Changes
Current cycle may establish:
- **Permanent Correlation**: Sustained high correlation with macro conditions
- **Institutional Integration**: Bitcoin as standard institutional portfolio component
- **Regulatory Clarity**: Clearer framework for institutional participation

### Bitcoin's Maturation
Evidence of growing sophistication:
- **Derivatives Usage**: Institutional hedging and sophisticated strategies
- **Correlation Awareness**: Market participants pricing Fed policy impact
- **Liquidity Improvement**: Deeper markets reducing Fed policy sensitivity

## Conclusion

The Federal Reserve's balance sheet normalization has fundamentally altered Bitcoin's market behavior, establishing clear correlations with traditional monetary policy transmission mechanisms. This evolution reflects Bitcoin's maturation from speculative asset to institutional portfolio component.

For macro investors, understanding Bitcoin's Fed sensitivity is crucial for portfolio construction and risk management. The current QT cycle provides a real-time laboratory for observing how Bitcoin responds to quantitative tightening in an environment of institutional adoption.

Key takeaways include:
- Bitcoin's correlation with Fed policy is likely permanent given institutional adoption
- Scenario planning should account for various QT outcomes and their Bitcoin implications
- Risk management must incorporate Bitcoin's sensitivity to financial conditions and Fed communication

As the Fed continues balance sheet normalization, Bitcoin's price action will provide valuable signals about both cryptocurrency maturation and broader financial market dynamics. Investors who understand and anticipate these relationships will be better positioned to navigate the evolving macro-crypto landscape.
            `,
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
            content: `
# The Silicon Valley Bank Collapse: Systemic Risk in the Digital Age

The collapse of Silicon Valley Bank in March 2023 marked a watershed moment in modern banking, demonstrating how digital-age dynamics can accelerate traditional banking vulnerabilities. This comprehensive post-mortem analysis examines the mechanics of SVB's failure and its broader implications for financial stability in an interconnected, high-speed digital economy.

## Anatomy of the Collapse

### Timeline of Destruction
SVB's demise unfolded with unprecedented speed:
- **Wednesday, March 8**: Bank announces $1.8 billion loss on securities portfolio
- **Thursday, March 9**: Stock price crashes 60%, deposit withdrawal surge begins
- **Friday, March 10**: Bank run accelerates, regulators close institution

### Scale and Scope
The collapse represented the second-largest bank failure in U.S. history:
- **Asset Size**: $209 billion in assets at closure
- **Deposit Base**: $175 billion in deposits, 94% uninsured
- **Market Impact**: $100+ billion in regional bank market cap destroyed

## Root Causes Analysis

### Asset-Liability Mismatch
SVB's fundamental vulnerability stemmed from duration risk:
- **Long Duration Assets**: Heavy concentration in long-term Treasury and MBS securities
- **Short Duration Liabilities**: Demand deposits subject to immediate withdrawal
- **Interest Rate Risk**: Rising rates destroying asset values while increasing funding costs

### Concentration Risk
The bank's business model created dangerous concentrations:
- **Industry Focus**: Tech sector concentration reaching 50%+ of loan portfolio
- **Geographic Concentration**: California-centric deposit and lending base
- **Customer Concentration**: Large deposits from venture capital and startup ecosystem

### Liquidity Management Failures
Critical liquidity management mistakes included:
- **Stressed Scenario Planning**: Inadequate modeling of rapid deposit outflows
- **Contingency Funding**: Limited backup liquidity sources
- **Communication Strategy**: Poor crisis communication accelerating panic

## Digital-Age Acceleration Factors

### Social Media Amplification
Modern information flows accelerated the crisis:
- **Twitter/X Velocity**: Real-time panic spreading through tech community
- **Venture Capital Networks**: Coordinated withdrawal recommendations
- **Echo Chamber Effects**: Concentrated customer base amplifying concerns

### Mobile Banking Technology
Digital banking infrastructure enabled rapid withdrawals:
- **Instant Transfers**: Same-day ACH and wire transfer capabilities
- **24/7 Access**: Continuous withdrawal capability outside banking hours
- **User Experience**: Simplified interfaces reducing withdrawal friction

### Algorithmic Trading Impact
Automated trading systems amplified market stress:
- **Bank Stock Correlations**: Regional bank ETF selling creating contagion
- **Credit Default Swaps**: Derivatives markets signaling distress before equity markets
- **Volatility Feedback**: Price volatility triggering additional algorithmic selling

## Systemic Risk Implications

### Deposit Insurance Limitations
SVB highlighted FDIC insurance system vulnerabilities:
- **Coverage Gaps**: $250,000 limit inadequate for business deposits
- **Uninsured Concentration**: 94% uninsured deposits creating instability
- **Moral Hazard**: Large depositors with insufficient skin in the game

### Regional Bank Model Stress
The crisis exposed broader regional banking vulnerabilities:
- **Commercial Real Estate**: $1.5 trillion exposure across regional banks
- **Duration Risk**: Industry-wide asset-liability mismatches
- **Funding Costs**: Rising deposit costs pressuring net interest margins

### Interconnectedness Risks
SVB's failure revealed dangerous systemic connections:
- **Venture Capital Ecosystem**: Startup funding pipeline disruption
- **Technology Sector**: Payroll and operational disruptions
- **Correspondent Banking**: Relationships with other regional institutions

## Regulatory Response Analysis

### Emergency Interventions
Regulators implemented unprecedented measures:
- **Systemic Risk Exception**: Full deposit protection beyond FDIC limits
- **Bank Term Funding Program**: Emergency liquidity for banks using underwater securities as collateral
- **Coordinated Response**: Fed, FDIC, and Treasury joint action

### Policy Implications
The crisis prompted regulatory reconsideration:
- **Deposit Insurance Reform**: Discussions about coverage limit increases
- **Supervision Enhancement**: Stronger oversight of interest rate risk
- **Stress Testing Expansion**: Enhanced scenarios including digital bank runs

## Bitcoin and Decentralized Finance Response

### Cryptocurrency Market Reaction
Digital assets initially declined but demonstrated resilience:
- **Flight to Quality**: Initial selling pressure across crypto markets
- **Dollar Strength**: Safe haven demand supporting USD over crypto
- **Recovery Pattern**: Faster recovery than traditional bank stocks

### DeFi Comparative Analysis
Decentralized finance showed different risk characteristics:
- **Transparency**: Real-time visibility into protocol health and reserves
- **Composability**: Interconnected but with different failure modes
- **Algorithmic Management**: Programmatic responses to stress conditions

### Banking Alternative Narrative
SVB's collapse strengthened crypto's value proposition:
- **Custody Risk**: Highlighting risks of traditional banking relationships
- **Censorship Resistance**: Immune to traditional banking system failures
- **24/7 Operation**: Continuous availability during banking system stress

## Investment Implications

### Traditional Banking Sector
Key considerations for bank investors:
- **Duration Risk Assessment**: Evaluating asset-liability duration matching
- **Deposit Composition**: Uninsured deposit concentration analysis
- **Technology Integration**: Banks' digital transformation and associated risks

### Alternative Financial Services
Growth opportunities in non-traditional finance:
- **Fintech Platforms**: Payment and banking service alternatives
- **Stablecoin Usage**: Dollar-denominated crypto alternatives to bank deposits
- **Treasury Management**: Corporate adoption of alternative liquidity solutions

### Risk Management Evolution
New approaches to financial risk management:
- **Real-time Monitoring**: Continuous assessment of banking system health
- **Diversification Strategies**: Spreading banking relationships and deposits
- **Technology Integration**: Using digital tools for treasury management

## Lessons for Financial Institutions

### Risk Management Enhancement
Critical improvements needed:
- **Scenario Planning**: Incorporating digital-age bank run scenarios
- **Liquidity Buffers**: Maintaining larger emergency liquidity reserves
- **Communication Protocols**: Crisis communication in social media age

### Business Model Adaptation
Structural changes required:
- **Customer Diversification**: Reducing industry and geographic concentration
- **Funding Stability**: Developing more stable funding sources
- **Technology Investment**: Improving risk monitoring and management systems

## Future Banking System Architecture

### Structural Evolution
Banking system likely changes:
- **Consolidation**: Smaller institutions merging for stability
- **Specialization**: Banks focusing on specific competencies
- **Technology Integration**: Enhanced digital capabilities for risk management

### Regulatory Framework Development
Anticipated regulatory changes:
- **Enhanced Supervision**: More intensive oversight of interest rate risk
- **Stress Testing**: Including digital-age scenarios
- **Deposit Insurance**: Potential reforms to coverage and pricing

## Conclusion

The Silicon Valley Bank collapse represents more than an isolated institutional failure—it demonstrates how digital-age dynamics fundamentally alter traditional banking risk models. The combination of concentrated customer bases, social media amplification, and instant digital banking created a perfect storm that accelerated traditional duration risk into systemic crisis.

For investors, policymakers, and financial institutions, the key lessons include:

1. **Duration risk remains deadly**: Interest rate risk can destroy institutions rapidly in rising rate environments
2. **Digital amplification**: Social media and digital banking accelerate traditional banking vulnerabilities
3. **Concentration kills**: Geographic, industry, and customer concentration create dangerous fragilities
4. **Systemic interconnectedness**: Modern banking system connections can rapidly spread stress

The crisis also highlighted Bitcoin and decentralized finance's potential role as alternatives to traditional banking, while demonstrating that no financial system is immune to broader economic stress.

As the banking system adapts to digital-age realities, institutions that understand and prepare for these new risk dynamics will be better positioned to serve customers and maintain stability. Those that ignore the lessons of SVB do so at their own peril.
            `,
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

  // Authentication routes
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = loginSchema.parse(req.body);
      
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).username = user.username;
      
      res.json({ 
        user: { 
          id: user.id, 
          username: user.username 
        } 
      });
    } catch (error) {
      console.error("Login error:", error);
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session?.destroy((err: any) => {
      if (err) {
        console.error("Logout error:", err);
        return res.status(500).json({ message: "Failed to logout" });
      }
      res.json({ message: "Logged out successfully" });
    });
  });

  app.get("/api/auth/me", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const user = await storage.getUserByUsername((req.session as any).username);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json({ 
        user: { 
          id: user.id, 
          username: user.username 
        } 
      });
    } catch (error) {
      console.error("Get me error:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  // Admin deep dive articles routes
  app.get("/api/admin/deep-dive-articles", requireAuth, async (req, res) => {
    try {
      const articles = await storage.getAllDeepDiveArticlesAdmin();
      res.json(articles);
    } catch (error) {
      console.error("Error fetching admin deep dive articles:", error);
      res.status(500).json({ message: "Failed to fetch articles" });
    }
  });

  app.get("/api/admin/deep-dive-articles/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const article = await storage.getDeepDiveArticleById(id);
      if (!article) {
        return res.status(404).json({ message: "Article not found" });
      }
      res.json(article);
    } catch (error) {
      console.error("Error fetching deep dive article:", error);
      res.status(500).json({ message: "Failed to fetch article" });
    }
  });

  app.post("/api/admin/deep-dive-articles", requireAuth, async (req, res) => {
    try {
      const articleData = insertDeepDiveArticleSchema.parse(req.body);
      const article = await storage.createDeepDiveArticle(articleData);
      res.json(article);
    } catch (error) {
      console.error("Error creating deep dive article:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid article data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create article" });
    }
  });

  app.patch("/api/admin/deep-dive-articles/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // Validate the updates (partial validation)
      const article = await storage.updateDeepDiveArticle(id, updates);
      res.json(article);
    } catch (error) {
      console.error("Error updating deep dive article:", error);
      res.status(500).json({ message: "Failed to update article" });
    }
  });

  app.delete("/api/admin/deep-dive-articles/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteDeepDiveArticle(id);
      res.json({ message: "Article deleted successfully" });
    } catch (error) {
      console.error("Error deleting deep dive article:", error);
      res.status(500).json({ message: "Failed to delete article" });
    }
  });

  // Admin newsletter articles routes
  app.get("/api/admin/newsletter-articles", requireAuth, async (req, res) => {
    try {
      const articles = await storage.getAllNewsletterArticlesAdmin();
      res.json(articles);
    } catch (error) {
      console.error("Error fetching admin newsletter articles:", error);
      res.status(500).json({ message: "Failed to fetch articles" });
    }
  });

  app.get("/api/admin/newsletter-articles/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const article = await storage.getNewsletterArticleById(id);
      if (!article) {
        return res.status(404).json({ message: "Article not found" });
      }
      res.json(article);
    } catch (error) {
      console.error("Error fetching newsletter article:", error);
      res.status(500).json({ message: "Failed to fetch article" });
    }
  });

  app.post("/api/admin/newsletter-articles", requireAuth, async (req, res) => {
    try {
      const articleData = insertNewsletterArticleSchema.parse(req.body);
      const article = await storage.createNewsletterArticle(articleData);
      res.json(article);
    } catch (error) {
      console.error("Error creating newsletter article:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid article data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create article" });
    }
  });

  app.patch("/api/admin/newsletter-articles/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = insertNewsletterArticleSchema.parse(req.body);
      
      const article = await storage.updateNewsletterArticle(id, updates);
      res.json(article);
    } catch (error) {
      console.error("Error updating newsletter article:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid article data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update article" });
    }
  });

  app.delete("/api/admin/newsletter-articles/:id", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      await storage.deleteNewsletterArticle(id);
      res.json({ message: "Article deleted successfully" });
    } catch (error) {
      console.error("Error deleting newsletter article:", error);
      res.status(500).json({ message: "Failed to delete article" });
    }
  });

  // Liquidity tracking endpoints
  
  // Stablecoin supply endpoint
  app.get("/api/liquidity/stablecoins", async (req, res) => {
    try {
      // Try to fetch fresh data from API
      const freshData = await fetchStablecoinData();
      
      if (freshData.length > 0) {
        // Update database with fresh data
        for (const supply of freshData) {
          await storage.updateStablecoinSupply(supply);
        }
      }
      
      // Return latest data from database
      const data = await storage.getAllStablecoinSupply();
      res.json(data);
    } catch (error) {
      console.error("Error fetching stablecoin supply:", error);
      // Try to return cached data from database
      try {
        const data = await storage.getAllStablecoinSupply();
        res.json(data);
      } catch (dbError) {
        res.status(500).json({ message: "Failed to fetch stablecoin data" });
      }
    }
  });

  // ETF flows endpoint
  app.get("/api/liquidity/etf-flows", async (req, res) => {
    try {
      // Try to fetch fresh data from API
      const freshData = await fetchEtfFlows();
      
      if (freshData.length > 0) {
        // Update database with fresh data
        for (const flow of freshData) {
          await storage.updateEtfFlow(flow);
        }
      }
      
      // Return latest data from database
      const data = await storage.getAllEtfFlows();
      res.json(data);
    } catch (error) {
      console.error("Error fetching ETF flows:", error);
      // Try to return cached data from database
      try {
        const data = await storage.getAllEtfFlows();
        res.json(data);
      } catch (dbError) {
        res.status(500).json({ message: "Failed to fetch ETF flow data" });
      }
    }
  });

  // Funding rates endpoint
  app.get("/api/liquidity/funding-rates", async (req, res) => {
    try {
      // Try to fetch fresh data from API
      const freshData = await fetchFundingRates();
      
      if (freshData.length > 0) {
        // Update database with fresh data
        for (const rate of freshData) {
          await storage.updateFundingRate(rate);
        }
      }
      
      // Return latest data from database
      const data = await storage.getAllFundingRates();
      res.json(data);
    } catch (error) {
      console.error("Error fetching funding rates:", error);
      // Try to return cached data from database
      try {
        const data = await storage.getAllFundingRates();
        res.json(data);
      } catch (dbError) {
        res.status(500).json({ message: "Failed to fetch funding rate data" });
      }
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
