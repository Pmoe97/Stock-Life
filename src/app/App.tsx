import React, { useState, useEffect, useMemo } from 'react';
import { useStore } from '../state/store';
import { AppScreen, useUIStore } from '../state/uiStore';
import { initEngine, sendToEngine, setOnBatch, setOnInitialized, setOnOrderFilled } from '../engine';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import TabBar from './ui/TabBar';
import MarketsScreen from './routes/Markets';
import PortfolioScreen from './routes/Portfolio';
import MessagesScreen from './routes/Messages';
import PropertyScreen from './routes/Property';
import ShopScreen from './routes/Shop';
import SettingsScreen from './routes/Settings';
import { formatCurrency } from '../lib/format';
import { Ticker } from '../shared/types';
import { advanceTime, SIM_SPEEDS } from '../lib/time';

const App: React.FC = () => {
  const { activeScreen, setActiveScreen } = useUIStore();
  const {
    cash,
    positions,
    quotes,
    lastSimTime,
    speed,
    debt,
    isInitialized,
    setSpeed,
    applyBatch,
    processFilledOrder,
    initialize,
    updateDebt,
  } = useStore();

  const [isLoading, setIsLoading] = useState(true);

  // Load persistent player data from Dexie
  const playerState = useLiveQuery(() => db.player.get(1), []);

  useEffect(() => {
    // This effect runs once on startup to initialize the engine and state
    if (!playerState || isInitialized) return;

    console.log("Found player state, initializing app...", playerState);

    // Initialize engine and state store from DB
    initialize(playerState);
    initEngine();

    setOnInitialized(() => {
      console.log('Engine reported initialized.');
      // Calculate wall-clock time delta for catch-up
      const now = Date.now();
      const lastWallTime = playerState.lastWallTime || now;
      const elapsedSeconds = (now - lastWallTime) / 1000;

      const minutesToCatchup = Math.min(
        Math.floor(elapsedSeconds * SIM_SPEEDS[playerState.speed]),
        120 * 24 * 60 // Cap at 120 sim days
      );

      console.log(`Catching up ${minutesToCatchup} minutes...`);

      if (minutesToCatchup > 0) {
        const from = playerState.lastSimTime;
        const to = playerState.lastSimTime + minutesToCatchup;
        advanceTime(from, to, updateDebt); // Apply debt interest during catchup
        sendToEngine({ type: 'STEP', payload: { from, to } });
      }
      setIsLoading(false);
    });

    sendToEngine({
      type: 'INIT',
      payload: {
        seed: playerState.seed,
        playerData: {
          cash: playerState.cash,
          positions: playerState.positions,
          lastSimTime: playerState.lastSimTime,
          debt: playerState.debt,
        }
      }
    });

    // Set up handlers for messages from the engine
    setOnBatch(applyBatch);
    setOnOrderFilled(processFilledOrder);

  }, [playerState, isInitialized, initialize, applyBatch, processFilledOrder, updateDebt]);

  // This effect sets up the regular "tick" when the app is open
  useEffect(() => {
    if (isLoading || speed === 'PAUSED') return;

    const interval = setInterval(() => {
      const from = useStore.getState().lastSimTime;
      const to = from + SIM_SPEEDS[speed];
      advanceTime(from, to, useStore.getState().updateDebt);
      sendToEngine({ type: 'STEP', payload: { from, to } });
    }, 1000); // Step every second

    return () => clearInterval(interval);
  }, [isLoading, speed]);

  const totalPortfolioValue = useMemo(() => {
    return Object.entries(positions).reduce((total, [ticker, pos]) => {
      const quote = quotes[ticker as Ticker];
      return total + (quote ? quote.price * pos.quantity : 0);
    }, 0);
  }, [positions, quotes]);

  const netWorth = cash + totalPortfolioValue - (debt?.principal || 0);

  const renderScreen = () => {
    switch (activeScreen) {
      case 'Markets': return <MarketsScreen />;
      case 'Portfolio': return <PortfolioScreen />;
      case 'Messages': return <MessagesScreen />;
      case 'Property': return <PropertyScreen />;
      case 'Shop': return <ShopScreen />;
      case 'Settings': return <SettingsScreen />;
      default: return <MarketsScreen />; // Default to Markets
    }
  };

  if (isLoading) {
    return <div style={{textAlign: 'center', paddingTop: '50%'}}>Loading Simulation...</div>
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="net-worth">
          Net Worth: {formatCurrency(netWorth)}
        </div>
        <div className="speed-controls">
          <button onClick={() => setSpeed('PAUSED')} className={speed === 'PAUSED' ? 'active' : ''}>❚❚</button>
          <button onClick={() => setSpeed('1x')} className={speed === '1x' ? 'active' : ''}>1x</button>
          <button onClick={() => setSpeed('5x')} className={speed === '5x' ? 'active' : ''}>5x</button>
          <button onClick={() => setSpeed('20x')} className={speed === '20x' ? 'active' : ''}>20x</button>
        </div>
      </header>
      <main className="main-content">
        {renderScreen()}
      </main>
      <TabBar activeScreen={activeScreen} onTabClick={setActiveScreen} />
    </div>
  );
};

export default App;
