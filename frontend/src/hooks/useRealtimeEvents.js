import { useEffect, useMemo, useState } from 'react';

export function useRealtimeEvents({ socket }) {
  const [events, setEvents] = useState([]);

  const handlers = useMemo(
    () => ({
      taskCreated: (payload) => push('taskCreated', payload),
      applicationSubmitted: (payload) => push('applicationSubmitted', payload),
      statusUpdated: (payload) => push('statusUpdated', payload),
    }),
    []
  );

  function push(type, payload) {
    setEvents((prev) => [{ id: `${Date.now()}-${Math.random()}`, type, payload, ts: Date.now() }, ...prev].slice(0, 50));
  }

  useEffect(() => {
    if (!socket) return undefined;

    socket.on('taskCreated', handlers.taskCreated);
    socket.on('applicationSubmitted', handlers.applicationSubmitted);
    socket.on('statusUpdated', handlers.statusUpdated);

    return () => {
      socket.off('taskCreated', handlers.taskCreated);
      socket.off('applicationSubmitted', handlers.applicationSubmitted);
      socket.off('statusUpdated', handlers.statusUpdated);
    };
  }, [socket, handlers]);

  return {
    events,
    unreadCount: events.length,
    clear: () => setEvents([]),
  };
}
