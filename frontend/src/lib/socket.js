import { io } from 'socket.io-client';
import { API_BASE } from './api.js';

export function createSocket({ token, volunteerId } = {}) {
  return io(API_BASE, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    autoConnect: false,
    auth: {
      token: token || undefined,
      volunteerId: volunteerId || undefined,
    },
  });
}
