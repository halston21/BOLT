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
  type InsertDeepDiveArticle
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql, and, gte } from "drizzle-orm";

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
    return await db
      .select()
      .from(deepDiveArticles)
      .orderBy(desc(deepDiveArticles.publishedAt));
  }

  async getFeaturedDeepDiveArticles(): Promise<DeepDiveArticle[]> {
    return await db
      .select()
      .from(deepDiveArticles)
      .where(eq(deepDiveArticles.featured, true))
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
}

export const storage = new DatabaseStorage();
