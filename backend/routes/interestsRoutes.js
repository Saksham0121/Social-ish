// routes/interestRoutes.js
import express from 'express';
import Interest from '../models/Interests.js'; 
import { authenticate } from '../middleware/authMiddleware.js';


const router = express.Router();

router.use(authenticate);

// Get interests for current user
router.get('/interests/me', async (req, res) => {
  try {
    const userInterests = await Interest.findOne({ userId: req.user._id.toString() });

    if (!userInterests) {
      return res.status(404).json({ message: 'No interests found for this user' });
    }

    res.status(200).json(userInterests);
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

    if (!userId || !interests) {
      return res.status(400).json({ message: 'UserId and interests are required' });
    }

    let userInterests = await Interest.findOne({ userId });

    if (userInterests) {
      userInterests.interests = interests;
      await userInterests.save();
      return res.status(200).json({ message: 'Interests updated successfully', interests: userInterests });
    } else {
      userInterests = new Interest({ userId, interests });
      await userInterests.save();
      return res.status(201).json({ message: 'Interests saved successfully', interests: userInterests });
    }
  } catch (error) {
    console.error('Error saving interests:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
