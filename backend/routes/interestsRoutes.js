// routes/interestRoutes.js
import express from 'express';
import Interest from '../models/Interests.js'; 
import { authenticate } from '../middleware/authMiddleware.js';
import { createEmptyInterests, normalizeInterests } from '../utils/interests.js';


const router = express.Router();

router.use(authenticate);

// Get interests for current user
router.get('/interests/me', async (req, res) => {
  try {
    const userInterests = await Interest.findOne({ userId: req.user._id.toString() });

    if (!userInterests) {
      return res.status(200).json({
        message: 'No interests found for this user yet.',
        interests: createEmptyInterests()
      });
    }

    res.status(200).json({
      message: 'Interests fetched successfully.',
      interests: userInterests.getNormalizedInterests()
    });
  } catch (error) {
    console.error('Error fetching interests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Save interests for a user
router.post('/interests/save', async (req, res) => {
  try {
    const { interests } = req.body;
    const userId = req.user._id.toString();

    if (!interests || typeof interests !== 'object') {
      return res.status(400).json({ message: 'A valid interests payload is required.' });
    }

    const normalizedInterests = normalizeInterests(interests);

    let userInterests = await Interest.findOne({ userId });

    if (userInterests) {
      userInterests.interests = normalizedInterests;
      await userInterests.save();
      return res.status(200).json({
        message: 'Interests updated successfully',
        interests: userInterests.getNormalizedInterests()
      });
    } else {
      userInterests = new Interest({ userId, interests: normalizedInterests });
      await userInterests.save();
      return res.status(201).json({
        message: 'Interests saved successfully',
        interests: userInterests.getNormalizedInterests()
      });
    }
  } catch (error) {
    console.error('Error saving interests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
