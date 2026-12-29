export function bindControls(state, onReset) {
  const rotationBtn = document.getElementById("toggle-rotation");
  const constellationsBtn = document.getElementById("toggle-constellations");
  const gridBtn = document.getElementById("toggle-grid");
  const speedInput = document.getElementById("rotation-speed");
  const resetBtn = document.getElementById("reset-view");
  const siderealReadout = document.getElementById("sidereal-readout");

  const syncButtons = () => {
    rotationBtn.classList.toggle("is-active", state.isPlaying);
    rotationBtn.textContent = state.isPlaying ? "Pause Drift" : "Resume Drift";

    constellationsBtn.classList.toggle("is-active", state.showConstellations);
    gridBtn.classList.toggle("is-active", state.showGrid);
    speedInput.value = String(state.speedMultiplier);
  };

  rotationBtn.addEventListener("click", () => {
    state.isPlaying = !state.isPlaying;
    syncButtons();
  });

  constellationsBtn.addEventListener("click", () => {
    state.showConstellations = !state.showConstellations;
    syncButtons();
  });

  gridBtn.addEventListener("click", () => {
    state.showGrid = !state.showGrid;
    syncButtons();
  });

  speedInput.addEventListener("input", (event) => {
    state.speedMultiplier = Number(event.target.value);
  });

  resetBtn.addEventListener("click", () => {
    onReset();
    syncButtons();
  });

  syncButtons();

  return {
    syncButtons,
    updateSidereal(rotationRadians) {
      if (!siderealReadout) return;
      const normalized =
        ((rotationRadians % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const totalMinutes = Math.floor((normalized / (Math.PI * 2)) * 24 * 60);
      const hours = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
      const minutes = String(totalMinutes % 60).padStart(2, "0");
      siderealReadout.textContent = `${hours}h ${minutes}m`;
    },
  };
}
