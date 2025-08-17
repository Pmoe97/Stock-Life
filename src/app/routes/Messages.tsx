import React from 'react';
import { useStore } from '../../state/store';
import { formatSimTime } from '../lib/time';

const MessagesScreen: React.FC = () => {
  const { news } = useStore();

  return (
    <div>
      <h1>Messages</h1>
      <div className="message-list">
        {news.length === 0 && <p>No messages yet.</p>}
        {news.map(item => (
          <div key={item.id} className={`message-item ${item.type}`}>
            <div className="message-header">
              <span>{item.type === 'event' ? 'Market News' : 'Lender Alert'}</span>
              <span>{formatSimTime(item.timestamp)}</span>
            </div>
            <div className="message-body">
              <strong>{item.headline}</strong>
              <p>{item.body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MessagesScreen;
