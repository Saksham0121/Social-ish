import express from 'express';
import { authenticate } from '../middleware/authMiddleware.js';
import {
  discoverUsers,
  getFriends,
  getNearbyMatches,
  searchUsers,
  updateMe
} from '../controllers/userController.js';

const router = express.Router();

router.use(authenticate);
router.get('/friends', getFriends);
router.get('/search', searchUsers);
router.get('/discover', discoverUsers);
router.get('/discover-nearby', getNearbyMatches);
router.put('/me', updateMe);

export default router;
