import React, { useMemo } from 'react';
import { useStore } from '../../state/store';
import { formatCurrency } from '../lib/format';
import { Ticker } from '../../shared/types';

const MarketsScreen: React.FC = () => {
  const { quotes, placeOrder } = useStore();

  const handleTrade = (ticker: Ticker, side: 'BUY' | 'SELL') => {
    placeOrder({
      ticker,
      side,
      type: 'MARKET',
      quantity: 1, // Simple 1-share trades for MVP
    });
  };

  const sortedQuotes = useMemo(() => {
    return Object.values(quotes).sort((a, b) => a.ticker.localeCompare(b.ticker));
  }, [quotes]);

  const stocks = sortedQuotes.filter(q => !['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'SHIB', 'DOT', 'LINK', 'TRX', 'BCH'].includes(q.ticker));
  const crypto = sortedQuotes.filter(q => ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'SHIB', 'DOT', 'LINK', 'TRX', 'BCH'].includes(q.ticker));

  return (
    <div>
      <h1>Markets</h1>

      <h2>Crypto (24/7)</h2>
      {crypto.map(quote => (
        <div key={quote.ticker} className="market-list-item">
          <div>
            <div className="ticker">{quote.ticker}</div>
          </div>
          <div className={`price ${quote.price >= (quote.lastPrice ?? quote.price) ? 'price-up' : 'price-down'}`}>
            {formatCurrency(quote.price)}
          </div>
          <div className="actions">
            <button className="button button-buy" onClick={() => handleTrade(quote.ticker, 'BUY')}>Buy</button>
            <button className="button button-sell" onClick={() => handleTrade(quote.ticker, 'SELL')}>Sell</button>
          </div>
        </div>
      ))}

      <h2>Stocks (09:30-16:00 M-F)</h2>
      {stocks.slice(0, 20).map(quote => ( // Show a subset for performance
        <div key={quote.ticker} className="market-list-item">
          <div>
            <div className="ticker">{quote.ticker}</div>
          </div>
          <div className={`price ${quote.price >= (quote.lastPrice ?? quote.price) ? 'price-up' : 'price-down'}`}>
            {formatCurrency(quote.price)}
          </div>
          <div className="actions">
            <button className="button button-buy" onClick={() => handleTrade(quote.ticker, 'BUY')}>Buy</button>
            <button className="button button-sell" onClick={() => handleTrade(quote.ticker, 'SELL')}>Sell</button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default MarketsScreen;
