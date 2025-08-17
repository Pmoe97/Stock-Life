import React from 'react';
import type { AppScreen } from '../../state/uiStore';

interface TabBarProps {
  activeScreen: AppScreen;
  onTabClick: (screen: AppScreen) => void;
}

const TABS: AppScreen[] = ['Markets', 'Portfolio', 'Messages', 'Property', 'Shop', 'Settings'];

const TabBar: React.FC<TabBarProps> = ({ activeScreen, onTabClick }) => {
  return (
    <nav className="tab-bar">
      {TABS.map(tab => (
        <button
          key={tab}
          className={`tab-bar-item ${activeScreen === tab ? 'active' : ''}`}
          onClick={() => onTabClick(tab)}
        >
          {tab}
        </button>
      ))}
    </nav>
  );
};

export default TabBar;
