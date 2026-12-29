/**
 * Generates a deterministic starfield inside the unit circle so the layout
 * remains consistent across reloads while twinkling softly over time.
 */
export function createStarfield(count = 160) {
  const stars = [];
  let seed = 4219;

  const nextRandom = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < count; i += 1) {
    const angle = nextRandom() * Math.PI * 2;
    const distance = Math.sqrt(nextRandom()) * 0.94;
    const radius = 0.7 + nextRandom() * 1.9;
    const twinklePhase = nextRandom() * Math.PI * 2;
    const twinkleSpeed = 0.6 + nextRandom() * 1.6;
    const tint = nextRandom() > 0.78 ? "gold" : "parchment";

    stars.push({
      x: Math.cos(angle) * distance,
      y: Math.sin(angle) * distance,
      radius,
      baseAlpha: 0.45 + nextRandom() * 0.5,
      twinklePhase,
      twinkleSpeed,
      tint,
    });
  }

  return stars;
}

/**
 * Stylized starter constellations defined in normalized polar coordinates
 * (r in [0, 1], a in radians) for clean antique planisphere aesthetics.
 */
export const CONSTELLATIONS = [
  {
    id: "ursa",
    name: "URSA",
    // Ring step targets (each ring snaps to discrete symbol indices)
    targetSteps: { outer: 0, middle: 0, inner: 0 },
    stars: [
      { r: 0.28, a: -0.95 },
      { r: 0.34, a: -0.78 },
      { r: 0.39, a: -0.58 },
      { r: 0.36, a: -0.35 },
      { r: 0.45, a: -0.22 },
      { r: 0.48, a: -0.02 },
      { r: 0.38, a: -0.1 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 3],
    ],
  },
  {
    id: "cygnus",
    name: "CYGNUS",
    targetSteps: { outer: 2, middle: 1, inner: 1 },
    stars: [
      { r: 0.56, a: 1.05 },
      { r: 0.48, a: 1.25 },
      { r: 0.4, a: 1.48 },
      { r: 0.52, a: 1.5 },
      { r: 0.3, a: 1.38 },
      { r: 0.62, a: 1.22 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [1, 4],
      [1, 5],
    ],
  },
  {
    id: "cassiopeia",
    name: "CASSIOPEIA",
    targetSteps: { outer: 4, middle: 2, inner: 2 },
    stars: [
      { r: 0.58, a: -2.45 },
      { r: 0.5, a: -2.28 },
      { r: 0.56, a: -2.1 },
      { r: 0.48, a: -1.92 },
      { r: 0.55, a: -1.76 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  },
  {
    id: "orion",
    name: "ORION",
    targetSteps: { outer: 6, middle: 3, inner: 3 },
    stars: [
      { r: 0.32, a: 2.1 },
      { r: 0.44, a: 2.25 },
      { r: 0.5, a: 2.45 },
      { r: 0.46, a: 2.68 },
      { r: 0.34, a: 2.82 },
      { r: 0.42, a: 2.46 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [1, 5],
      [5, 3],
    ],
  },
];
