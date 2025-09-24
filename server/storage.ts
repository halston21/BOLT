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
  type InsertUser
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
}

export const storage = new DatabaseStorage();
