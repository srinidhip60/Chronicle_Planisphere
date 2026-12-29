/**
 * Level definitions for Chronicle Planisphere.
 * Each level configures active star-wheel layers, connected mirror switches,
 * the target constellation to align, ink countdown time, and HUD hint text.
 */
export const LEVELS = [
  {
    id: 1,
    name: "Level I",
    activeLayerIds: ["outer"],
    mirrorIds: ["NE"],
    targetConstellation: "ursa",
    inkMaxSeconds: 180,
    initialRingAngles: {
      outer: Math.PI / 6,
      middle: 0,
      inner: 0,
    },
    objective:
      "Level I: Rotate the outer wheel to ♈ (top), then toggle the NE mirror switch.",
  },
  {
    id: 2,
    name: "Level II",
    activeLayerIds: ["outer", "middle"],
    mirrorIds: ["NE", "SW"],
    targetConstellation: "cygnus",
    inkMaxSeconds: 150,
    initialRingAngles: {
      outer: -Math.PI / 6,
      middle: Math.PI / 2,
      inner: 0,
    },
    objective:
      "Level II: Align both rings for Cygnus, then toggle NE and SW mirror switches.",
  },
  {
    id: 3,
    name: "Level III — Zodiac Vault",
    activeLayerIds: ["outer", "middle", "inner"],
    mirrorIds: ["NW", "NE", "SE"],
    targetConstellations: ["ursa", "orion"],
    inkMaxSeconds: 105,
    initialRingAngles: {
      outer: Math.PI / 2,
      middle: -Math.PI / 2,
      inner: Math.PI / 3,
    },
    objective:
      "Level III: Align all 3 zodiac rings to reveal Ursa & Orion, then toggle NW, NE & SE switches.",
  },
];
