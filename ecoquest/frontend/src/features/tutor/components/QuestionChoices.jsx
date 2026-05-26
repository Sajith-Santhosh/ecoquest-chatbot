import { motion } from "framer-motion";

export function QuestionChoices({ question, onAnswer }) {
  const choices = question.choices || question.options || [];
  if (!choices.length) return null;

  return (
    <div className="border-t-4 border-slate-100 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-black uppercase tracking-wide text-slate-400">Choose after thinking</p>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-700">
          {question.type}
        </span>
      </div>
      <div className="grid gap-2">
        {choices.map((choice, index) => (
          <motion.button
            key={choice}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onAnswer(choice)}
            className="flex items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-left font-black text-slate-700 shadow-[0_4px_0_#e5e7eb] transition hover:border-amber-300 hover:bg-amber-50"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-600 text-sm text-white">
              {String.fromCharCode(65 + index)}
            </span>
            {choice}
          </motion.button>
        ))}
      </div>
    </div>
  );
}
