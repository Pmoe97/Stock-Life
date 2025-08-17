import React, { useMemo } from 'react';
import { useStore } from '../../state/store';
import { formatCurrency, formatNumber } from '../lib/format';
import { Ticker } from '../../shared/types';

const PortfolioScreen: React.FC = () => {
  const { cash, positions, quotes, debt } = useStore();

  const portfolioValue = useMemo(() => {
    return Object.entries(positions).reduce((total, [ticker, pos]) => {
      const quote = quotes[ticker as Ticker];
      return total + (quote ? quote.price * pos.quantity : 0);
    }, 0);
  }, [positions, quotes]);

  const totalPL = useMemo(() => {
    return Object.entries(positions).reduce((total, [ticker, pos]) => {
      const quote = quotes[ticker as Ticker];
      if (!quote) return total;
      return total + ((quote.price - pos.averageCost) * pos.quantity);
    }, 0);
  }, [positions, quotes]);

  return (
    <div>
      <h1>Portfolio</h1>
      <div className="portfolio-summary">
        <div>
          <div className="label">Cash</div>
          <div className="value">{formatCurrency(cash)}</div>
        </div>
        <div>
          <div className="label">Stocks/Crypto</div>
          <div className="value">{formatCurrency(portfolioValue)}</div>
        </div>
        <div>
          <div className="label">Total P/L</div>
          <div className={`value ${totalPL >= 0 ? 'price-up' : 'price-down'}`}>{formatCurrency(totalPL)}</div>
        </div>
      </div>

      {debt && (
        <>
        <h2>Debt</h2>
        <div className="portfolio-summary">
            <div>
                <div className="label">Lender</div>
                <div className="value">{debt.lender}</div>
            </div>
            <div>
                <div className="label">Principal</div>
                <div className="value">{formatCurrency(debt.principal)}</div>
            </div>
            <div>
                <div className="label">APR</div>
                <div className="value">{(debt.apr * 100).toFixed(0)}%</div>
            </div>
        </div>
        </>
      )}

      <h2>Positions</h2>
      <table className="positions-table">
        <thead>
          <tr>
            <th className="ticker-col">Ticker</th>
            <th>Qty</th>
            <th>Avg Cost</th>
            <th>Last Price</th>
            <th>Value</th>
            <th>P/L</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(positions).map(([ticker, pos]) => {
            const quote = quotes[ticker as Ticker];
            const currentValue = quote ? quote.price * pos.quantity : 0;
            const pl = quote ? (quote.price - pos.averageCost) * pos.quantity : 0;
            return (
              <tr key={ticker}>
                <td className="ticker-col">{ticker}</td>
                <td>{formatNumber(pos.quantity)}</td>
                <td>{formatCurrency(pos.averageCost)}</td>
                <td>{quote ? formatCurrency(quote.price) : '...'}</td>
                <td>{formatCurrency(currentValue)}</td>
                <td className={pl >= 0 ? 'price-up' : 'price-down'}>{formatCurrency(pl)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default PortfolioScreen;
