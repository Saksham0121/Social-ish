import User from '../models/User.js';
import { sanitizeUser } from '../utils/auth.js';

const publicUserFields = 'name username email status profilePictureIndex profileImage friends';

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
