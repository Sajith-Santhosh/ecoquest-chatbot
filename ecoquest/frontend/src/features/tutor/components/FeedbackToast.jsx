import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";

export function FeedbackToast({ feedback }) {
  return (
    <AnimatePresence>
      {feedback && (
        <motion.div
          initial={{ opacity: 0, y: -30, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9 }}
          className={cn(
            "fixed left-1/2 top-6 z-50 w-[min(90vw,380px)] -translate-x-1/2 rounded-[2rem] border-4 bg-white p-4 text-center shadow-[0_8px_0_#d1d5db]",
            feedback.type === "correct" && "border-emerald-400",
            feedback.type === "wrong" && "border-amber-400",
            feedback.type === "win" && "border-yellow-400"
          )}
        >
          <p className="text-2xl font-black">
            {feedback.type === "correct" ? "🎉" : feedback.type === "win" ? "🏆" : "💪"}{" "}
            {feedback.title}
          </p>
          <p className="text-sm font-bold text-slate-500">{feedback.text}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
