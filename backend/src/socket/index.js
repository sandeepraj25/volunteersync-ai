const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');

let io;

function initSocket({ app }) {
  const server = http.createServer(app);

  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const volunteerId = socket.handshake.auth?.volunteerId;

      if (token) {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        socket.data.user = payload;
      }
      if (volunteerId) {
        socket.data.volunteerId = String(volunteerId);
      }

      next();
    } catch (err) {
      next(new Error('Unauthorized socket connection'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    const volunteerId = socket.data.volunteerId;

    if (user?.id) {
      socket.join(`ngo:${user.id}`);
    }

    if (volunteerId) {
      socket.join(`volunteer:${volunteerId}`);
    }

    socket.on('joinVolunteer', (vid) => {
      if (!vid) return;
      socket.join(`volunteer:${String(vid)}`);
      socket.data.volunteerId = String(vid);
    });

    socket.on('leaveVolunteer', (vid) => {
      if (!vid) return;
      socket.leave(`volunteer:${String(vid)}`);
    });

    socket.on('disconnect', () => {
      // No manual cleanup needed: socket.io handles room membership cleanup on disconnect.
    });
  });

  return server;
}

function getIO() {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
}

module.exports = { initSocket, getIO };
