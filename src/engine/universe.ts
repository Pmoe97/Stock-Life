import type { Asset } from '../shared/types';
import { PRNG } from './rng';

const SECTORS = ['TECH', 'FINANCE', 'HEALTH', 'ENERGY', 'CONSUMER', 'INDUSTRIAL', 'UTILITIES'];
const STOCK_TICKERS = [
  'A', 'AA', 'AAPL', 'ABC', 'ADM', 'ADP', 'ADSK', 'AEE', 'AEP', 'AES', 'AFL', 'AIG', 'AIZ', 'AJG', 'AKAM', 'ALB', 'ALK', 'ALL', 'AMAT', 'AMD', 'AME', 'AMGN', 'AMP', 'AMT', 'AMZN', 'ANET', 'ANSS', 'AON', 'AOS', 'APA', 'APD', 'APH', 'APTV', 'ARE', 'ATO', 'AVY', 'AWK', 'AXP', 'AZO',
  'BA', 'BAC', 'BALL', 'BAX', 'BBWI', 'BBY', 'BDX', 'BEN', 'BIIB', 'BK', 'BKNG', 'BKR', 'BLK', 'BMY', 'BR', 'BRO', 'BSX', 'BWA',
  'C', 'CAG', 'CAH', 'CAT', 'CB', 'CBOE', 'CBRE', 'CCI', 'CCL', 'CDNS', 'CDW', 'CE', 'CF', 'CHD', 'CHRW', 'CI', 'CINF', 'CL', 'CLX', 'CMA', 'CMCSA', 'CME', 'CMG', 'CMI', 'CMS', 'CNC', 'CNP', 'COF', 'COO', 'COP', 'COST', 'CPB', 'CPRT', 'CPT', 'CRL', 'CRM', 'CSCO', 'CSGP', 'CSX', 'CTAS', 'CTLT', 'CTRA', 'CTSH', 'CVS',
  'D', 'DAL', 'DD', 'DE', 'DFS', 'DG', 'DGX', 'DHI', 'DHR', 'DIS', 'DLR', 'DLTR', 'DOV', 'DOW', 'DPZ', 'DRI', 'DTE', 'DUK', 'DVA', 'DVN', 'DXCM',
];
const CRYPTO_TICKERS = ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'SHIB', 'DOT', 'LINK', 'TRX', 'BCH'];

export function generateUniverse(rng: PRNG): Asset[] {
  const assets: Asset[] = [];

  // Generate Stocks
  STOCK_TICKERS.forEach(ticker => {
    const sector = SECTORS[rng.nextInt(0, SECTORS.length)];
    assets.push({
      ticker,
      type: 'STOCK',
      sector,
      // Base volatility and drift for stocks
      volatility: 0.15 + rng.nextFloat() * 0.2, // Annualized volatility (15-35%)
      drift: 0.05 + rng.nextFloat() * 0.1, // Annualized drift (5-15%)
    });
  });

  // Generate Crypto
  CRYPTO_TICKERS.forEach(ticker => {
    assets.push({
      ticker,
      type: 'CRYPTO',
      // Higher base volatility and drift for crypto
      volatility: 0.7 + rng.nextFloat() * 0.6, // 70-130%
      drift: 0.1 + rng.nextFloat() * 0.2, // 10-30%
    });
  });

  return assets;
}

export function generateInitialPrices(assets: Asset[], rng: PRNG): Record<string, number> {
  const prices: Record<string, number> = {};
  assets.forEach(asset => {
    if (asset.type === 'STOCK') {
      prices[asset.ticker] = 20 + rng.nextFloat() * 280; // $20 - $300
    } else {
      // Give crypto a wider range of starting prices
      const r = rng.nextFloat();
      if (r < 0.2) { // Top tier (BTC, ETH)
        prices[asset.ticker] = 1000 + rng.nextFloat() * 60000;
      } else if (r < 0.6) { // Mid tier
        prices[asset.ticker] = 10 + rng.nextFloat() * 490;
      } else { // Low tier
        prices[asset.ticker] = 0.0001 + rng.nextFloat() * 1;
      }
    }
  });
  return prices;
}
