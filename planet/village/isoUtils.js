export const COLS = 20;
export const ROWS = 20;
export const TILE_W = 64;
export const TILE_H = 32;
export const TILE_DEPTH = 10;

export const HW = TILE_W / 2;   // 32
export const HH = TILE_H / 2;   // 16

export const OFFSET_X = (ROWS - 1) * HW + HW;   // 640
export const OFFSET_Y = TILE_H;                   // 32

export const CANVAS_W = (COLS + ROWS) * HW + TILE_W;                      // 1344
export const CANVAS_H = (COLS + ROWS) * HH + TILE_H + TILE_DEPTH + 20;   // 690

/**
 * Grid (col, row) → isometric canvas (x, y).
 * (x, y) is the TOP vertex of the diamond.
 */
export function cartToIso(col, row) {
  return {
    x: (col - row) * HW + OFFSET_X,
    y: (col + row) * HH + OFFSET_Y,
  };
}

/**
 * Canvas point (svgX, svgY) → nearest grid (col, row).
 *
 * Users tap roughly on the center of the visible diamond, whose screen-Y is
 * top-vertex-y + HH. We subtract HH so the inverse maps the center of the
 * diamond face — not the top vertex — back to the correct cell.
 */
export function isoToCart(svgX, svgY) {
  const isoX = svgX - OFFSET_X;
  const isoY = svgY - OFFSET_Y - HH; // compensate: diamond center is HH below top vertex
  const a = isoX / HW;
  const b = isoY / HH;
  return {
    col: Math.round((a + b) / 2),
    row: Math.round((b - a) / 2),
  };
}

export function topFacePath(x, y) {
  return `M${x},${y} L${x + HW},${y + HH} L${x},${y + HH * 2} L${x - HW},${y + HH} Z`;
}
export function leftFacePath(x, y) {
  return `M${x - HW},${y + HH} L${x},${y + HH * 2} L${x},${y + HH * 2 + TILE_DEPTH} L${x - HW},${y + HH + TILE_DEPTH} Z`;
}
export function rightFacePath(x, y) {
  return `M${x + HW},${y + HH} L${x},${y + HH * 2} L${x},${y + HH * 2 + TILE_DEPTH} L${x + HW},${y + HH + TILE_DEPTH} Z`;
}
