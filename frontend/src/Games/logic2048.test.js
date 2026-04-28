import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canMove, slide } from './logic2048.js';

const t = (id, value, r, c) => ({ id, value, r, c });
const live = (tiles) => tiles.filter((x) => !x.gone).map(({ value, r, c }) => [value, r, c]).sort();

test('merges a pair once and scores the new value', () => {
  const { tiles, moved, gained } = slide([t(1, 2, 0, 0), t(2, 2, 0, 1), t(3, 2, 0, 2), t(4, 2, 0, 3)], 'left');
  assert.equal(moved, true);
  assert.equal(gained, 8);
  assert.deepEqual(live(tiles), [[4, 0, 0], [4, 0, 1]]);
});

test('a freshly merged tile does not merge again in the same move', () => {
  const { tiles } = slide([t(1, 2, 0, 1), t(2, 2, 0, 2), t(3, 4, 0, 3)], 'right');
  assert.deepEqual(live(tiles), [[4, 0, 2], [4, 0, 3]]);
});

test('vertical moves and no-op detection', () => {
  assert.deepEqual(live(slide([t(1, 8, 0, 2), t(2, 8, 3, 2)], 'down').tiles), [[16, 3, 2]]);
  assert.equal(slide([t(1, 2, 3, 0)], 'down').moved, false);
});

test('canMove is false only on a full board with no equal neighbours', () => {
  const full = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) full.push(t(r * 4 + c, (r + c) % 2 ? 2 : 4, r, c));
  assert.equal(canMove(full), false);
  full[1].value = 4;
  assert.equal(canMove(full), true);
});
