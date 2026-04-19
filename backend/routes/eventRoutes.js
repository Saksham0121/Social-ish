// routes/eventRoutes.js
import express from 'express';
import { createEvent, getEventMatches, joinEvent, leaveEvent } from '../controllers/eventController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.post('/', createEvent);
router.post('/join', joinEvent);
router.post('/leave', leaveEvent);
router.get('/:code/matches', getEventMatches);

export default router;
