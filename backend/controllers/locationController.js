// controllers/locationController.js
import mongoose from 'mongoose';
import { Location } from '../models/index.js';

/**
 * Broadcast a user's current location
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 */
const ACTIVE_WINDOW_MS = 5 * 60 * 1000;
const ARRIVAL_NOTIFY_RADIUS_METERS = 150;

export const broadcastLocation = async (req, res) => {
  try {
    const latitude = Number(req.body.latitude);
    const longitude = Number(req.body.longitude);
    const userId = new mongoose.Types.ObjectId(req.user._id);

    if (
      !Number.isFinite(latitude) || !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 || Math.abs(longitude) > 180
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid latitude and longitude are required.'
      });
    }

    // Server time, not client time: the 5-minute "active" window must not be spoofable.
    const previous = await Location.findOneAndUpdate(
      { userId },
      {
        userId,
        location: {
          type: 'Point',
          coordinates: [longitude, latitude] // GeoJSON format: [longitude, latitude]
        },
        timestamp: new Date()
      },
      { upsert: true, new: false }
    );

    // Only a fresh arrival pings neighbours, so regular polling doesn't cause refetch storms.
    const isArrival = !previous || previous.timestamp.getTime() < Date.now() - ACTIVE_WINDOW_MS;
    const io = req.app.get('io');
    if (isArrival && io) {
      const neighbours = await Location.find({
        userId: { $ne: userId },
        timestamp: { $gte: new Date(Date.now() - ACTIVE_WINDOW_MS) },
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [longitude, latitude] },
            $maxDistance: ARRIVAL_NOTIFY_RADIUS_METERS
          }
        }
      }).select('userId').limit(200);

      for (const neighbour of neighbours) {
        io.to(`user_${neighbour.userId}`).emit('nearbyUpdated');
      }
    }

    res.status(200).json({
      success: true,
      message: 'Location broadcast successful'
    });
  } catch (error) {
    console.error('Error broadcasting location:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to broadcast location',
      error: error.message 
    });
  }
};
