export const TRACK_COLORS = {
  solar: "#f59e0b",
  wind: "#10b981",
  hydro: "#06b6d4",
  hydropower: "#06b6d4",
  geothermal: "#ef4444",
};

export const TRACK_LABELS = {
  solar: "Solar",
  wind: "Wind",
  hydro: "Hydro",
  hydropower: "Hydro",
  geothermal: "Geo",
};

export const TRACK_MODULES_COUNT = {
  solar: 6,
  wind: 5,
  hydro: 5,
  geothermal: 6,
};

export const calcProgress = (mIdx, lIdx) =>
  Math.min(100, ((mIdx * 5 + lIdx + 1) / 15) * 100);

export function computeTrackBars(topicProgress, topic, moduleIndex, lessonIndex) {
  const tp = topicProgress || {};
  const bars = [];
  const seen = new Set();
  for (const [t, prog] of Object.entries(tp)) {
    const key = t === "hydropower" ? "hydro" : t;
    if (seen.has(key)) continue;
    seen.add(key);
    const isCurrent = t === topic;
    const mIdx = isCurrent ? moduleIndex : prog.moduleIndex;
    const lIdx = isCurrent ? lessonIndex : prog.lessonIndex;
    bars.push({
      topic: t,
      label: TRACK_LABELS[t] || t,
      color: TRACK_COLORS[t] || "var(--accent)",
      pct: mIdx >= (TRACK_MODULES_COUNT[t] || 5) ? 100 : calcProgress(mIdx, lIdx),
      mIdx,
      lIdx,
      isCurrent,
    });
  }
  return bars;
}

export function computeEarnedStars(topicProgress, topic, moduleIndex) {
  const stars = [];
  const topics = ["solar", "wind", "hydro", "geothermal"];
  const progress = topicProgress || {};

  topics.forEach((t) => {
    const isCurrent = t === topic;
    let mIdx = 0;
    if (isCurrent) {
      mIdx = moduleIndex;
    } else if (progress[t]) {
      mIdx = progress[t].moduleIndex;
    } else if (t === "hydro" && progress["hydropower"]) {
      mIdx = progress["hydropower"].moduleIndex;
    }

    const color = TRACK_COLORS[t] || "var(--accent)";
    const maxModules = TRACK_MODULES_COUNT[t] || 5;
    const completedModules = Math.min(mIdx, maxModules);

    for (let i = 0; i < completedModules; i++) {
      stars.push({ topic: t, moduleNumber: i + 1, color });
    }
  });

  return stars;
}