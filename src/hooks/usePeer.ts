import { useEffect, useState, useRef, useCallback } from 'react';
import Peer from 'peerjs';
import type { DataConnection } from 'peerjs';

export interface PeerState {
  peerId: string | null;
  error: string | null;
  status: 'disconnected' | 'connecting' | 'connected';
  remotePeerId: string | null;
}

export const usePeer = () => {
  const [state, setState] = useState<PeerState>({
    peerId: null,
    error: null,
    status: 'disconnected',
    remotePeerId: null,
  });

  const [receivedData, setReceivedData] = useState<any>(null);
  const peerRef = useRef<Peer | null>(null);
  const connRef = useRef<DataConnection | null>(null);

  useEffect(() => {
    // Initialize Peer
    const peer = new Peer();

    peer.on('open', (id) => {
      setState((s) => ({ ...s, peerId: id, error: null }));
    });

    peer.on('error', (err) => {
      setState((s) => ({ ...s, error: err.message }));
    });

    // Handle incoming connections
    peer.on('connection', (conn) => {
      // If we are already connected to someone else, we might reject or replace.
      // For simplicity, we just accept the latest connection.
      connRef.current = conn;
      setState((s) => ({ ...s, status: 'connected', remotePeerId: conn.peer }));
      setupConnection(conn);
    });

    peerRef.current = peer;

    return () => {
      peer.destroy();
    };
  }, []);

  const setupConnection = (conn: DataConnection) => {
    conn.on('open', () => {
      setState((s) => ({ ...s, status: 'connected', remotePeerId: conn.peer }));
    });

    conn.on('data', (data) => {
      setReceivedData(data);
    });

    conn.on('close', () => {
      setState((s) => ({ ...s, status: 'disconnected', remotePeerId: null }));
      connRef.current = null;
    });
    
    conn.on('error', (err) => {
       setState((s) => ({ ...s, error: err.message, status: 'disconnected', remotePeerId: null }));
    });
  };

  const connectToPeer = useCallback((remoteId: string) => {
    if (!peerRef.current) return;
    setState((s) => ({ ...s, status: 'connecting', error: null }));
    
    const conn = peerRef.current.connect(remoteId);
    connRef.current = conn;
    setupConnection(conn);
  }, []);

  const sendData = useCallback((data: any) => {
    if (connRef.current && state.status === 'connected') {
      connRef.current.send(data);
    }
  }, [state.status]);

  return {
    ...state,
    connectToPeer,
    sendData,
    receivedData,
  };
};
