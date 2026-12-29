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
  inkMaxSeconds: 120,
  inkRemaining: 120,
  isGameOver: false,
};

const inkReadout = document.getElementById("ink-readout");
const inkBarFill = document.getElementById("ink-bar-fill");
const gameOverModal = document.getElementById("modal-gameover");
const retryBtn = document.getElementById("btn-retry");

function updateInkHUD() {
  if (inkReadout) {
    const secs = Math.max(0, Math.ceil(state.inkRemaining));
    const m = String(Math.floor(secs / 60)).padStart(2, "0");
    const s = String(secs % 60).padStart(2, "0");
    inkReadout.textContent = `${m}:${s}`;
  }
  if (inkBarFill) {
    const pct = Math.max(0, (state.inkRemaining / state.inkMaxSeconds) * 100);
    inkBarFill.style.width = `${pct}%`;
  }
}

function resetGameState() {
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
  state.inkRemaining = state.inkMaxSeconds;
  state.isGameOver = false;
  gameOverModal?.classList.remove("is-open");
  updateInkHUD();
  menu?.syncSettingsUI();
}

retryBtn?.addEventListener("click", resetGameState);

attachStarWheelInput(canvas, renderer, state);
attachMirrorInput(canvas, renderer, state);

let menu = null;

const controls = bindControls(state, resetGameState);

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
  if (state.isPlaying && !state.isGameOver) {
    state.rotation +=
      PLANISPHERE_DEFAULTS.baseRotationSpeed *
      state.speedMultiplier *
      deltaSeconds;
  }

  if (document.body.dataset.view === "playing" && !state.isGameOver) {
    state.inkRemaining = Math.max(0, state.inkRemaining - deltaSeconds);
    if (state.inkRemaining <= 0) {
      state.isGameOver = true;
      gameOverModal?.classList.add("is-open");
    }
    updateInkHUD();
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
