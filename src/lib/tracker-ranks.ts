export const TRACKER_RANKS = [
  { name: "Noob", minimumHits: 0 },
  { name: "Novice", minimumHits: 3 },
  { name: "Average", minimumHits: 7 },
  { name: "Good", minimumHits: 14 },
  { name: "Pro", minimumHits: 30 },
  { name: "Beast", minimumHits: 60 },
  { name: "Gigachad", minimumHits: 100 },
] as const;

export type TrackerRank = (typeof TRACKER_RANKS)[number]["name"];

export function getTrackerRank(completedDays: number): TrackerRank {
  return [...TRACKER_RANKS].reverse().find((rank) => completedDays >= rank.minimumHits)?.name ?? "Noob";
}

export function nextRank(completedDays: number): { name: TrackerRank; remaining: number } | null {
  const next = TRACKER_RANKS.find((rank) => completedDays < rank.minimumHits);
  return next ? { name: next.name, remaining: next.minimumHits - completedDays } : null;
}
