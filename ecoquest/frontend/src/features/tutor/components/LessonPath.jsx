import { motion } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/cn";

const LESSON_NODES = [0, 1, 2, 3, 4];

export function LessonPath({ selectedTopic, questionIndex, onNodeClick }) {
  return (
    <div className="rounded-[2rem] border-2 border-slate-200 bg-white p-5 shadow-[0_7px_0_#e5e7eb]">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-xs font-black uppercase tracking-wide text-amber-600">guided path</p>
          <h3 className="text-lg font-black text-emerald-800">
            {selectedTopic ? selectedTopic.title : "Choose your first module"}
          </h3>
        </div>
        <div className="rounded-2xl bg-amber-100 px-3 py-2 text-sm font-black text-amber-700">
          {selectedTopic ? `${questionIndex}/5` : "0/5"}
        </div>
      </div>
      <div className="relative mx-auto flex max-w-xl flex-col items-center gap-5 py-2">
        <div className="absolute left-1/2 top-6 h-[calc(100%-3rem)] w-2 -translate-x-1/2 rounded-full bg-slate-100" />
        {LESSON_NODES.map((node, index) => {
          const done = selectedTopic && index < questionIndex;
          const current = selectedTopic && index === questionIndex;
          const disabled = !selectedTopic || index > questionIndex;
          const side = index % 2 === 0 ? "self-start ml-10" : "self-end mr-10";

          return (
            <motion.button
              key={node}
              whileHover={!disabled ? { scale: 1.08 } : {}}
              whileTap={!disabled ? { scale: 0.94 } : {}}
              onClick={() => onNodeClick(index)}
              className={cn(
                "relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-4 text-xl font-black transition",
                side,
                done && "border-emerald-600 bg-emerald-600 text-white shadow-[0_6px_0_#f59e0b]",
                current &&
                  `${selectedTopic?.lessonColor || "bg-amber-400"} animate-pulse border-white text-white shadow-[0_7px_0_#f59e0b]`,
                disabled && "border-slate-200 bg-slate-100 text-slate-400 shadow-[0_5px_0_#e5e7eb]"
              )}
            >
              {done ? (
                <CheckCircle2 size={28} />
              ) : current ? (
                selectedTopic?.emoji
              ) : (
                index + 1
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
