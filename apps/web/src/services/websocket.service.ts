// FR17/FR18 — shared socket.io client factory. Reused by useWebSocket.ts for both the
// tracking gateway (default namespace) and the notifications gateway ('/notifications').
import { io, Socket } from 'socket.io-client';

const sockets: Record<string, Socket> = {};

export function getSocket(namespace = ''): Socket {
  const url = (import.meta.env.VITE_API_URL || 'http://localhost:3000') + namespace;
  if (!sockets[namespace]) {
    sockets[namespace] = io(url);
    // TODO: pass auth token: io(url, { auth: { token } }) once gateways verify JWT
  }
  return sockets[namespace];
}
