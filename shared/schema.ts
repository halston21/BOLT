import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, real, boolean, jsonb, unique } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const newsletters = pgTable("newsletters", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  subscribedAt: timestamp("subscribed_at").defaultNow().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
});

export const books = pgTable("books", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  author: text("author").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  imageUrl: text("image_url"),
  amazonUrl: text("amazon_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const videos = pgTable("videos", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  creator: text("creator").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  videoUrl: text("video_url"),
  views: integer("views").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const macroMetrics = pgTable("macro_metrics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  value: text("value").notNull(),
  change: text("change"),
  changeType: text("change_type"), // 'positive', 'negative', 'neutral'
  unit: text("unit"),
  frequency: text("frequency"), // 'live', 'daily', 'weekly', 'monthly'
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
  // Bitcoin Lens Framework
  lens: text("lens"), // 'Liquidity', 'Inflation', 'Risk'
  btcExplanation: text("btc_explanation"), // Why this matters to Bitcoin
  btcWhenUp: text("btc_when_up"), // What typically happens to BTC when this goes up
  btcWhenDown: text("btc_when_down"), // What typically happens to BTC when this goes down
  sources: text("sources").array(), // Educational sources/links
});

export const bitcoinData = pgTable("bitcoin_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  price: real("price").notNull(),
  change24h: real("change_24h").notNull(),
  changePercent24h: real("change_percent_24h").notNull(),
  marketCap: real("market_cap"),
  volume24h: real("volume_24h"),
  blockHeight: integer("block_height"),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const correlations = pgTable("correlations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  asset1: text("asset_1").notNull(),
  asset2: text("asset_2").notNull(),
  correlation: real("correlation").notNull(),
  period: text("period").notNull(), // '30d', '90d', '1y'
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
}, (table) => ({
  uniqueCorrelation: unique().on(table.asset1, table.asset2, table.period),
}));

export const historicalData = pgTable("historical_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  asset: text("asset").notNull(), // 'BTC', 'SPX', 'GOLD'
  price: real("price").notNull(),
  date: timestamp("date").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  uniqueAssetDate: unique().on(table.asset, table.date),
}));

export const newsletterArticles = pgTable("newsletter_articles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  readTime: text("read_time").notNull(), // e.g., "5 min read"
  category: text("category").notNull(), // e.g., "Market Analysis", "Federal Reserve", "Bitcoin"
  featured: boolean("featured").default(false).notNull(),
  publishedAt: timestamp("published_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const deepDiveArticles = pgTable("deep_dive_articles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: text("title").notNull(),
  description: text("description").notNull(),
  content: text("content"), // Full article content (optional if external URL provided)
  category: text("category").notNull(), // e.g., "Geopolitics", "Macro Economics", "Legislation"
  tags: text("tags").array(), // e.g., ["GENIUS Act", "Federal Reserve", "Bitcoin"]
  readTime: text("read_time").notNull(), // e.g., "15 min read"
  externalUrl: text("external_url"), // Link to external article if not hosting content
  featured: boolean("featured").default(false).notNull(),
  isPublished: boolean("is_published").default(true).notNull(),
  publishedAt: timestamp("published_at").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stablecoinSupply = pgTable("stablecoin_supply", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull(), // 'USDT', 'USDC', 'BUSD'
  supply: real("supply").notNull(), // Total circulating supply
  change24h: real("change_24h"), // 24h change in supply
  changePercent24h: real("change_percent_24h"), // % change
  price: real("price"), // Current price
  marketCap: real("market_cap"), // Market cap
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
}, (table) => ({
  uniqueSymbol: unique().on(table.symbol),
}));

export const etfFlows = pgTable("etf_flows", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ticker: text("ticker").notNull(), // 'IBIT', 'FBTC', 'GBTC', etc.
  name: text("name").notNull(), // Full name
  aum: real("aum").notNull(), // Assets under management (USD)
  btcHoldings: real("btc_holdings").notNull(), // BTC held
  dailyFlow: real("daily_flow"), // Daily inflow/outflow (USD)
  weeklyFlow: real("weekly_flow"), // Weekly flow
  volume: real("volume"), // Trading volume
  managementFee: real("management_fee"), // Fee percentage
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
}, (table) => ({
  uniqueTicker: unique().on(table.ticker),
}));

export const fundingRates = pgTable("funding_rates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  exchange: text("exchange").notNull(), // 'Binance', 'Bybit', 'OKX'
  symbol: text("symbol").notNull(), // 'BTCUSDT'
  fundingRate: real("funding_rate").notNull(), // Current funding rate
  fundingTime: timestamp("funding_time").notNull(), // Next funding time
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
}, (table) => ({
  uniqueExchangeSymbol: unique().on(table.exchange, table.symbol),
}));

// Insert schemas
export const insertNewsletterSchema = createInsertSchema(newsletters).omit({
  id: true,
  subscribedAt: true,
  isActive: true,
});

export const insertBookSchema = createInsertSchema(books).omit({
  id: true,
  createdAt: true,
});

export const insertVideoSchema = createInsertSchema(videos).omit({
  id: true,
  views: true,
  createdAt: true,
});

export const insertMacroMetricSchema = createInsertSchema(macroMetrics).omit({
  id: true,
  lastUpdated: true,
});

export const insertBitcoinDataSchema = createInsertSchema(bitcoinData).omit({
  id: true,
  timestamp: true,
});

export const insertCorrelationSchema = createInsertSchema(correlations).omit({
  id: true,
  lastUpdated: true,
});

export const insertHistoricalDataSchema = createInsertSchema(historicalData).omit({
  id: true,
  createdAt: true,
});

export const insertNewsletterArticleSchema = createInsertSchema(newsletterArticles).omit({
  id: true,
  createdAt: true,
}).extend({
  publishedAt: z.union([
    z.date(),
    z.string().transform((str) => new Date(str)),
  ]),
});

export const insertDeepDiveArticleSchema = createInsertSchema(deepDiveArticles).omit({
  id: true,
  createdAt: true,
}).extend({
  publishedAt: z.union([
    z.date(),
    z.string().transform((str) => new Date(str)),
  ]),
});

export const insertStablecoinSupplySchema = createInsertSchema(stablecoinSupply).omit({
  id: true,
  lastUpdated: true,
});

export const insertEtfFlowSchema = createInsertSchema(etfFlows).omit({
  id: true,
  lastUpdated: true,
});

export const insertFundingRateSchema = createInsertSchema(fundingRates).omit({
  id: true,
  lastUpdated: true,
});

// Auth schemas
export const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Newsletter = typeof newsletters.$inferSelect;
export type InsertNewsletter = z.infer<typeof insertNewsletterSchema>;
export type Book = typeof books.$inferSelect;
export type InsertBook = z.infer<typeof insertBookSchema>;
export type Video = typeof videos.$inferSelect;
export type InsertVideo = z.infer<typeof insertVideoSchema>;
export type MacroMetric = typeof macroMetrics.$inferSelect;
export type InsertMacroMetric = z.infer<typeof insertMacroMetricSchema>;
export type BitcoinData = typeof bitcoinData.$inferSelect;
export type InsertBitcoinData = z.infer<typeof insertBitcoinDataSchema>;
export type Correlation = typeof correlations.$inferSelect;
export type InsertCorrelation = z.infer<typeof insertCorrelationSchema>;
export type HistoricalData = typeof historicalData.$inferSelect;
export type InsertHistoricalData = z.infer<typeof insertHistoricalDataSchema>;
export type NewsletterArticle = typeof newsletterArticles.$inferSelect;
export type InsertNewsletterArticle = z.infer<typeof insertNewsletterArticleSchema>;
export type DeepDiveArticle = typeof deepDiveArticles.$inferSelect;
export type InsertDeepDiveArticle = z.infer<typeof insertDeepDiveArticleSchema>;
export type StablecoinSupply = typeof stablecoinSupply.$inferSelect;
export type InsertStablecoinSupply = z.infer<typeof insertStablecoinSupplySchema>;
export type EtfFlow = typeof etfFlows.$inferSelect;
export type InsertEtfFlow = z.infer<typeof insertEtfFlowSchema>;
export type FundingRate = typeof fundingRates.$inferSelect;
export type InsertFundingRate = z.infer<typeof insertFundingRateSchema>;

// Bitcoin Lens Framework Types
export type BitcoinLens = "Liquidity" | "Inflation" | "Risk";
