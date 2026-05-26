import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/cn";

export function TopicCard({ topic, onPick, active }) {
  const Icon = topic.icon;

  return (
    <motion.button
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      onClick={() => onPick(topic)}
      className="text-left"
    >
      <Card
        className={cn(
          "h-full overflow-hidden border-2 transition",
          active ? "ring-4 ring-amber-300" : "",
          `${topic.border} bg-gradient-to-br ${topic.gradient} shadow-[0_7px_0_#d1d5db] hover:shadow-[0_9px_0_#d1d5db]`
        )}
      >
        <CardContent className="relative p-4">
          {active && (
            <div className="absolute right-3 top-3 rounded-full bg-emerald-600 px-2 py-1 text-[10px] font-black uppercase text-white">
              active
            </div>
          )}
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-[1.4rem] bg-white/90 text-3xl shadow-sm">
              {topic.mascot}
            </div>
            <div>
              <h3 className="font-black text-emerald-800">{topic.shortTitle}</h3>
              <div className="mt-1 flex items-center gap-1 text-xs font-bold text-slate-500">
                <Icon size={14} /> guided module
              </div>
            </div>
          </div>
          <p className="text-xs font-medium leading-relaxed text-slate-600">{topic.prompt}</p>
        </CardContent>
      </Card>
    </motion.button>
  );
}
