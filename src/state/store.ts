import { create } from 'zustand';
import type { Ticker, Quote, News, Order, EngineBatch, Debt } from '../shared/types';
import { db, PlayerState } from '../db/db';
import { sendToEngine } from '../engine';

type SimSpeed = 'PAUSED' | '1x' | '5x' | '20x';

interface GameState {
  isInitialized: boolean;
  cash: number;
  positions: Record<Ticker, { quantity: number; averageCost: number }>;
  quotes: Record<Ticker, Quote>;
  news: News[];
  lastSimTime: number;
  speed: SimSpeed;
  debt: Debt | null;
}

interface GameActions {
  initialize: (state: PlayerState) => void;
  setSpeed: (speed: SimSpeed) => void;
  applyBatch: (batch: EngineBatch) => void;
  placeOrder: (order: Omit<Order, 'orderId'>) => void;
  processFilledOrder: (filledOrder: Order & { fillPrice: number; fee: number }) => void;
  updateDebt: (newDebt: Debt, newMessages: News[]) => void;
}

export const useStore = create<GameState & GameActions>((set, get) => ({
  // Initial State
  isInitialized: false,
  cash: 0,
  positions: {},
  quotes: {},
  news: [],
  lastSimTime: 0,
  speed: '1x',
  debt: null,

  // Actions
  initialize: (playerState) => {
    set({
      isInitialized: true,
      cash: playerState.cash,
      positions: playerState.positions,
      lastSimTime: playerState.lastSimTime,
      speed: playerState.speed,
      debt: playerState.debt,
    });
  },

  setSpeed: (speed) => {
    set({ speed });
    db.player.update(1, { speed, lastWallTime: Date.now() });
  },

  applyBatch: (batch) => {
    set(state => {
      const newQuotes = { ...state.quotes, ...batch.quotes };
      const newNews = [...batch.news, ...state.news].slice(0, 100); // Keep last 100 news items

      // Persist state to DB
      db.player.update(1, {
        lastSimTime: batch.toTime,
        lastWallTime: Date.now()
      });

      return {
        quotes: newQuotes,
        news: newNews,
        lastSimTime: batch.toTime
      };
    });
  },

  placeOrder: (order) => {
    const orderWithId = { ...order, orderId: `order-${Date.now()}` };
    sendToEngine({ type: 'ORDER', payload: orderWithId });
  },

  processFilledOrder: (filledOrder) => {
    set(state => {
      const { ticker, side, quantity, fillPrice, fee } = filledOrder;
      const totalCost = fillPrice * quantity;
      const newPositions = { ...state.positions };
      let newCash = state.cash;

      if (side === 'BUY') {
        newCash -= (totalCost + fee);
        const existingPosition = state.positions[ticker];
        if (existingPosition) {
          const newTotalQuantity = existingPosition.quantity + quantity;
          const newTotalValue = (existingPosition.averageCost * existingPosition.quantity) + totalCost;
          newPositions[ticker] = {
            quantity: newTotalQuantity,
            averageCost: newTotalValue / newTotalQuantity,
          };
        } else {
          newPositions[ticker] = { quantity, averageCost: fillPrice };
        }
      } else { // SELL
        newCash += (totalCost - fee);
        const existingPosition = state.positions[ticker];
        if (existingPosition && existingPosition.quantity > quantity) {
          newPositions[ticker] = { ...existingPosition, quantity: existingPosition.quantity - quantity };
        } else {
          delete newPositions[ticker];
        }
      }

      // Persist changes
      db.player.update(1, { cash: newCash, positions: newPositions });

      return { cash: newCash, positions: newPositions };
    });
  },

  updateDebt: (newDebt, newMessages) => {
    set(state => {
        const updatedNews = [...newMessages, ...state.news].slice(0, 100);
        db.player.update(1, { debt: newDebt });
        return { debt: newDebt, news: updatedNews };
    });
  }
}));

// Expose store to window for time lib
(window as any).ZUSTAND_STORE = useStore;
