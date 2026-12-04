function computeNextDifficulty(currentDifficulty, avgScore) {
  if (avgScore >= 80) return Math.min(5, currentDifficulty + 1);
  if (avgScore < 55) return Math.max(1, currentDifficulty - 1);
  return currentDifficulty;
}

module.exports = { computeNextDifficulty };
