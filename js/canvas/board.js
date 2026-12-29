/**
 * Computes responsive layout metrics for the centered 2D planisphere
 * puzzle board so the entire game area always fits comfortably inside
 * a single screen without scrolling.
 */
export function computeBoardLayout(width, height) {
  const minDim = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;

  // Main planisphere board radius leaves breathing room for the bezel
  const outerRadius = Math.max(90, minDim * 0.43);
  const innerRadius = outerRadius * 0.92;

  // Centered puzzle rings (concentric interactive dial bands)
  const puzzleRings = [
    { id: "inner", radius: innerRadius * 0.34, segments: 6 },
    { id: "middle", radius: innerRadius * 0.58, segments: 8 },
    { id: "outer", radius: innerRadius * 0.82, segments: 12 },
  ];

  // Subtle square game-area frame around the circular board
  const frameSize = Math.min(width, height) * 0.92;

  return {
    width,
    height,
    cx,
    cy,
    outerRadius,
    innerRadius,
    puzzleRings,
    frameSize,
    frameLeft: cx - frameSize / 2,
    frameTop: cy - frameSize / 2,
  };
}
