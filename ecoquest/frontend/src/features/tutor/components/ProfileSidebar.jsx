import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export function ProfileSidebar({
  topics,
  selectedTopic,
  score,
  difficulty,
  progress,
  completedBadges,
  topicState
}) {
  return (
    <aside className="space-y-5">
      <Card className="overflow-hidden border-4 border-emerald-600 bg-white shadow-[0_8px_0_#047857]">
        <CardContent className="p-5">
          <div className="rounded-[2rem] bg-gradient-to-br from-emerald-700 to-slate-700 p-5 text-center text-white shadow-inner">
            <motion.div
              animate={{ rotate: [0, -8, 8, 0], scale: [1, 1.05, 1] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 2 }}
              className="mx-auto mb-3 flex h-24 w-24 items-center justify-center rounded-full bg-white text-6xl shadow-[0_7px_0_#f59e0b]"
            >
              {selectedTopic?.mascot || "🌱"}
            </motion.div>
            <h2 className="text-xl font-black">
              {selectedTopic ? `${selectedTopic.shortTitle} Tutor` : "Pick your module"}
            </h2>
                <p className="mt-1 text-sm font-bold text-white/80">
                  {selectedTopic
                    ? topicState
                      ? `Module ${(topicState.current_module_index ?? 0) + 1} · Lesson ${(topicState.current_lesson_index ?? 0) + 1}`
                      : selectedTopic.prompt
                    : "Guided renewable energy learning"}
                </p>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-3xl border-2 border-slate-200 bg-slate-50 p-3 text-center">
              <p className="text-2xl font-black text-emerald-700">{score}</p>
              <p className="text-[11px] font-black uppercase text-slate-400">mastered</p>
            </div>
            <div className="rounded-3xl border-2 border-amber-200 bg-amber-50 p-3 text-center">
              <p className="text-lg font-black text-amber-700">{difficulty}</p>
              <p className="text-[11px] font-black uppercase text-slate-400">mode</p>
            </div>
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between text-xs font-black uppercase text-slate-400">
              <span>Concept progress</span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="h-5 overflow-hidden rounded-full border-2 border-slate-300 bg-white p-1 shadow-inner">
              <motion.div
                animate={{ width: `${progress}%` }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-green-400"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-4 border-slate-100 bg-white shadow-[0_8px_0_#e5e7eb]">
        <CardContent className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <Crown size={19} className="text-yellow-500" />
            <h2 className="font-black">Mastery Badges</h2>
          </div>
          <div className="grid gap-2">
            {topics.map((topic) => {
              const earned = completedBadges.includes(topic.badge);
              return (
                <div
                  key={topic.id}
                  className={cn(
                    "flex items-center gap-3 rounded-2xl border-2 p-3",
                    earned ? "border-yellow-200 bg-yellow-50" : "border-slate-100 bg-slate-50"
                  )}
                >
                  <div
                    className={cn(
                      "flex h-10 w-10 items-center justify-center rounded-full text-xl",
                      earned ? "bg-yellow-300" : "bg-slate-200 grayscale"
                    )}
                  >
                    {topic.emoji}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-black text-emerald-900">{topic.badge}</p>
                    <p className="text-xs font-bold text-slate-400">
                      {earned ? "Unlocked" : "Complete module"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </aside>
  );
}
