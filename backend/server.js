import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import http from 'http';
import { Server } from 'socket.io';

// Import routes
import interestRoutes from './routes/interestsRoutes.js';
import otherRoutes from './routes/index.js';

dotenv.config();

const app = express();
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: false
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount routes
app.use('/api', otherRoutes); // Mounts /location and /connections
app.use('/api', interestRoutes); // Mounts /interests (interestRoutes has /interests in itself usually, wait, interestRoutes.js defines `/interests/:userId` and `/interests/save`)

// Connect to MongoDB
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/socialish';
mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB successfully'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Test route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Unified API and Socket Server is running' });
});

// Create HTTP server for socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // In production, replace with frontend URL
    methods: ["GET", "POST"]
  }
});
app.set('io', io); // controllers use it to push "refetch" pings

// Store active users
const activeUsers = new Map(); // userId -> socketId
const socketToUser = new Map(); // socketId -> userId

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('registerUser', ({ userId, username }) => {
    activeUsers.set(userId, socket.id);
    socketToUser.set(socket.id, userId);
    socket.join(`user_${userId}`);
    broadcastOnlineUsers();
  });

  // Rooms only carry "something changed, refetch" pings; data still comes from the authenticated API.
  socket.on('joinEvent', ({ code } = {}) => {
    if (typeof code === 'string') socket.join(`event_${code.toUpperCase()}`);
  });

  socket.on('leaveEvent', ({ code } = {}) => {
    if (typeof code === 'string') socket.leave(`event_${code.toUpperCase()}`);
  });

  socket.on('joinChat', ({ sender, receiver }) => {
    const roomId = [sender, receiver].sort().join('_');
    socket.join(roomId);
  });

  socket.on('leaveChat', ({ sender, receiver }) => {
    const roomId = [sender, receiver].sort().join('_');
    socket.leave(roomId);
  });

  socket.on('sendMessage', (message) => {
    const { sender, receiver } = message;
    const roomId = [sender, receiver].sort().join('_');
    io.to(roomId).emit('receiveMessage', message);
  });

  socket.on('typing', ({ sender, receiver, isTyping }) => {
    const roomId = [sender, receiver].sort().join('_');
    socket.to(roomId).emit('userTyping', {
      user: sender,
      isTyping
    });
  });

  socket.on('disconnect', () => {
    const userId = socketToUser.get(socket.id);
    if (userId) {
      socketToUser.delete(socket.id);
      // A newer socket (e.g. after switching pages) may already own this user.
      if (activeUsers.get(userId) === socket.id) activeUsers.delete(userId);
      broadcastOnlineUsers();
    }
  });

  function broadcastOnlineUsers() {
    const onlineUsers = Array.from(activeUsers.keys()).map(id => ({
      userId: id
    }));
    io.emit('usersOnline', onlineUsers);
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err.stack);
  res.status(500).json({ message: 'Something went wrong!', error: err.message });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Unified Server (Express + Socket.io) running on port ${PORT}`);
});

export default app;
