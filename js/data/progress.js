const STORAGE_KEY = "chronicle_planisphere_progress";

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { unlockedUpTo: 1, completed: [] };
    }
    const parsed = JSON.parse(raw);
    return {
      unlockedUpTo: Math.max(1, Number(parsed.unlockedUpTo) || 1),
      completed: Array.isArray(parsed.completed) ? parsed.completed : [],
    };
  } catch {
    return { unlockedUpTo: 1, completed: [] };
  }
}

export function saveProgress(progress) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function markLevelComplete(levelId, totalLevels = 5) {
  const progress = loadProgress();
  if (!progress.completed.includes(levelId)) {
    progress.completed.push(levelId);
  }
  progress.unlockedUpTo = Math.min(
    totalLevels,
    Math.max(progress.unlockedUpTo, levelId + 1)
  );
  saveProgress(progress);
  return progress;
}
