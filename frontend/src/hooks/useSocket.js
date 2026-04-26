import { useEffect, useMemo, useRef, useState } from 'react';
import { createSocket } from '../lib/socket.js';

export function useSocket({ token, volunteerId, enabled = true } = {}) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  const key = useMemo(() => `${token || ''}:${volunteerId || ''}:${enabled ? '1' : '0'}`, [token, volunteerId, enabled]);

  useEffect(() => {
    if (!enabled) return undefined;

    const socket = createSocket({ token, volunteerId });
    socketRef.current = socket;

    function onConnect() {
      setConnected(true);
      if (volunteerId) socket.emit('joinVolunteer', volunteerId);
    }
    function onDisconnect() {
      setConnected(false);
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [key]);

  return { socket: socketRef.current, connected };
}
