// routes/index.js
import express from 'express';
import locationRoutes from './locationRoutes.js';
import connectionRoutes from './connectionRoutes.js';
import authRoutes from './authRoutes.js';
import userRoutes from './userRoutes.js';
import eventRoutes from './eventRoutes.js';

const router = express.Router();

// Register route modules
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/location', locationRoutes);
router.use('/connections', connectionRoutes);
router.use('/events', eventRoutes);

export default router;
