import { useState, useEffect } from 'react';
import { usePeer } from './hooks/usePeer';
import './App.css';

interface Position {
  x: number;
  y: number;
}

function App() {
  const { peerId, error, status, remotePeerId, connectToPeer, sendData, receivedData } = usePeer();
  const [remoteIdInput, setRemoteIdInput] = useState('');
  
  const [myPos, setMyPos] = useState<Position>({ x: 100, y: 100 });
  const [remotePos, setRemotePos] = useState<Position>({ x: 300, y: 300 });

  useEffect(() => {
    if (receivedData && typeof receivedData === 'object' && 'x' in receivedData && 'y' in receivedData) {
      setRemotePos(receivedData);
    }
  }, [receivedData]);

  // Handle keyboard events globally
  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (status !== 'connected') return;

      setMyPos((prev) => {
        const step = 20;
        const nextPos = { ...prev };
        switch(e.key.toLowerCase()) {
          case 'w':
          case 'arrowup':
            nextPos.y -= step;
            break;
          case 's':
          case 'arrowdown':
            nextPos.y += step;
            break;
          case 'a':
          case 'arrowleft':
            nextPos.x -= step;
            break;
          case 'd':
          case 'arrowright':
            nextPos.x += step;
            break;
          default:
            return prev;
        }
        
        // boundary check (container is say 600x400)
        nextPos.x = Math.max(0, Math.min(nextPos.x, 560)); // 600 - 40
        nextPos.y = Math.max(0, Math.min(nextPos.y, 360)); // 400 - 40
        
        sendData(nextPos);
        return nextPos;
      });
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status, sendData]);

  const handleConnect = () => {
    if (remoteIdInput.trim()) {
      connectToPeer(remoteIdInput.trim());
    }
  };

  const copyToClipboard = () => {
    if (peerId) {
      navigator.clipboard.writeText(peerId);
      alert('Peer ID copied!');
    }
  };

  return (
    <div className="app-container">
      <div className="glass-panel connection-panel">
        <h1 className="title">PeerJS Sync Game</h1>
        <div className="status-indicator">
          Status: <span className={`status ${status}`}>{status}</span>
        </div>
        
        {error && <div className="error-message">{error}</div>}

        <div className="peer-info">
          <label>Your ID:</label>
          <div className="id-display" onClick={copyToClipboard} title="Click to copy">
            {peerId || 'Generating...'}
          </div>
        </div>

        {status === 'disconnected' && (
          <div className="connect-form">
            <input 
              type="text" 
              placeholder="Enter Remote Peer ID" 
              value={remoteIdInput}
              onChange={(e) => setRemoteIdInput(e.target.value)}
              className="peer-input"
            />
            <button onClick={handleConnect} className="btn connect-btn" disabled={!peerId || !remoteIdInput}>
              Connect
            </button>
          </div>
        )}
        
        {status === 'connected' && (
          <div className="remote-info">
            Connected to: <strong>{remotePeerId}</strong>
          </div>
        )}
      </div>

      <div className="game-container glass-panel">
        {status === 'connected' ? (
          <div className="game-board">
            <div className="instructions">Use W A S D or Arrow Keys to move</div>
            <div className="avatar me" style={{ left: myPos.x, top: myPos.y }}>
              Me
            </div>
            <div className="avatar remote" style={{ left: remotePos.x, top: remotePos.y }}>
              P2
            </div>
          </div>
        ) : (
          <div className="waiting-message">
            Connect to a peer to start playing
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
