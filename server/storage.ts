import { 
  newsletters, 
  books, 
  videos, 
  macroMetrics, 
  bitcoinData, 
  correlations,
  historicalData,
  newsletterArticles,
  deepDiveArticles,
  users,
  stablecoinSupply,
  etfFlows,
  fundingRates,
  type Newsletter, 
  type InsertNewsletter,
  type Book,
  type InsertBook,
  type Video,
  type InsertVideo,
  type MacroMetric,
  type InsertMacroMetric,
  type BitcoinData,
  type InsertBitcoinData,
  type Correlation,
  type InsertCorrelation,
  type HistoricalData,
  type InsertHistoricalData,
  type NewsletterArticle,
  type InsertNewsletterArticle,
  type DeepDiveArticle,
  type InsertDeepDiveArticle,
  type User,
  type InsertUser,
  type StablecoinSupply,
  type InsertStablecoinSupply,
  type EtfFlow,
  type InsertEtfFlow,
  type FundingRate,
  type InsertFundingRate
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Newsletter methods
  subscribeNewsletter(newsletter: InsertNewsletter): Promise<Newsletter>;
  getNewsletterCount(): Promise<number>;
  
  // Book methods
  getAllBooks(): Promise<Book[]>;
  createBook(book: InsertBook): Promise<Book>;
  
  // Video methods
  getAllVideos(): Promise<Video[]>;
  createVideo(video: InsertVideo): Promise<Video>;
  
  // Macro metrics methods
  getAllMacroMetrics(): Promise<MacroMetric[]>;
  updateMacroMetric(metric: InsertMacroMetric): Promise<MacroMetric>;
  
  // Bitcoin data methods
  getLatestBitcoinData(): Promise<BitcoinData | undefined>;
  updateBitcoinData(data: InsertBitcoinData): Promise<BitcoinData>;
  
  // Correlation methods
  getAllCorrelations(): Promise<Correlation[]>;
  updateCorrelation(correlation: InsertCorrelation): Promise<Correlation>;
  
  // Historical data methods
  getHistoricalData(asset: string, period: string): Promise<HistoricalData[]>;
  insertHistoricalData(data: InsertHistoricalData): Promise<HistoricalData>;
  
  // Newsletter articles methods
  getAllNewsletterArticles(): Promise<NewsletterArticle[]>;
  getFeaturedNewsletterArticles(): Promise<NewsletterArticle[]>;
  createNewsletterArticle(article: InsertNewsletterArticle): Promise<NewsletterArticle>;
  
  // Deep dive articles methods
  getAllDeepDiveArticles(): Promise<DeepDiveArticle[]>;
  getFeaturedDeepDiveArticles(): Promise<DeepDiveArticle[]>;
  createDeepDiveArticle(article: InsertDeepDiveArticle): Promise<DeepDiveArticle>;
  
  // User methods
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Admin deep dive articles methods
  getDeepDiveArticleById(id: string): Promise<DeepDiveArticle | undefined>;
  getAllDeepDiveArticlesAdmin(): Promise<DeepDiveArticle[]>;
  updateDeepDiveArticle(id: string, article: Partial<InsertDeepDiveArticle>): Promise<DeepDiveArticle>;
  deleteDeepDiveArticle(id: string): Promise<void>;
  
  // Admin newsletter articles methods
  getNewsletterArticleById(id: string): Promise<NewsletterArticle | undefined>;
  getAllNewsletterArticlesAdmin(): Promise<NewsletterArticle[]>;
  updateNewsletterArticle(id: string, article: Partial<InsertNewsletterArticle>): Promise<NewsletterArticle>;
  deleteNewsletterArticle(id: string): Promise<void>;
  
  // Liquidity tracking methods
  getAllStablecoinSupply(): Promise<StablecoinSupply[]>;
  updateStablecoinSupply(supply: InsertStablecoinSupply): Promise<StablecoinSupply>;
  getAllEtfFlows(): Promise<EtfFlow[]>;
  updateEtfFlow(flow: InsertEtfFlow): Promise<EtfFlow>;
  getAllFundingRates(): Promise<FundingRate[]>;
  updateFundingRate(rate: InsertFundingRate): Promise<FundingRate>;
}

export class DatabaseStorage implements IStorage {
  async subscribeNewsletter(newsletter: InsertNewsletter): Promise<Newsletter> {
    const [result] = await db
      .insert(newsletters)
      .values(newsletter)
      .returning();
    return result;
  }

  async getNewsletterCount(): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(newsletters)
      .where(eq(newsletters.isActive, true));
    return result.count;
  }

  async getAllBooks(): Promise<Book[]> {
    return await db
      .select()
      .from(books)
      .orderBy(desc(books.createdAt));
  }

  async createBook(book: InsertBook): Promise<Book> {
    const [result] = await db
      .insert(books)
      .values(book)
      .returning();
    return result;
  }

  async getAllVideos(): Promise<Video[]> {
    return await db
      .select()
      .from(videos)
      .orderBy(desc(videos.createdAt));
  }

  async createVideo(video: InsertVideo): Promise<Video> {
    const [result] = await db
      .insert(videos)
      .values(video)
      .returning();
    return result;
  }

  async getAllMacroMetrics(): Promise<MacroMetric[]> {
    return await db
      .select()
      .from(macroMetrics)
      .orderBy(macroMetrics.name);
  }

  async updateMacroMetric(metric: InsertMacroMetric): Promise<MacroMetric> {
    const [result] = await db
      .insert(macroMetrics)
      .values(metric)
      .onConflictDoUpdate({
        target: macroMetrics.name,
        set: {
          value: metric.value,
          change: metric.change,
          changeType: metric.changeType,
          lastUpdated: sql`now()`,
        },
      })
      .returning();
    return result;
  }

  async getLatestBitcoinData(): Promise<BitcoinData | undefined> {
    const [result] = await db
      .select()
      .from(bitcoinData)
      .orderBy(desc(bitcoinData.timestamp))
      .limit(1);
    return result || undefined;
  }

  async updateBitcoinData(data: InsertBitcoinData): Promise<BitcoinData> {
    const [result] = await db
      .insert(bitcoinData)
      .values(data)
      .returning();
    return result;
  }

  async getAllCorrelations(): Promise<Correlation[]> {
    return await db
      .select()
      .from(correlations)
      .orderBy(correlations.asset1, correlations.asset2);
  }

  async updateCorrelation(correlation: InsertCorrelation): Promise<Correlation> {
    const [result] = await db
      .insert(correlations)
      .values(correlation)
      .onConflictDoUpdate({
        target: [correlations.asset1, correlations.asset2, correlations.period],
        set: {
          correlation: correlation.correlation,
          lastUpdated: sql`now()`,
        },
      })
      .returning();
    return result;
  }

  async getHistoricalData(asset: string, period: string): Promise<HistoricalData[]> {
    const now = new Date();
    const periodDays = period === '1M' ? 30 : period === '3M' ? 90 : 180; // 6M
    const startDate = new Date(now.getTime() - (periodDays * 24 * 60 * 60 * 1000));
    
    return await db
      .select()
      .from(historicalData)
      .where(and(
        eq(historicalData.asset, asset),
        gte(historicalData.date, startDate)
      ))
      .orderBy(historicalData.date);
  }

  async insertHistoricalData(data: InsertHistoricalData): Promise<HistoricalData> {
    const [result] = await db
      .insert(historicalData)
      .values(data)
      .onConflictDoUpdate({
        target: [historicalData.asset, historicalData.date],
        set: {
          price: data.price,
        },
      })
      .returning();
    return result;
  }

  async getAllNewsletterArticles(): Promise<NewsletterArticle[]> {
    return await db
      .select()
      .from(newsletterArticles)
      .orderBy(desc(newsletterArticles.publishedAt));
  }

  async getFeaturedNewsletterArticles(): Promise<NewsletterArticle[]> {
    return await db
      .select()
      .from(newsletterArticles)
      .where(eq(newsletterArticles.featured, true))
      .orderBy(desc(newsletterArticles.publishedAt))
      .limit(3);
  }

  async createNewsletterArticle(article: InsertNewsletterArticle): Promise<NewsletterArticle> {
    const [result] = await db
      .insert(newsletterArticles)
      .values(article)
      .returning();
    return result;
  }

  async getAllDeepDiveArticles(): Promise<DeepDiveArticle[]> {
    const now = new Date();
    return await db
      .select()
      .from(deepDiveArticles)
      .where(and(
        eq(deepDiveArticles.isPublished, true),
        lte(deepDiveArticles.publishedAt, now)
      ))
      .orderBy(desc(deepDiveArticles.publishedAt));
  }

  async getFeaturedDeepDiveArticles(): Promise<DeepDiveArticle[]> {
    const now = new Date();
    return await db
      .select()
      .from(deepDiveArticles)
      .where(and(
        eq(deepDiveArticles.featured, true),
        eq(deepDiveArticles.isPublished, true),
        lte(deepDiveArticles.publishedAt, now)
      ))
      .orderBy(desc(deepDiveArticles.publishedAt))
      .limit(6);
  }

  async createDeepDiveArticle(article: InsertDeepDiveArticle): Promise<DeepDiveArticle> {
    const [result] = await db
      .insert(deepDiveArticles)
      .values(article)
      .returning();
    return result;
  }

  // User methods
  async getUserByUsername(username: string): Promise<User | undefined> {
    const [result] = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .limit(1);
    return result || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [result] = await db
      .insert(users)
      .values(user)
      .returning();
    return result;
  }

  // Admin deep dive articles methods
  async getDeepDiveArticleById(id: string): Promise<DeepDiveArticle | undefined> {
    const [result] = await db
      .select()
      .from(deepDiveArticles)
      .where(eq(deepDiveArticles.id, id))
      .limit(1);
    return result || undefined;
  }

  async getAllDeepDiveArticlesAdmin(): Promise<DeepDiveArticle[]> {
    return await db
      .select()
      .from(deepDiveArticles)
      .orderBy(desc(deepDiveArticles.createdAt));
  }

  async updateDeepDiveArticle(id: string, article: Partial<InsertDeepDiveArticle>): Promise<DeepDiveArticle> {
    const [result] = await db
      .update(deepDiveArticles)
      .set(article)
      .where(eq(deepDiveArticles.id, id))
      .returning();
    return result;
  }

  async deleteDeepDiveArticle(id: string): Promise<void> {
    await db
      .delete(deepDiveArticles)
      .where(eq(deepDiveArticles.id, id));
  }

  // Admin newsletter articles methods
  async getNewsletterArticleById(id: string): Promise<NewsletterArticle | undefined> {
    const [result] = await db
      .select()
      .from(newsletterArticles)
      .where(eq(newsletterArticles.id, id))
      .limit(1);
    return result || undefined;
  }

  async getAllNewsletterArticlesAdmin(): Promise<NewsletterArticle[]> {
    return await db
      .select()
      .from(newsletterArticles)
      .orderBy(desc(newsletterArticles.createdAt));
  }

  async updateNewsletterArticle(id: string, article: Partial<InsertNewsletterArticle>): Promise<NewsletterArticle> {
    const [result] = await db
      .update(newsletterArticles)
      .set(article)
      .where(eq(newsletterArticles.id, id))
      .returning();
    return result;
  }

  async deleteNewsletterArticle(id: string): Promise<void> {
    await db
      .delete(newsletterArticles)
      .where(eq(newsletterArticles.id, id));
  }

  // Liquidity tracking methods
  async getAllStablecoinSupply(): Promise<StablecoinSupply[]> {
    return await db
      .select()
      .from(stablecoinSupply)
      .orderBy(desc(stablecoinSupply.lastUpdated));
  }

  async updateStablecoinSupply(supply: InsertStablecoinSupply): Promise<StablecoinSupply> {
    const [result] = await db
      .insert(stablecoinSupply)
      .values(supply)
      .onConflictDoUpdate({
        target: stablecoinSupply.symbol,
        set: {
          supply: supply.supply,
          change24h: supply.change24h,
          changePercent24h: supply.changePercent24h,
          price: supply.price,
          marketCap: supply.marketCap,
          lastUpdated: sql`NOW()`,
        },
      })
      .returning();
    return result;
  }

  async getAllEtfFlows(): Promise<EtfFlow[]> {
    return await db
      .select()
      .from(etfFlows)
      .orderBy(desc(etfFlows.lastUpdated));
  }

  async updateEtfFlow(flow: InsertEtfFlow): Promise<EtfFlow> {
    const [result] = await db
      .insert(etfFlows)
      .values(flow)
      .onConflictDoUpdate({
        target: etfFlows.ticker,
        set: {
          name: flow.name,
          aum: flow.aum,
          btcHoldings: flow.btcHoldings,
          dailyFlow: flow.dailyFlow,
          weeklyFlow: flow.weeklyFlow,
          volume: flow.volume,
          managementFee: flow.managementFee,
          lastUpdated: sql`NOW()`,
        },
      })
      .returning();
    return result;
  }

  async getAllFundingRates(): Promise<FundingRate[]> {
    return await db
      .select()
      .from(fundingRates)
      .orderBy(desc(fundingRates.lastUpdated));
  }

  async updateFundingRate(rate: InsertFundingRate): Promise<FundingRate> {
    const [result] = await db
      .insert(fundingRates)
      .values(rate)
      .onConflictDoUpdate({
        target: [fundingRates.exchange, fundingRates.symbol],
        set: {
          fundingRate: rate.fundingRate,
          fundingTime: rate.fundingTime,
          lastUpdated: sql`NOW()`,
        },
      })
      .returning();
    return result;
  }
}

export const storage = new DatabaseStorage();
