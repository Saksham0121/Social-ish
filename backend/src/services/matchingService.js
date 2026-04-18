import {
  INTEREST_CATEGORIES,
  createEmptyInterests,
  normalizeInterests,
  countInterestSelections
} from '../../utils/interests.js';

export const INTEREST_WEIGHTS = {
  hobbies: 0.25,
  music: 0.15,
  communicationStyle: 0.15,
  friendQualities: 0.15,
  books: 0.1,
  content: 0.1,
  movies: 0.1
};

const CATEGORY_LABELS = {
  hobbies: 'Hobbies',
  music: 'Music',
  communicationStyle: 'Communication Style',
  friendQualities: 'Friend Qualities',
  books: 'Books',
  content: 'Content',
  movies: 'Movies'
};

const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);

const toSet = (values) => new Set(values);

const getSharedValues = (leftValues, rightValues) => {
  const rightSet = toSet(rightValues);
  return leftValues.filter((value) => rightSet.has(value));
};

const getUnionCount = (leftValues, rightValues) =>
  new Set([...leftValues, ...rightValues]).size;

const calculateJaccardSimilarity = (leftValues, rightValues) => {
  const unionCount = getUnionCount(leftValues, rightValues);
  if (unionCount === 0) {
    return 0;
  }

  return getSharedValues(leftValues, rightValues).length / unionCount;
};

const formatInterestLabel = (value) =>
  value
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');

const buildHighlightReason = (category, sharedValues) => {
  const label = CATEGORY_LABELS[category] || category;
  const preview = sharedValues.slice(0, 2).map(formatInterestLabel).join(' and ');

  if (!preview) {
    return null;
  }

  return `${label}: both selected ${preview}`;
};

const getCompatibilityTier = (score) => {
  if (score >= 75) return 'excellent';
  if (score >= 55) return 'strong';
  if (score >= 35) return 'promising';
  return 'light';
};

export const scoreInterestCompatibility = (sourceInterests = {}, candidateInterests = {}) => {
  const normalizedSource = normalizeInterests(sourceInterests);
  const normalizedCandidate = normalizeInterests(candidateInterests);

  let weightedScore = 0;
  let comparableWeight = 0;
  let totalSharedCount = 0;
  let populatedCategoryCount = 0;
  const sharedInterests = createEmptyInterests();
  const categoryBreakdown = {};
  const reasons = [];

  for (const category of INTEREST_CATEGORIES) {
    const sourceValues = normalizedSource[category];
    const candidateValues = normalizedCandidate[category];
    const sharedValues = getSharedValues(sourceValues, candidateValues);
    const similarity = calculateJaccardSimilarity(sourceValues, candidateValues);
    const weight = INTEREST_WEIGHTS[category] || 0;

    sharedInterests[category] = sharedValues;
    totalSharedCount += sharedValues.length;

    if (sourceValues.length > 0 || candidateValues.length > 0) {
      populatedCategoryCount += 1;
    }

    categoryBreakdown[category] = {
      category,
      label: CATEGORY_LABELS[category] || category,
      weight,
      similarity: Number(similarity.toFixed(4)),
      weightedContribution: Number((similarity * weight * 100).toFixed(2)),
      sharedCount: sharedValues.length,
      sharedValues
    };

    // Only categories both people answered count; a blank one says nothing about fit.
    if (sourceValues.length > 0 && candidateValues.length > 0) {
      weightedScore += similarity * weight;
      comparableWeight += weight;
    }

    if (sharedValues.length > 0) {
      const reason = buildHighlightReason(category, sharedValues);
      if (reason) {
        reasons.push(reason);
      }
    }
  }

  const score = comparableWeight > 0 ? Math.round((weightedScore / comparableWeight) * 100) : 0;

  return {
    score,
    compatibilityTier: getCompatibilityTier(score),
    sharedInterests,
    totalSharedCount,
    populatedCategoryCount,
    categoryBreakdown,
    reasons: reasons.slice(0, 3)
  };
};

export const calculateProximityScore = (distanceInMeters, maxDistanceInMeters = 100) => {
  if (!Number.isFinite(distanceInMeters) || !Number.isFinite(maxDistanceInMeters) || maxDistanceInMeters <= 0) {
    return 0;
  }

  const normalized = clamp(1 - (distanceInMeters / maxDistanceInMeters), 0, 1);
  return Math.round(normalized * 100);
};

export const buildNearbyMatch = ({
  sourceInterests,
  candidate,
  distanceInMeters,
  maxDistanceInMeters = 100,
  interestWeight = 0.8,
  proximityWeight = 0.2
}) => {
  const interestMatch = scoreInterestCompatibility(sourceInterests, candidate.interests);
  const proximityScore = calculateProximityScore(distanceInMeters, maxDistanceInMeters);
  const sourceInterestCount = countInterestSelections(sourceInterests);
  const candidateInterestCount = countInterestSelections(candidate.interests);
  const score = Math.round(
    (interestMatch.score * interestWeight) + (proximityScore * proximityWeight)
  );

  return {
    ...candidate,
    match: {
      ...interestMatch,
      score,
      interestScore: interestMatch.score,
      proximityScore,
      sourceInterestCount,
      candidateInterestCount,
      hasMeaningfulInterestOverlap: interestMatch.totalSharedCount > 0,
      distanceInMeters: Number.isFinite(distanceInMeters) ? Math.round(distanceInMeters) : null,
      maxDistanceInMeters
    }
  };
};

export const rankUsersByInterestCompatibility = (sourceInterests, candidates = []) =>
  candidates
    .map((candidate) => ({
      ...candidate,
      match: scoreInterestCompatibility(sourceInterests, candidate.interests)
    }))
    .sort((left, right) => right.match.score - left.match.score);

export const rankNearbyUsers = ({
  sourceInterests,
  candidates = [],
  maxDistanceInMeters = 100,
  interestWeight,
  proximityWeight
}) =>
  candidates
    .map((candidate) =>
      buildNearbyMatch({
        sourceInterests,
        candidate,
        distanceInMeters: candidate.distanceInMeters,
        maxDistanceInMeters,
        interestWeight,
        proximityWeight
      })
    )
    .sort((left, right) => right.match.score - left.match.score);
