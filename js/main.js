import { PLANISPHERE_DEFAULTS } from "./config.js";
import {
  PlanisphereRenderer,
  updateConstellationAlignments,
} from "./canvas/renderer.js";
import { attachStarWheelInput, updateStarWheel } from "./canvas/starWheel.js";
import {
  attachMirrorInput,
  createInitialMirrors,
  updateMirrors,
} from "./canvas/mirrors.js";
import { bindControls } from "./ui/controls.js";
import { initMenu } from "./ui/menu.js";

const canvas = document.getElementById("planisphere-canvas");
const renderer = new PlanisphereRenderer(canvas);

const state = {
  isPlaying: true,
  showConstellations: true,
  showGrid: true,
  speedMultiplier: 1,
  rotation: 0,
  hoveredRing: null,
  activeRing: null,
  rotationDirection: null,
  ringAngles: {
    outer: 0,
    middle: 0,
    inner: 0,
  },
  targetRingAngles: {
    outer: 0,
    middle: 0,
    inner: 0,
  },
  snapFlash: {
    outer: 0,
    middle: 0,
    inner: 0,
  },
  mirrors: createInitialMirrors(),
};

attachStarWheelInput(canvas, renderer, state);
attachMirrorInput(canvas, renderer, state);

let menu = null;

const controls = bindControls(state, () => {
  state.isPlaying = true;
  state.showConstellations = true;
  state.showGrid = true;
  state.speedMultiplier = 1;
  state.rotation = 0;
  state.ringAngles.outer = 0;
  state.ringAngles.middle = 0;
  state.ringAngles.inner = 0;
  state.targetRingAngles.outer = 0;
  state.targetRingAngles.middle = 0;
  state.targetRingAngles.inner = 0;
  state.snapFlash.outer = 0;
  state.snapFlash.middle = 0;
  state.snapFlash.inner = 0;
  state.rotationDirection = null;
  state.mirrors = createInitialMirrors();
  menu?.syncSettingsUI();
});

menu = initMenu(state, {
  onPlay: () => {
    renderer.resize();
  },
  onSettingsChange: () => {
    controls.syncButtons?.();
  },
});

function handleResize() {
  renderer.resize();
}

window.addEventListener("resize", handleResize);
handleResize();

let lastTimestamp = performance.now();

function update(deltaSeconds) {
  if (state.isPlaying) {
    state.rotation +=
      PLANISPHERE_DEFAULTS.baseRotationSpeed *
      state.speedMultiplier *
      deltaSeconds;
  }

  updateStarWheel(state, deltaSeconds);
  updateMirrors(state, deltaSeconds);
  updateConstellationAlignments(state, deltaSeconds);
}

function render(elapsedSeconds) {
  renderer.render(state, elapsedSeconds);
  controls.updateSidereal(state.rotation);
}

function gameLoop(timestamp) {
  const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  update(deltaSeconds);
  render(timestamp / 1000);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
