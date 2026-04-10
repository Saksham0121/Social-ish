// interestModel.js
import mongoose from 'mongoose';
import { createEmptyInterests, INTEREST_CATEGORIES, normalizeInterests } from '../utils/interests.js';

const createInterestCategoryField = () => ({
  type: [String],
  default: []
});

const interestSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    unique: true
  },
  interests: {
    type: {
      hobbies: createInterestCategoryField(),
      books: createInterestCategoryField(),
      content: createInterestCategoryField(),
      communicationStyle: createInterestCategoryField(),
      friendQualities: createInterestCategoryField(),
      music: createInterestCategoryField(),
      movies: createInterestCategoryField()
    },
    default: createEmptyInterests
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Pre-save middleware to update the 'updatedAt' field
interestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  this.interests = normalizeInterests(this.interests);
  next();
});

interestSchema.methods.getNormalizedInterests = function getNormalizedInterests() {
  return normalizeInterests(this.interests);
};

interestSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.interests = normalizeInterests(ret.interests);

    for (const category of INTEREST_CATEGORIES) {
      if (!ret.interests[category]) {
        ret.interests[category] = [];
      }
    }

    return ret;
  }
});

const Interest = mongoose.model('Interest', interestSchema);
export default Interest;
