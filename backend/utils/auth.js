import jwt from 'jsonwebtoken';

export const createToken = (userId) =>
  jwt.sign({ userId }, process.env.JWT_SECRET || 'socialish-dev-secret', {
    expiresIn: '7d'
  });

export const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  username: user.username,
  email: user.email,
  authProvider: user.authProvider,
  profileImage: user.profileImage,
  dob: user.dob,
  gender: user.gender,
  phoneNo: user.phoneNo,
  status: user.status,
  profilePictureIndex: user.profilePictureIndex,
  interests: user.interests,
  friends: user.friends,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt
});
