// models/Event.js
import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const EventSchema = new Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true
  },
  name: {
    type: String,
    trim: true,
    maxlength: 60,
    default: 'Social-ish meetup'
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  members: [{
    _id: false,
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    lastSeen: { type: Date, default: Date.now }
  }],
  expiresAt: {
    type: Date,
    required: true,
    expires: 0 // TTL: MongoDB deletes the event once expiresAt passes
  }
}, { timestamps: true });

const Event = model('Event', EventSchema);
export default Event;
