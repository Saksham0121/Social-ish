import mongoose from 'mongoose';
import User from '../models/User.js';
import Interest from '../models/Interests.js';
import Location from '../models/Location.js';
import ConnectionRequest from '../models/ConnectionRequest.js';
import { sanitizeUser } from '../utils/auth.js';
import { countInterestSelections, createEmptyInterests } from '../utils/interests.js';
import { rankNearbyUsers } from '../src/services/matchingService.js';

const publicUserFields = 'name username email status profilePictureIndex profileImage friends';
const MIN_NEARBY_MATCH_SCORE = 25;
const MIN_SHARED_INTERESTS = 1;
export const ACTIVE_WINDOW_MS = 5 * 60 * 1000;

export const updateMe = async (req, res) => {
  try {
    const allowedFields = ['name', 'username', 'email', 'dob', 'gender', 'phoneNo', 'status', 'profilePictureIndex'];
    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    if (updates.email) {
      updates.email = updates.email.toLowerCase();
      const existingEmail = await User.findOne({ email: updates.email, _id: { $ne: req.user._id } });
      if (existingEmail) {
        return res.status(409).json({ message: 'Email is already in use.' });
      }
    }

    if (updates.username) {
      updates.username = updates.username.toLowerCase();
      const existingUsername = await User.findOne({ username: updates.username, _id: { $ne: req.user._id } });
      if (existingUsername) {
        return res.status(409).json({ message: 'Username already exists.' });
      }
    }

    const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true
    });

    return res.status(200).json({ user: sanitizeUser(updatedUser) });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ message: 'Failed to update profile.' });
  }
};

export const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('friends', publicUserFields);
    return res.status(200).json({ friends: user.friends.map(sanitizeUser) });
  } catch (error) {
    console.error('Get friends error:', error);
    return res.status(500).json({ message: 'Failed to fetch friends.' });
  }
};

export const searchUsers = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    if (!q) {
      return res.status(200).json({ users: [] });
    }

    const users = await User.find({
      _id: { $ne: req.user._id },
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ]
    }).select(publicUserFields).limit(10);

    return res.status(200).json({ users: users.map(sanitizeUser) });
  } catch (error) {
    console.error('Search users error:', error);
    return res.status(500).json({ message: 'Failed to search users.' });
  }
};

export const discoverUsers = async (req, res) => {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id, $nin: req.user.friends }
    }).select(publicUserFields).limit(10);

    return res.status(200).json({ users: users.map(sanitizeUser) });
  } catch (error) {
    console.error('Discover users error:', error);
    return res.status(500).json({ message: 'Failed to discover users.' });
  }
};

export const getNearbyMatches = async (req, res) => {
  try {
    const { latitude, longitude, maxDistance = 100 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({
        message: 'Latitude and longitude are required.'
      });
    }

    const parsedLatitude = Number(latitude);
    const parsedLongitude = Number(longitude);
    const parsedMaxDistance = Number(maxDistance);

    if (
      !Number.isFinite(parsedLatitude) ||
      !Number.isFinite(parsedLongitude) ||
      !Number.isFinite(parsedMaxDistance)
    ) {
      return res.status(400).json({
        message: 'Latitude, longitude, and maxDistance must be valid numbers.'
      });
    }

    const nearbyLocations = await Location.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [parsedLongitude, parsedLatitude]
          },
          distanceField: 'distanceInMeters',
          maxDistance: parsedMaxDistance,
          spherical: true,
          query: {
            userId: { $ne: new mongoose.Types.ObjectId(req.user._id) },
            timestamp: { $gte: new Date(Date.now() - ACTIVE_WINDOW_MS) }
          }
        }
      }
    ]);

    const result = await rankCandidatesForUser(
      req.user,
      nearbyLocations.map((location) => ({
        userId: location.userId,
        distanceInMeters: location.distanceInMeters,
        lastActive: location.timestamp
      })),
      { maxDistanceInMeters: parsedMaxDistance }
    );

    return res.status(200).json(result);
  } catch (error) {
    console.error('Get nearby matches error:', error);
    return res.status(500).json({ message: 'Failed to fetch nearby matches.' });
  }
};

// Shared by GPS discovery and event rooms: filters out friends/pending, then ranks by interests.
export const rankCandidatesForUser = async (
  user,
  entries,
  { maxDistanceInMeters = null, interestWeight, proximityWeight } = {}
) => {
  const currentUserId = user._id;

  const [currentUserInterestDoc, pendingRequests] = await Promise.all([
    Interest.findOne({ userId: currentUserId.toString() }),
    ConnectionRequest.find({
      status: 'pending',
      $or: [
        { sender: currentUserId },
        { receiver: currentUserId }
      ]
    }).select('sender receiver')
  ]);

  const excludedIds = new Set([
    currentUserId.toString(),
    ...user.friends.map((friendId) => friendId.toString())
  ]);

  for (const request of pendingRequests) {
    excludedIds.add(request.sender.toString());
    excludedIds.add(request.receiver.toString());
  }

  const candidateEntries = entries.filter(
    (entry) => !excludedIds.has(entry.userId.toString())
  );

  const currentUserInterests = currentUserInterestDoc?.getNormalizedInterests() || createEmptyInterests();
  const currentUserInterestCount = countInterestSelections(currentUserInterests);

  if (currentUserInterestCount === 0) {
    return {
      matches: [],
      meta: {
        totalCandidates: 0,
        maxDistanceInMeters,
        sourceInterestCount: 0,
        reason: 'missing_user_interests'
      }
    };
  }

  if (candidateEntries.length === 0) {
    return {
      matches: [],
      meta: {
        totalCandidates: 0,
        maxDistanceInMeters,
        reason: 'nobody_nearby'
      }
    };
  }

  const candidateIds = candidateEntries.map((entry) => entry.userId.toString());

  const [users, interestDocs] = await Promise.all([
    User.find({ _id: { $in: candidateIds } }).select(publicUserFields),
    Interest.find({ userId: { $in: candidateIds } })
  ]);

  const userMap = new Map(users.map((candidate) => [candidate._id.toString(), candidate]));
  const interestMap = new Map(
    interestDocs.map((doc) => [doc.userId.toString(), doc.getNormalizedInterests()])
  );

  // No email or coordinates here: strangers only need a name and a rough distance.
  const candidates = candidateEntries
    .map((entry) => {
      const candidate = userMap.get(entry.userId.toString());
      if (!candidate) {
        return null;
      }

      return {
        _id: candidate._id.toString(),
        name: candidate.name,
        username: candidate.username,
        status: candidate.status,
        profileImage: candidate.profileImage,
        profilePictureIndex: candidate.profilePictureIndex,
        interests: interestMap.get(candidate._id.toString()) || createEmptyInterests(),
        distanceInMeters: entry.distanceInMeters,
        lastActive: entry.lastActive
      };
    })
    .filter(Boolean);

  const rankedMatches = rankNearbyUsers({
    sourceInterests: currentUserInterests,
    candidates,
    maxDistanceInMeters: maxDistanceInMeters || 100,
    interestWeight,
    proximityWeight
  });

  const meaningfulMatches = rankedMatches.filter(
    (candidate) =>
      candidate.match.score >= MIN_NEARBY_MATCH_SCORE &&
      candidate.match.totalSharedCount >= MIN_SHARED_INTERESTS
  );

  return {
    matches: meaningfulMatches,
    meta: {
      totalCandidates: meaningfulMatches.length,
      rawCandidateCount: rankedMatches.length,
      filteredOutCount: rankedMatches.length - meaningfulMatches.length,
      maxDistanceInMeters,
      sourceInterestCount: currentUserInterestCount,
      reason: meaningfulMatches.length > 0 ? 'ok' : 'no_meaningful_matches'
    }
  };
};
