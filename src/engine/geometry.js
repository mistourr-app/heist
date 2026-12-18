/**
 * Grid geometry. Pure arithmetic: no DOM measurement and no game rules.
 */

export function rowOf(index, cols) {
  return Math.floor(index / cols);
}

export function colOf(index, cols) {
  return index % cols;
}

export function indexOf(row, col, cols) {
  return row * cols + col;
}

/** All eight in-bounds neighbour indexes, row-major order. */
export function neighbors(index, cols, rows) {
  if (!Number.isInteger(index) || index < 0 || index >= cols * rows) return [];
  const row = rowOf(index, cols);
  const col = colOf(index, cols);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nextRow = row + dr;
      const nextCol = col + dc;
      if (nextRow < 0 || nextRow >= rows || nextCol < 0 || nextCol >= cols) continue;
      out.push(indexOf(nextRow, nextCol, cols));
    }
  }
  return out;
}

