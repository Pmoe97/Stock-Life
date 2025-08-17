import Dexie, { type Table } from 'dexie';
import type { Ticker, Quote, News, SimSpeed, Debt } from '../shared/types';

export interface PlayerState {
  id?: number;
  seed: string;
  cash: number;
  positions: Record<Ticker, { quantity: number; averageCost: number }>;
  lastSimTime: number; // The minute of the simulation
  lastWallTime: number; // The real-world timestamp
  speed: SimSpeed;
  debt: Debt;
}

export class AppDB extends Dexie {
  player!: Table<PlayerState>;
  // Future: Could add tables for historical prices, transactions, etc.
  // historicals!: Table<any>;

  constructor() {
    super('StockTraderSimDB');
    this.version(1).stores({
      player: '++id, lastSimTime',
      // historicals: '++id, &[ticker+timestamp]'
    });
  }
}

export const db = new AppDB();

// Initialize default player state if it doesn't exist
db.on('ready', async () => {
  const playerCount = await db.player.count();
  if (playerCount === 0) {
    console.log("No player data found, creating new game state.");
    const initialDebt: Debt = {
        lender: 'Bank',
        principal: 25000,
        apr: 0.20,
        dueDate: 7, // Due in 7 sim days
        lastInterestAccruedDay: 0,
    };
    await db.player.add({
      seed: `seed-${Date.now()}`,
      cash: 5000,
      positions: {},
      lastSimTime: 0,
      lastWallTime: Date.now(),
      speed: '1x',
      debt: initialDebt,
    });
  }
});
