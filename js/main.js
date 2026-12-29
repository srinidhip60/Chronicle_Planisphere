import { PLANISPHERE_DEFAULTS } from "./config.js";
import { LEVELS } from "./data/levels.js";
import { loadProgress, markLevelComplete } from "./data/progress.js";
import { sound } from "./audio/sound.js";
import { ParticleSystem } from "./canvas/particles.js";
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
const particles = new ParticleSystem();

const state = {
  levelIndex: 0,
  targetConstellation: LEVELS[0].targetConstellation,
  isPlaying: true,
  showConstellations: true,
  showGrid: true,
  speedMultiplier: 1,
  rotation: 0,
  hoveredRing: null,
  activeRing: null,
  rotationDirection: null,
  activeLayerIds: [...LEVELS[0].activeLayerIds],
  ringAngles: { ...LEVELS[0].initialRingAngles },
  targetRingAngles: { ...LEVELS[0].initialRingAngles },
  snapFlash: {
    outer: 0,
    middle: 0,
    inner: 0,
  },
  mirrors: createInitialMirrors(LEVELS[0].mirrorIds),
  inkMaxSeconds: LEVELS[0].inkMaxSeconds,
  inkRemaining: LEVELS[0].inkMaxSeconds,
  isGameOver: false,
  portalProgress: 0,
  isLevelComplete: false,
};

const inkReadout = document.getElementById("ink-readout");
const inkBarFill = document.getElementById("ink-bar-fill");
const levelReadout = document.getElementById("level-readout");
const constellationReadout = document.getElementById("constellation-readout");
const portalReadout = document.getElementById("portal-readout");
const objectiveBanner = document.getElementById("objective-banner");
const gameOverModal = document.getElementById("modal-gameover");
const victoryModal = document.getElementById("modal-victory");
const pauseModal = document.getElementById("modal-pause");
const retryBtn = document.getElementById("btn-retry");
const playAgainBtn = document.getElementById("btn-play-again");
const nextLevelBtn = document.getElementById("btn-next-level");
const resumeBtn = document.getElementById("btn-resume");
const pauseRestartBtn = document.getElementById("btn-pause-restart");
const pauseMenuBtn = document.getElementById("btn-pause-menu");
const hintBtn = document.getElementById("btn-hint");
const soundBtn = document.getElementById("btn-sound");

function setPaused(paused) {
  if (state.isGameOver || state.isLevelComplete) return;
  state.isPlaying = !paused;
  pauseModal?.classList.toggle("is-open", paused);
  controls?.syncButtons?.();
}

resumeBtn?.addEventListener("click", () => setPaused(false));
pauseRestartBtn?.addEventListener("click", () => {
  pauseModal?.classList.remove("is-open");
  resetGameState();
});
pauseMenuBtn?.addEventListener("click", () => {
  pauseModal?.classList.remove("is-open");
  document.body.dataset.view = "menu";
});

window.addEventListener("keydown", (event) => {
  if (
    event.key.toLowerCase() === "p" &&
    document.body.dataset.view === "playing"
  ) {
    setPaused(state.isPlaying);
  }
});

const ROMAN_LEVELS = ["I", "II", "III", "IV", "V"];
let soundEnabled = true;

soundBtn?.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  sound.setMuted(!soundEnabled);
  soundBtn.classList.toggle("is-active", soundEnabled);
  soundBtn.textContent = soundEnabled ? "Sound On" : "Sound Off";
});

function updateHUD() {
  if (levelReadout) {
    levelReadout.textContent = `${ROMAN_LEVELS[state.levelIndex] || state.levelIndex + 1} / ${ROMAN_LEVELS[LEVELS.length - 1] || LEVELS.length}`;
  }
  if (constellationReadout) {
    const required = state.targetConstellations || [state.targetConstellation];
    const done = state.targetConstellations
      ? required.filter((id) => state.discoveredConstellations?.has(id)).length
      : (state.constellationReveal?.[state.targetConstellation] || 0) > 0.75
        ? 1
        : 0;
    constellationReadout.textContent = `${done} / ${required.length}`;
  }
  if (portalReadout) {
    if (state.isLevelComplete || state.portalProgress >= 0.96) {
      portalReadout.textContent = "Awakened";
      portalReadout.style.color = "#f2d58b";
    } else if (state.portalProgress > 0.05) {
      portalReadout.textContent = "Opening…";
      portalReadout.style.color = "#d4af5f";
    } else {
      portalReadout.textContent = "Sealed";
      portalReadout.style.color = "";
    }
  }
}

function updateHintButton() {
  if (!hintBtn) return;
  hintBtn.textContent = `Hint (${state.hintsRemaining ?? 0})`;
  hintBtn.disabled = (state.hintsRemaining ?? 0) <= 0;
  hintBtn.style.opacity = hintBtn.disabled ? "0.45" : "1";
}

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

let progress = loadProgress();

function loadLevel(index) {
  const maxUnlockedIndex = Math.min(LEVELS.length - 1, progress.unlockedUpTo - 1);
  const clampedIndex = Math.max(0, Math.min(index, maxUnlockedIndex));
  const safeIndex = clampedIndex;
  const level = LEVELS[safeIndex];

  state.levelIndex = safeIndex;
  state.targetConstellation = level.targetConstellation || null;
  state.targetConstellations = level.targetConstellations || null;
  state.discoveredConstellations = new Set();
  state.activeLayerIds = [...level.activeLayerIds];
  state.isPlaying = true;
  state.showConstellations = true;
  state.showGrid = true;
  state.speedMultiplier = 1;
  state.rotation = 0;
  state.ringAngles = { ...level.initialRingAngles };
  state.targetRingAngles = { ...level.initialRingAngles };
  state.snapFlash = { outer: 0, middle: 0, inner: 0 };
  state.rotationDirection = null;
  state.mirrors = createInitialMirrors(level.mirrorIds);
  state.inkMaxSeconds = level.inkMaxSeconds;
  state.inkRemaining = level.inkMaxSeconds;
  state.hintsRemaining = level.hints ?? 2;
  state.isGameOver = false;
  state.portalProgress = 0;
  state.isLevelComplete = false;

  if (objectiveBanner) {
    objectiveBanner.textContent = level.objective;
  }
  if (nextLevelBtn) {
    nextLevelBtn.style.display = safeIndex < LEVELS.length - 1 ? "" : "none";
  }

  gameOverModal?.classList.remove("is-open");
  victoryModal?.classList.remove("is-open");
  updateInkHUD();
  updateHintButton();
  updateHUD();
  menu?.syncSettingsUI();
}

hintBtn?.addEventListener("click", () => {
  if ((state.hintsRemaining ?? 0) <= 0) return;
  state.hintsRemaining -= 1;
  const level = LEVELS[state.levelIndex];
  if (objectiveBanner && level) {
    objectiveBanner.textContent =
      level.hintText ||
      "Hint: Align the star-wheel rings to match the dashed constellation guides.";
  }
  updateHintButton();
});

function resetGameState() {
  loadLevel(state.levelIndex);
}

retryBtn?.addEventListener("click", resetGameState);
playAgainBtn?.addEventListener("click", resetGameState);
nextLevelBtn?.addEventListener("click", () => loadLevel(state.levelIndex + 1));

attachStarWheelInput(canvas, renderer, state);
attachMirrorInput(canvas, renderer, state);

let menu = null;

const controls = bindControls(state, resetGameState);

menu = initMenu(state, {
  onPlay: () => {
    sound.startAmbience();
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

  if (
    document.body.dataset.view === "playing" &&
    state.isPlaying &&
    !state.isGameOver &&
    !state.isLevelComplete
  ) {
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

  // Track multiple constellation discoveries when configured
  if (state.targetConstellations) {
    for (const id of state.targetConstellations) {
      if ((state.constellationReveal?.[id] || 0) > 0.75) {
        if (!state.discoveredConstellations?.has(id)) {
          state.discoveredConstellations?.add(id);
          sound.playConstellationReveal();
          particles.burst(renderer.layout.cx, renderer.layout.cy, 22);
        }
      }
    }
  }

  // Portal opens when target constellation(s) are aligned/discovered and all mirrors are active
  const targetAligned = state.targetConstellations
    ? state.targetConstellations.every((id) =>
        state.discoveredConstellations?.has(id)
      )
    : (state.constellationReveal?.[state.targetConstellation] || 0) > 0.75;
  const allMirrorsOn = state.mirrors.every((m) => m.isOn);
  const portalGoal = targetAligned && allMirrorsOn ? 1 : 0;
  state.portalProgress +=
    (portalGoal - state.portalProgress) * Math.min(1, deltaSeconds * 1.8);

  if (
    document.body.dataset.view === "playing" &&
    !state.isLevelComplete &&
    !state.isGameOver &&
    state.portalProgress >= 0.96
  ) {
    state.isLevelComplete = true;
    progress = markLevelComplete(LEVELS[state.levelIndex].id, LEVELS.length);
    sound.playPortalOpen();
    particles.burst(renderer.layout.cx, renderer.layout.cy, 36);
    victoryModal?.classList.add("is-open");
  }

  particles.update(deltaSeconds);
}

function render(elapsedSeconds) {
  renderer.render(state, elapsedSeconds);
  particles.draw(renderer.ctx);
  controls.updateSidereal(state.rotation);
  updateHUD();
}

function gameLoop(timestamp) {
  const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  update(deltaSeconds);
  render(timestamp / 1000);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);
