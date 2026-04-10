// routes/connectionRoutes.js
import express from 'express';
import { connectionController } from '../controllers/index.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authenticate);

// POST /api/connections/request - Send connection request
router.post('/request', connectionController.sendConnectionRequest);

// POST /api/connections/accept - Accept connection request
router.post('/accept', connectionController.acceptConnectionRequest);

// POST /api/connections/reject - Reject connection request
router.post('/reject', connectionController.rejectConnectionRequest);

// POST /api/connections/remove - Remove a friend
router.post('/remove', connectionController.removeFriend);

// GET /api/connections/pending - Get pending requests for the current user
router.get('/pending', connectionController.getPendingRequests);

export default router;
