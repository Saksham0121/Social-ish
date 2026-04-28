export const SIZE = 4;

let nextId = 1;

export const addTile = (tiles) => {
  const taken = new Set(tiles.filter((t) => !t.gone).map((t) => `${t.r}${t.c}`));
  const free = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!taken.has(`${r}${c}`)) free.push({ r, c });
  if (!free.length) return tiles;
  const spot = free[Math.floor(Math.random() * free.length)];
  return [...tiles, { id: nextId++, value: Math.random() < 0.9 ? 2 : 4, ...spot, isNew: true }];
};

export const newBoard = () => addTile(addTile([]));

// Slides every line toward `dir`. Merged-away tiles stay one move longer (marked `gone`) so they visibly slide under their partner.
export function slide(tiles, dir) {
  const horizontal = dir === 'left' || dir === 'right';
  const reverse = dir === 'right' || dir === 'down';
  const at = (line, i) => {
    const idx = reverse ? SIZE - 1 - i : i;
    return horizontal ? { r: line, c: idx } : { r: idx, c: line };
  };
  const live = tiles.filter((t) => !t.gone);
  const out = [];
  let moved = false;
  let gained = 0;

  for (let line = 0; line < SIZE; line++) {
    const row = live
      .filter((t) => (horizontal ? t.r : t.c) === line)
      .sort((a, b) => (horizontal ? a.c - b.c : a.r - b.r) * (reverse ? -1 : 1));
    let last = null;
    let i = 0;
    for (const tile of row) {
      if (last && !last.merged && last.value === tile.value) {
        last.value *= 2;
        last.merged = true;
        gained += last.value;
        out.push({ ...tile, r: last.r, c: last.c, gone: true, isNew: false });
        moved = true;
        continue;
      }
      const pos = at(line, i++);
      if (pos.r !== tile.r || pos.c !== tile.c) moved = true;
      last = { ...tile, ...pos, merged: false, isNew: false };
      out.push(last);
    }
  }
  return { tiles: out, moved, gained };
}

export const canMove = (tiles) => {
  const live = tiles.filter((t) => !t.gone);
  if (live.length < SIZE * SIZE) return true;
  const grid = {};
  live.forEach((t) => { grid[`${t.r}${t.c}`] = t.value; });
  return live.some((t) => grid[`${t.r}${t.c + 1}`] === t.value || grid[`${t.r + 1}${t.c}`] === t.value);
};
