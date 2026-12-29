import { PLANISPHERE_DEFAULTS } from "./config.js";
import { PlanisphereRenderer } from "./canvas/renderer.js";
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
};

let menu = null;

const controls = bindControls(state, () => {
  state.isPlaying = true;
  state.showConstellations = true;
  state.showGrid = true;
  state.speedMultiplier = 1;
  state.rotation = 0;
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

function animate(timestamp) {
  const deltaSeconds = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
  lastTimestamp = timestamp;

  if (state.isPlaying) {
    state.rotation +=
      PLANISPHERE_DEFAULTS.baseRotationSpeed *
      state.speedMultiplier *
      deltaSeconds;
  }

  renderer.render(state, timestamp / 1000);
  controls.updateSidereal(state.rotation);

  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);
