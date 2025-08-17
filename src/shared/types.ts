/**
 * A unique identifier for a stock or crypto asset.
 * e.g., "AAPL" or "BTC"
 */
export type Ticker = string;

/**
 * The side of an order (buy or sell).
 */
export type OrderSide = 'BUY' | 'SELL';

/**
 * The type of an order (market or limit).
 * MVP only uses Market orders.
 */
export type OrderType = 'MARKET' | 'LIMIT';

/**
 * Represents a trading order placed by the user.
 */
export interface Order {
  ticker: Ticker;
  side: OrderSide;
  type: OrderType;
  quantity: number;
  price?: number; // For limit orders
  orderId: string; // Unique ID for tracking
}

/**
 * Represents a news item or a system message.
 */
export interface News {
  id: string;
  timestamp: number; // Simulation minute
  type: 'event' | 'lender';
  headline: string;
  body: string;
}

/**
 * Represents a single price quote for an asset.
 */
export interface Quote {
  ticker: Ticker;
  price: number;
  lastPrice?: number;
}

/**
 * A batch of quotes sent from the engine to the UI.
 * This is the primary vehicle for price updates.
 */
export type QuoteBatch = Record<Ticker, Quote>;

/**
 * A full batch of data from the engine for a single time step.
 */
export interface EngineBatch {
  quotes: QuoteBatch;
  news: News[];
  fromTime: number; // Simulation minute start
  toTime: number; // Simulation minute end
}

/**
 * Configuration data sent to the engine on initialization.
 */
export interface EngineInit {
  seed: string;
  playerData: {
    cash: number;
    positions: Record<Ticker, { quantity: number; averageCost: number }>;
    lastSimTime: number;
    debt: Debt;
  }
}

/**
 * Command to step the simulation forward in time.
 */
export interface EngineStep {
  from: number; // Simulation minute start
  to: number; // Simulation minute end
}

/**
 * Union type for all messages sent from the UI to the engine worker.
 */
export type UIToEngine =
  | { type: 'INIT'; payload: EngineInit }
  | { type: 'STEP'; payload: EngineStep }
  | { type: 'ORDER'; payload: Order };

/**
 * Union type for all messages sent from the engine worker to the UI.
 */
export type EngineToUI =
  | { type: 'INITIALIZED' }
  | { type: 'BATCH'; payload: EngineBatch }
  | { type: 'ORDER_FILLED'; payload: Order & { fillPrice: number; fee: number } };

/**
 * Represents a single asset in the simulation universe.
 */
export interface Asset {
  ticker: Ticker;
  type: 'STOCK' | 'CRYPTO';
  sector?: string;
  volatility: number;
  drift: number;
}

/**
 * Represents the player's debt.
 */
export interface Debt {
  lender: 'Bank' | 'Mob';
  principal: number;
  apr: number;
  dueDate: number; // Sim day
  lastInterestAccruedDay: number;
}
