import { Award, Crown, Dumbbell, Flame, Medal, Shield, Sprout } from "lucide-react";
import type { TrackerRank } from "@/lib/tracker-ranks";

const rankStyles = {
  Noob: { icon: Sprout, colors: "bg-slate-500/15 text-slate-600 dark:text-slate-300" },
  Novice: { icon: Shield, colors: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  Average: { icon: Dumbbell, colors: "bg-sky-500/15 text-sky-700 dark:text-sky-400" },
  Good: { icon: Award, colors: "bg-violet-500/15 text-violet-700 dark:text-violet-400" },
  Pro: { icon: Medal, colors: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  Beast: { icon: Flame, colors: "bg-orange-500/15 text-orange-700 dark:text-orange-400" },
  Gigachad: { icon: Crown, colors: "bg-rose-500/15 text-rose-700 dark:text-rose-400" },
} satisfies Record<TrackerRank, { icon: typeof Sprout; colors: string }>;

export function TrackerRankBadge({ rank }: { rank: TrackerRank }) {
  const { icon: Icon, colors } = rankStyles[rank];

  return (
    <span
      aria-hidden="true"
      className={`grid size-10 shrink-0 place-items-center rounded-xl ${colors}`}
    >
      <Icon className="size-5" strokeWidth={2} />
    </span>
  );
}
