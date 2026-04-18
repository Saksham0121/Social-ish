import test from 'node:test';
import assert from 'node:assert/strict';
import { buildNearbyMatch, scoreInterestCompatibility } from '../src/services/matchingService.js';

test('identical answers score 100 even when other categories are blank', () => {
  const interests = { hobbies: ['reading', 'art'], music: ['lo-fi & chill'] };
  assert.equal(scoreInterestCompatibility(interests, interests).score, 100);
});

test('a category only one person answered does not drag the score down', () => {
  const left = { hobbies: ['reading'], movies: ['drama'] };
  const right = { hobbies: ['reading'] };
  assert.equal(scoreInterestCompatibility(left, right).score, 100);
});

test('no category answered by both scores 0', () => {
  assert.equal(scoreInterestCompatibility({ hobbies: ['art'] }, { music: ['rock'] }).score, 0);
});

test('partial overlap is weighted by category', () => {
  const left = { hobbies: ['reading', 'art'], music: ['rock'] };
  const right = { hobbies: ['reading'], music: ['pop'] };
  // hobbies jaccard 1/2 * 0.25, music 0 * 0.15, over 0.40 total weight
  assert.equal(scoreInterestCompatibility(left, right).score, 31);
});

test('event matches without distance use interest score only', () => {
  const interests = { hobbies: ['art'] };
  const result = buildNearbyMatch({
    sourceInterests: interests,
    candidate: { interests },
    distanceInMeters: undefined,
    interestWeight: 1,
    proximityWeight: 0
  });
  assert.equal(result.match.score, 100);
  assert.equal(result.match.distanceInMeters, null);
});
