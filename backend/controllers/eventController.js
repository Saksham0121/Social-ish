// controllers/eventController.js
import crypto from 'crypto';
import { Event } from '../models/index.js';
import { ACTIVE_WINDOW_MS, rankCandidatesForUser } from './userController.js';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L, easy to read aloud
const CODE_PATTERN = /^[A-Z0-9]{6}$/;
const EVENT_DURATION_MS = 12 * 60 * 60 * 1000;

const generateCode = () =>
  Array.from({ length: 6 }, () => CODE_ALPHABET[crypto.randomInt(CODE_ALPHABET.length)]).join('');

const normalizeCode = (value) => (typeof value === 'string' ? value.trim().toUpperCase() : '');

const findActiveEvent = (code) => Event.findOne({ code, expiresAt: { $gt: new Date() } });

const toPublicEvent = (event) => ({
  code: event.code,
  name: event.name,
  expiresAt: event.expiresAt
});

// Lets everyone in the event room refetch right away instead of waiting for the next poll.
const notifyEvent = (req, code) => {
  req.app.get('io')?.to(`event_${code}`).emit('eventUpdated', { code });
};

// Returns true when the user was not a member yet.
const touchMember = async (code, userId) => {
  const now = new Date();
  const updated = await Event.updateOne(
    { code, 'members.user': userId },
    { $set: { 'members.$.lastSeen': now } }
  );
  if (updated.matchedCount > 0) {
    return false;
  }
  await Event.updateOne({ code }, { $push: { members: { user: userId, lastSeen: now } } });
  return true;
};

export const createEvent = async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' && req.body.name.trim()
      ? req.body.name.trim().slice(0, 60)
      : undefined;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        const event = await Event.create({
          code: generateCode(),
          name,
          createdBy: req.user._id,
          members: [{ user: req.user._id, lastSeen: new Date() }],
          expiresAt: new Date(Date.now() + EVENT_DURATION_MS)
        });
        return res.status(201).json({ event: toPublicEvent(event) });
      } catch (error) {
        if (error.code !== 11000) throw error; // retry only on a code collision
      }
    }

    return res.status(503).json({ message: 'Could not create an event code. Please try again.' });
  } catch (error) {
    console.error('Create event error:', error);
    return res.status(500).json({ message: 'Failed to create event.' });
  }
};

export const joinEvent = async (req, res) => {
  try {
    const code = normalizeCode(req.body.code);
    if (!CODE_PATTERN.test(code)) {
      return res.status(400).json({ message: 'Event codes are 6 letters or numbers.' });
    }

    const event = await findActiveEvent(code);
    if (!event) {
      return res.status(404).json({ message: 'No active event with that code. It may have ended.' });
    }

    if (await touchMember(code, req.user._id)) {
      notifyEvent(req, code);
    }

    return res.status(200).json({ event: toPublicEvent(event) });
  } catch (error) {
    console.error('Join event error:', error);
    return res.status(500).json({ message: 'Failed to join event.' });
  }
};

export const leaveEvent = async (req, res) => {
  try {
    const code = normalizeCode(req.body.code);
    if (!CODE_PATTERN.test(code)) {
      return res.status(400).json({ message: 'Event codes are 6 letters or numbers.' });
    }

    const result = await Event.updateOne({ code }, { $pull: { members: { user: req.user._id } } });
    if (result.modifiedCount > 0) {
      notifyEvent(req, code);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Leave event error:', error);
    return res.status(500).json({ message: 'Failed to leave event.' });
  }
};

export const getEventMatches = async (req, res) => {
  try {
    const code = normalizeCode(req.params.code);
    const event = CODE_PATTERN.test(code) ? await findActiveEvent(code) : null;
    if (!event) {
      return res.status(404).json({ message: 'No active event with that code. It may have ended.' });
    }

    // Fetching matches doubles as the heartbeat that keeps you listed as "here".
    const touched = await Event.updateOne(
      { code, 'members.user': req.user._id },
      { $set: { 'members.$.lastSeen': new Date() } }
    );
    if (touched.matchedCount === 0) {
      return res.status(403).json({ message: 'Join this event first.' });
    }

    const activeSince = Date.now() - ACTIVE_WINDOW_MS;
    const seen = new Set();
    const entries = event.members
      .filter((member) => member.lastSeen.getTime() >= activeSince)
      .filter((member) => !seen.has(member.user.toString()) && seen.add(member.user.toString()))
      .map((member) => ({ userId: member.user, distanceInMeters: null, lastActive: member.lastSeen }));

    // Everyone in the room is "here", so distance adds nothing: rank on interests alone.
    const result = await rankCandidatesForUser(req.user, entries, {
      interestWeight: 1,
      proximityWeight: 0
    });

    return res.status(200).json({ ...result, event: toPublicEvent(event) });
  } catch (error) {
    console.error('Get event matches error:', error);
    return res.status(500).json({ message: 'Failed to fetch event matches.' });
  }
};
