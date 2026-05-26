export function getDifficultyFromStreak(streak) {
  if (streak >= 5) return "Advanced";
  if (streak >= 3) return "Independent";
  return "Guided";
}
