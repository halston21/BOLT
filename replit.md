# BOLT - Bitcoin & Macro Intelligence Platform

## Overview

BOLT is a comprehensive web application focused on Bitcoin and macroeconomic intelligence. The platform provides real-time Bitcoin data, tracks macroeconomic indicators, curates educational content (books and videos), and offers newsletter subscription functionality. Built as a modern full-stack application with React frontend and Express backend, it serves as an economic intelligence hub for Bitcoin enthusiasts and macroeconomic researchers.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Components**: Comprehensive shadcn/ui component library with Radix UI primitives
- **Styling**: Tailwind CSS with custom dark theme configuration and CSS variables
- **State Management**: TanStack Query (React Query) for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation via @hookform/resolvers

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Database Provider**: Neon Database (serverless PostgreSQL)
- **API Design**: RESTful endpoints with structured error handling
- **Development Setup**: Hot reloading with Vite integration in development mode

### Data Storage Solutions
- **Primary Database**: PostgreSQL via Neon Database serverless platform
- **Schema Management**: Drizzle ORM with type-safe migrations
- **Connection Pooling**: Neon serverless connection pooling with WebSocket support
- **Data Models**: 
  - Users (authentication)
  - Newsletters (email subscriptions)
  - Books (educational content curation)
  - Videos (content recommendations)
  - Macro Metrics (economic indicators)
  - Bitcoin Data (price and market data)
  - Correlations (market relationship data)

### Authentication and Authorization
- **Session Management**: Express sessions with PostgreSQL session store (connect-pg-simple)
- **User Model**: Simple username/password authentication system
- **Security**: Password hashing and session-based authentication

## External Dependencies

### Third-Party APIs
- **Multi-Source Bitcoin Price**: Maximum accuracy using median of multiple exchange APIs
  - **Coinbase API**: Spot price data (no API key required)
  - **Kraken API**: Spot price data and 24h opening price fallback (no API key required)
  - **CoinGecko API**: Market cap, volume, and 24h change data (no API key required)
  - Price calculation: Median of Coinbase + Kraken for most accurate spot price
  - Parallel fetches for minimal latency (<500ms response time)
  - Database fallback if all APIs fail
- **Multi-Source Bitcoin Block Height**: Maximum accuracy with monotonic validation
  - **Blockchain.info API**: Current block height (no API key required)
  - **Blockstream.info API**: Current block height (no API key required)
  - **Mempool.space API**: Current block height (no API key required)
  - Block height calculation: Highest value from all sources (most current)
  - Monotonic validation: Never accepts decreasing heights
  - Safeguards: Rejects heights < 800,000 or > 1,000 blocks ahead of last known
  - Fallback to last known height on errors or regressions
  - Parallel fetches for minimal latency (<600ms response time)
- **Yahoo Finance API**: Live market data for 6 macro metrics (S&P 500, Nasdaq, Gold, Silver, Oil WTI, DXY Index)
  - Direct API integration via query1.finance.yahoo.com
  - No API key required (free public endpoint)
  - Fetches live prices and 24h percentage changes
  - Implements fallback to database if API fails
- **FRED API (Federal Reserve Economic Data)**: Live US debt and fiscal metrics
  - **Debt-to-GDP**: Series GFDEGDQ188S (quarterly updates)
  - **Fiscal Deficit % GDP**: Series FYFSGDA188S (annual updates)
  - Free API with required API key (FRED_API_KEY environment variable)
  - Calculates percentage changes from previous observations
  - Inverted change indicators (rising debt = negative, falling deficit = positive)

### Development and Build Tools
- **Replit Integration**: Custom Vite plugins for Replit environment (@replit/vite-plugin-runtime-error-modal, @replit/vite-plugin-cartographer)
- **Database Migrations**: Drizzle Kit for schema management and migrations
- **Type Safety**: Full TypeScript coverage across frontend, backend, and shared schemas

### UI and Styling Libraries
- **Component System**: Radix UI primitives for accessible components
- **Icons**: Lucide React icon library
- **Fonts**: Google Fonts integration (Architects Daughter, DM Sans, Fira Code, Geist Mono)
- **Animations**: CSS transitions and Tailwind animation utilities

### Utilities and Helpers
- **Date Handling**: date-fns for date manipulation
- **Class Management**: clsx and tailwind-merge via custom cn utility
- **Form Validation**: Zod schema validation with Drizzle integration
- **Query Management**: TanStack Query for caching and synchronization