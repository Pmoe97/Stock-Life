import React from 'react';
import { db } from '../../db/db';

const SettingsScreen: React.FC = () => {

  const handleReset = async () => {
    if (window.confirm("Are you sure you want to reset all game data? This cannot be undone.")) {
        await db.delete();
        window.location.reload();
    }
  }

  return (
    <div>
      <h1>Settings</h1>
      <p>Game settings and options.</p>
      <br/>
      <button className="button button-sell" onClick={handleReset}>Reset Game Data</button>
      <p style={{color: 'var(--text-muted-color)', marginTop: '0.5rem'}}>
        This will delete all your progress and start a new game.
      </p>
    </div>
  );
};

export default SettingsScreen;
