import type { UIToEngine, EngineToUI, Asset, Ticker, QuoteBatch, News, Order, EngineBatch } from '../shared/types';
import { PRNG } from './rng';
import { generateUniverse, generateInitialPrices } from './universe';

// Simulation constants
const MINS_PER_DAY = 24 * 60;
const DAYS_PER_YEAR = 252; // Trading days
const MINS_PER_YEAR = MINS_PER_DAY * DAYS_PER_YEAR;
const BATCH_INTERVAL_MINS = 5;

// Market hours (in minutes from midnight UTC)
const MARKET_OPEN_MIN = 9 * 60 + 30;
const MARKET_CLOSE_MIN = 16 * 60;

type Regime = 'CALM' | 'NORMAL' | 'STRESS';

interface AssetInternalState extends Asset {
  price: number;
  lastPrice?: number;
  tempDrift: number | null;
  tempVol: number | null;
  tempEffectExpiry: number; // sim minute
}

// --- Engine State ---
let rng: PRNG;
let universe: AssetInternalState[] = [];
let lastSimTime = 0;
let simSpeed = 1;

let currentRegime: Regime = 'NORMAL';
let regimeChangeCounter = 0;

// --- Main Message Handler ---
self.onmessage = (e: MessageEvent<UIToEngine>) => {
  const { type, payload } = e.data;

  switch (type) {
    case 'INIT':
      console.log('Engine: Initializing...');
      rng = new PRNG(payload.seed);
      const assets = generateUniverse(rng);
      const initialPrices = generateInitialPrices(assets, rng);

      universe = assets.map(a => ({
        ...a,
        price: initialPrices[a.ticker],
        tempDrift: null,
        tempVol: null,
        tempEffectExpiry: 0,
      }));

      lastSimTime = payload.playerData.lastSimTime;
      postMessage({ type: 'INITIALIZED' });
      break;

    case 'STEP':
      runSimulation(payload.from, payload.to);
      break;

    case 'ORDER':
      handleOrder(payload);
      break;
  }
};

function runSimulation(fromMin: number, toMin: number) {
  const batches: EngineBatch[] = [];
  let currentTime = fromMin;

  while (currentTime < toMin) {
    const nextBatchTime = Math.min(
      Math.floor((currentTime + BATCH_INTERVAL_MINS) / BATCH_INTERVAL_MINS) * BATCH_INTERVAL_MINS,
      toMin
    );

    const deltaTimeMins = nextBatchTime - currentTime;
    if (deltaTimeMins <= 0) {
      currentTime = nextBatchTime;
      continue;
    }

    const news: News[] = [];
    const quotes: QuoteBatch = {};

    // Update regime periodically
    updateRegime(deltaTimeMins);

    // Update prices for all assets
    universe.forEach(asset => {
      // Check for temporary effect expiry
      if (asset.tempEffectExpiry > 0 && currentTime >= asset.tempEffectExpiry) {
        asset.tempDrift = null;
        asset.tempVol = null;
        asset.tempEffectExpiry = 0;
      }

      const isMarketOpen = isStockMarketOpen(currentTime);
      if (asset.type === 'CRYPTO' || isMarketOpen) {
        const newPrice = stepPrice(asset, deltaTimeMins);
        asset.lastPrice = asset.price;
        asset.price = newPrice;
        quotes[asset.ticker] = { ticker: asset.ticker, price: asset.price, lastPrice: asset.lastPrice };
      }
    });

    // Generate random events
    if (rng.nextFloat() < 0.05) { // Chance per batch
        news.push(generateEvent(currentTime));
    }

    // AI Traders
    if (rng.nextFloat() < 0.2) {
        runAITrader(currentTime);
    }

    const batch: EngineBatch = {
      quotes,
      news,
      fromTime: currentTime,
      toTime: nextBatchTime,
    };

    postMessage({ type: 'BATCH', payload: batch });

    currentTime = nextBatchTime;
  }
  lastSimTime = toMin;
}

function stepPrice(asset: AssetInternalState, deltaTimeMins: number): number {
  const dt = deltaTimeMins / MINS_PER_YEAR; // Time step in years

  let drift = asset.tempDrift ?? asset.drift;
  let volatility = asset.tempVol ?? asset.volatility;

  // Apply regime effects
  if (currentRegime === 'STRESS') {
    volatility *= 2;
    drift -= 0.1;
  } else if (currentRegime === 'CALM') {
    volatility *= 0.7;
  }

  // Geometric Brownian Motion step
  const diffusion = volatility * rng.nextGaussian() * Math.sqrt(dt);
  const driftComponent = (drift - (volatility * volatility) / 2) * dt;
  const newPrice = asset.price * Math.exp(driftComponent + diffusion);

  return Math.max(newPrice, 0.000001); // Price can't be negative
}

function isStockMarketOpen(simTime: number): boolean {
  const dayOfWeek = Math.floor(simTime / MINS_PER_DAY) % 7;
  const timeOfDay = simTime % MINS_PER_DAY;

  // Monday = 1, ..., Sunday = 0
  const simDayOfWeek = (new Date(0).getUTCDay() + dayOfWeek) % 7;

  if (simDayOfWeek >= 1 && simDayOfWeek <= 5) { // Weekdays
    return timeOfDay >= MARKET_OPEN_MIN && timeOfDay < MARKET_CLOSE_MIN;
  }
  return false;
}

function updateRegime(deltaTimeMins: number) {
  regimeChangeCounter += deltaTimeMins;
  if (regimeChangeCounter < 60 * 24) return; // Check once per day

  regimeChangeCounter = 0;
  const r = rng.nextFloat();

  if (currentRegime === 'NORMAL') {
    if (r < 0.1) currentRegime = 'STRESS';
    else if (r < 0.2) currentRegime = 'CALM';
  } else if (currentRegime === 'STRESS') {
    if (r < 0.7) currentRegime = 'NORMAL'; // High chance to revert
  } else if (currentRegime === 'CALM') {
    if (r < 0.6) currentRegime = 'NORMAL';
  }
}

function generateEvent(simTime: number): News {
    const r = rng.nextFloat();
    const asset = universe[rng.nextInt(0, universe.length)];
    const durationMins = 60 + rng.nextInt(0, 60*4); // 1-5 hours
    asset.tempEffectExpiry = simTime + durationMins;

    let headline = '';

    if (r < 0.5) { // Positive event
        asset.tempDrift = (asset.drift > 0 ? asset.drift : 0.1) * (2 + rng.nextFloat() * 2);
        headline = `${asset.ticker} surges on positive news.`;
    } else { // Negative event
        asset.tempDrift = (asset.drift > 0 ? asset.drift : 0.1) * -(2 + rng.nextFloat() * 2);
        headline = `${asset.ticker} plummets after scandal.`;
    }

    return {
        id: `news-${simTime}-${rng.nextInt(0, 9999)}`,
        timestamp: simTime,
        type: 'event',
        headline,
        body: `Market analysts are watching ${asset.ticker} closely as its price becomes highly volatile.`
    }
}

function runAITrader(simTime: number) {
    // Simple momentum trader
    const asset = universe[rng.nextInt(0, universe.length)];
    if (!asset.lastPrice) return;

    const momentum = (asset.price - asset.lastPrice) / asset.lastPrice;
    const durationMins = 10 + rng.nextInt(0, 20); // 10-30 mins

    if (Math.abs(momentum) > 0.001) { // If there's some movement
        asset.tempDrift = (asset.drift + momentum * 5) * (1 + rng.nextFloat());
        asset.tempEffectExpiry = simTime + durationMins;
    }
}

function handleOrder(order: Order) {
  const asset = universe.find(a => a.ticker === order.ticker);
  if (!asset) return; // Asset not found

  // Slippage and fees
  const slippagePercent = (rng.nextFloat() - 0.5) * 0.002; // +/- 10 bps
  const feePercent = 0.001; // 0.1%

  const fillPrice = asset.price * (1 + slippagePercent);
  const fee = fillPrice * order.quantity * feePercent;

  const filledOrder: EngineToUI = {
    type: 'ORDER_FILLED',
    payload: {
      ...order,
      fillPrice,
      fee,
    },
  };
  postMessage(filledOrder);
}
