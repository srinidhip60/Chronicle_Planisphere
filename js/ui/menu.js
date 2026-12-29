export function initMenu(state, { onPlay, onSettingsChange }) {
  const body = document.body;
  const playBtn = document.getElementById("btn-play");
  const openMenuBtn = document.getElementById("btn-open-menu");

  const modalTriggers = document.querySelectorAll("[data-modal-open]");
  const modalClosers = document.querySelectorAll("[data-modal-close]");
  const backdrops = document.querySelectorAll(".modal-backdrop");

  const settingConstellations = document.getElementById("setting-constellations");
  const settingGrid = document.getElementById("setting-grid");
  const settingSpeed = document.getElementById("setting-speed");

  const syncSettingsUI = () => {
    if (settingConstellations) {
      settingConstellations.checked = state.showConstellations;
    }
    if (settingGrid) {
      settingGrid.checked = state.showGrid;
    }
    if (settingSpeed) {
      settingSpeed.value = String(state.speedMultiplier);
    }
  };

  const closeAllModals = () => {
    backdrops.forEach((el) => el.classList.remove("is-open"));
  };

  const openModal = (id) => {
    closeAllModals();
    const target = document.getElementById(id);
    if (target) {
      syncSettingsUI();
      target.classList.add("is-open");
    }
  };

  playBtn?.addEventListener("click", () => {
    closeAllModals();
    body.dataset.view = "playing";
    onPlay?.();
  });

  openMenuBtn?.addEventListener("click", () => {
    closeAllModals();
    body.dataset.view = "menu";
  });

  modalTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      openModal(trigger.dataset.modalOpen);
    });
  });

  modalClosers.forEach((closer) => {
    closer.addEventListener("click", closeAllModals);
  });

  backdrops.forEach((backdrop) => {
    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) {
        closeAllModals();
      }
    });
  });

  settingConstellations?.addEventListener("change", (event) => {
    state.showConstellations = event.target.checked;
    onSettingsChange?.();
  });

  settingGrid?.addEventListener("change", (event) => {
    state.showGrid = event.target.checked;
    onSettingsChange?.();
  });

  settingSpeed?.addEventListener("input", (event) => {
    state.speedMultiplier = Number(event.target.value);
    onSettingsChange?.();
  });

  window.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    const anyOpen = Array.from(backdrops).some((el) =>
      el.classList.contains("is-open")
    );
    if (anyOpen) {
      closeAllModals();
    } else if (body.dataset.view === "playing") {
      body.dataset.view = "menu";
    }
  });

  syncSettingsUI();

  return { syncSettingsUI };
}
