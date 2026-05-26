import { motion } from "framer-motion";
import { Heart, Zap, Star, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/app";
import { StatPill } from "./StatPill";

export function TutorHeader({ hearts, xp, streak, onReset, isChatbotMode }) {
  return (
    <header className="sticky top-0 z-30 border-b-4 border-emerald-600 bg-white/90 px-4 py-3 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1.6, repeat: Infinity }}
            className="flex h-14 w-14 items-center justify-center rounded-[1.4rem] bg-emerald-600 text-3xl shadow-[0_6px_0_#f59e0b]"
          >
            🌱
          </motion.div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-emerald-700">{appConfig.name}</h1>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                {isChatbotMode ? "AI chatbot mode · backend connected" : appConfig.tagline}
              </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatPill icon={<Heart className="fill-red-500 text-red-500" size={19} />} label="hearts" value={hearts} />
          <StatPill icon={<Zap className="fill-yellow-400 text-yellow-500" size={19} />} label="xp" value={xp} />
          <StatPill icon={<Star className="fill-orange-400 text-orange-500" size={19} />} label="streak" value={streak} />
          <Button
            onClick={onReset}
            className="rounded-2xl bg-emerald-800 font-black text-white shadow-[0_5px_0_#f59e0b] hover:bg-emerald-900"
          >
            <RotateCcw className="mr-2" size={16} /> Reset
          </Button>
        </div>
      </div>
    </header>
  );
}
