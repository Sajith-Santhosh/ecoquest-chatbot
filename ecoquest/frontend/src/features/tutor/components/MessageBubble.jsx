import { motion } from "framer-motion";

function UserAvatar() {
  return (
    <span className="text-lg">👤</span>
  );
}

export function MessageBubble({ message }) {
  const isBot = message.role === "bot";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8 }}
      className={`flex gap-3 ${isBot ? "justify-start" : "justify-end"}`}
    >
      {isBot && (
        <motion.div
          animate={{ rotate: [0, -5, 5, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 4 }}
          className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-3xl bg-emerald-600 text-xl shadow-[0_5px_0_#f59e0b]"
        >
          🌱
        </motion.div>
      )}
      <div
        className={`max-w-[82%] whitespace-pre-line rounded-[1.6rem] px-5 py-4 text-sm font-medium leading-relaxed shadow-sm ${
          isBot
            ? "rounded-tl-md border-2 border-slate-200 bg-white text-emerald-900 shadow-[0_4px_0_#e5e7eb]"
            : "rounded-tr-md bg-emerald-600 text-white shadow-[0_4px_0_#f59e0b]"
        }`}
      >
        {message.text}
      </div>
      {!isBot && (
        <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-3xl bg-amber-100 text-emerald-800 shadow-[0_4px_0_#f59e0b]">
          <UserAvatar />
        </div>
      )}
    </motion.div>
  );
}
