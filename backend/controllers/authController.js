import bcrypt from 'bcrypt';
import crypto from 'crypto';
import { OAuth2Client } from 'google-auth-library';
import { Resend } from 'resend';
import User from '../models/User.js';
import { createToken, sanitizeUser } from '../utils/auth.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;

const issueAuthResponse = (res, user, statusCode = 200) => {
  const token = createToken(user._id.toString());
  return res.status(statusCode).json({
    token,
    user: sanitizeUser(user)
  });
};

export const signUp = async (req, res) => {
  try {
    const { fullName, username, email, password } = req.body;

    if (!fullName || !username || !email || !password) {
      return res.status(400).json({ message: 'Full name, username, email, and password are required.' });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedUsername = username.trim().toLowerCase();

    const existingEmail = await User.findOne({ email: normalizedEmail });
    if (existingEmail) {
      return res.status(409).json({ message: 'Email is already in use.' });
    }

    const existingUsername = await User.findOne({ username: normalizedUsername });
    if (existingUsername) {
      return res.status(409).json({ message: 'Username already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: fullName.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      authProvider: 'email'
    });

    return issueAuthResponse(res, user, 201);
  } catch (error) {
    console.error('Signup error:', error);
    return res.status(500).json({ message: 'Failed to create account.' });
  }
};

export const login = async (req, res) => {
  try {
    const { usernameOrEmail, password } = req.body;

    if (!usernameOrEmail || !password) {
      return res.status(400).json({ message: 'Username/email and password are required.' });
    }

    const identifier = usernameOrEmail.trim().toLowerCase();
    const user = await User.findOne(
      identifier.includes('@') ? { email: identifier } : { username: identifier }
    );

    if (!user || !user.password) {
      return res.status(401).json({ message: 'Invalid username/email or password.' });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid username/email or password.' });
    }

    return issueAuthResponse(res, user);
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Failed to log in.' });
  }
};

export const googleAuth = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: 'Google credential is required.' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const email = payload?.email?.toLowerCase();

    if (!payload || !email) {
      return res.status(400).json({ message: 'Unable to verify Google account.' });
    }

    let user = await User.findOne({ email });

    if (!user) {
      const baseUsername = (payload.name || email.split('@')[0])
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '')
        .slice(0, 20) || `user${Date.now()}`;

      let username = baseUsername;
      let suffix = 1;
      while (await User.findOne({ username })) {
        username = `${baseUsername}${suffix}`;
        suffix += 1;
      }

      user = await User.create({
        name: payload.name || email.split('@')[0],
        username,
        email,
        authProvider: 'google',
        googleId: payload.sub,
        profileImage: payload.picture || '/assets/default-avatar.jpg'
      });
    } else if (user.authProvider === 'email' && !user.googleId) {
      user.googleId = payload.sub;
      await user.save();
    }

    return issueAuthResponse(res, user);
  } catch (error) {
    console.error('Google auth error:', error);
    return res.status(500).json({ message: 'Google login failed.' });
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({ user: sanitizeUser(req.user) });
};

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(200).json({
        message: 'If an account with that email exists, a reset link has been sent.'
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 1000 * 60 * 30);
    await user.save();

    const resetBaseUrl = process.env.PASSWORD_RESET_URL || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/reset-password`;
    const resetLink = `${resetBaseUrl}?token=${rawToken}`;
    if (!resend || !process.env.RESEND_FROM_EMAIL) {
      throw new Error('Resend is not fully configured.');
    }

    await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: user.email,
      subject: 'Reset your Social-ish password',
      text: `Reset your password using this link: ${resetLink}`,
      html: `<p>Reset your Social-ish password by clicking the link below:</p><p><a href="${resetLink}">${resetLink}</a></p><p>This link expires in 30 minutes.</p>`
    });

    return res.status(200).json({
      message: 'If an account with that email exists, a reset link has been sent.'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    return res.status(500).json({ message: 'Failed to send reset email.' });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({ message: 'Reset token and new password are required.' });
    }

    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message: 'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
      });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() }
    });

    if (!user) {
      return res.status(400).json({ message: 'This reset link is invalid or has expired.' });
    }

    user.password = await bcrypt.hash(password, 10);
    user.authProvider = 'email';
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({ message: 'Password reset successful. You can now log in.' });
  } catch (error) {
    console.error('Reset password error:', error);
    return res.status(500).json({ message: 'Failed to reset password.' });
  }
};
