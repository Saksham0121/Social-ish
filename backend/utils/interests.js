export const INTEREST_CATEGORIES = [
  'hobbies',
  'books',
  'content',
  'communicationStyle',
  'friendQualities',
  'music',
  'movies'
];

export const createEmptyInterests = () =>
  INTEREST_CATEGORIES.reduce((accumulator, category) => {
    accumulator[category] = [];
    return accumulator;
  }, {});

const normalizeInterestValue = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

export const normalizeInterests = (input = {}) => {
  const normalized = createEmptyInterests();

  for (const category of INTEREST_CATEGORIES) {
    const values = Array.isArray(input[category]) ? input[category] : [];
    const deduped = new Set();

    for (const value of values) {
      if (typeof value !== 'string') {
        continue;
      }

      const cleaned = normalizeInterestValue(value);
      if (cleaned) {
        deduped.add(cleaned);
      }
    }

    normalized[category] = Array.from(deduped);
  }

  return normalized;
};

export const countInterestSelections = (input = {}) =>
  INTEREST_CATEGORIES.reduce((total, category) => {
    const values = Array.isArray(input[category]) ? input[category] : [];
    return total + values.length;
  }, 0);
