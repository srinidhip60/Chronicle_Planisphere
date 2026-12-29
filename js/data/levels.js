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
  {
    id: 4,
    name: "Level IV — Grand Observatory",
    activeLayerIds: ["outer", "middle", "inner"],
    mirrorIds: ["NW", "NE", "SE", "SW"],
    targetConstellations: ["cygnus", "cassiopeia", "orion"],
    inkMaxSeconds: 85,
    hints: 2,
    initialRingAngles: {
      outer: -Math.PI / 3,
      middle: Math.PI / 4,
      inner: -Math.PI / 3,
    },
    hintText:
      "Hint: Cygnus is (2,1,1), Cassiopeia is (4,2,2), Orion is (6,3,3). Activate all 4 switches.",
    objective:
      "Level IV: Discover Cygnus, Cassiopeia & Orion, then toggle all 4 mirror switches.",
  },
  {
    id: 5,
    name: "Level V — Grand Celestial Portal",
    activeLayerIds: ["outer", "middle", "inner"],
    mirrorIds: ["NW", "NE", "SE", "SW"],
    targetConstellations: ["ursa", "cygnus", "cassiopeia", "orion"],
    inkMaxSeconds: 75,
    hints: 1,
    initialRingAngles: {
      outer: Math.PI,
      middle: -Math.PI * 0.75,
      inner: Math.PI * 0.66,
    },
    hintText:
      "Final Hint: Ursa (0,0,0), Cygnus (2,1,1), Cassiopeia (4,2,2), Orion (6,3,3) + all 4 mirrors.",
    objective:
      "Final Level: Awaken ALL 4 constellations & toggle all 4 switches to open the Grand Portal!",
  },
];
