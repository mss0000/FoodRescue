// FR17/FR18 — subscribe to a named event on a given gateway namespace ('' = tracking,
// '/notifications' = notifications).
import { useEffect } from 'react';
import { getSocket } from '../services/websocket.service';

export function useWebSocket(event: string, handler: (data: any) => void, namespace = '') {
  useEffect(() => {
    const socket = getSocket(namespace);
    socket.on(event, handler);
    return () => {
      socket.off(event, handler);
    };
  }, [event, handler, namespace]);
}
