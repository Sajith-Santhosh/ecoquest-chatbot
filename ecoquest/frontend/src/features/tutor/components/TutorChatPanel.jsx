import { AnimatePresence } from "framer-motion";
import {
  Send,
  Home,
  HelpCircle,
  Brain,
  GraduationCap
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { appConfig } from "@/config/app";
import { quickActions } from "../constants/quickActions";
import { MessageBubble } from "./MessageBubble";
import { QuestionChoices } from "./QuestionChoices";

export function TutorChatPanel({
  messages,
  selectedTopic,
  currentQuestion,
  showChoices,
  input,
  setInput,
  onSend,
  onAnswer,
  isLoading,
  isChatbotMode
}) {
  return (
    <main className="flex min-h-[760px] flex-col overflow-hidden rounded-[2.2rem] border-4 border-emerald-600 bg-white shadow-[0_12px_0_#047857] ring-4 ring-amber-100">
      <div className="border-b-4 border-slate-100 bg-gradient-to-r from-emerald-700 to-green-600 p-4 text-white">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-3xl shadow-[0_4px_0_#f59e0b]">
              {selectedTopic?.mascot || "🌱"}
            </div>
            <div>
              <h2 className="font-black">{appConfig.tutorName} Tutor</h2>
              <p className="text-xs font-bold text-white/80">
                {isChatbotMode ? "LLM questions · live progress" : "guided questions hints and reflection"}
              </p>
            </div>
          </div>
          <Home size={21} />
        </div>
      </div>

      <div className="border-b-2 border-slate-100 bg-amber-50 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
            <HelpCircle className="text-amber-600" size={20} />
            <p className="text-xs font-black text-slate-700">Hints before answers</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
            <Brain className="text-emerald-800" size={20} />
            <p className="text-xs font-black text-slate-700">Reason step by step</p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
            <GraduationCap className="text-emerald-800" size={20} />
            <p className="text-xs font-black text-slate-700">Explain after attempt</p>
          </div>
        </div>
      </div>

      <div className="relative flex-1 space-y-4 overflow-y-auto bg-slate-50 p-4">
        {isLoading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/60">
            <p className="rounded-full bg-emerald-600 px-4 py-2 text-sm font-black text-white">Questy is thinking...</p>
          </div>
        )}
        <AnimatePresence>
          {messages.map((message, index) => (
            <MessageBubble
              key={`${message.role}-${index}-${message.text.slice(0, 8)}`}
              message={message}
            />
          ))}
        </AnimatePresence>
      </div>

      {showChoices && (
        <QuestionChoices question={currentQuestion} onAnswer={onAnswer} />
      )}

      <div className="border-t-4 border-slate-100 bg-white p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {quickActions.map((action) => (
            <button
              key={action}
              onClick={() => onSend(action)}
              className="rounded-full border-2 border-slate-300 bg-white px-3 py-1 text-xs font-black text-emerald-800 transition hover:bg-amber-50"
            >
              {action}
            </button>
          ))}
        </div>
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !isLoading && onSend()}
            placeholder="Type your thinking not just the answer"
            className="min-w-0 flex-1 rounded-2xl border-2 border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold outline-none ring-amber-200 transition placeholder:text-slate-400 focus:border-amber-400 focus:ring-4"
          />
          <Button
            onClick={() => onSend()}
            disabled={isLoading}
            className="rounded-2xl bg-emerald-600 px-5 font-black text-white shadow-[0_5px_0_#f59e0b] hover:bg-emerald-800 active:translate-y-1 active:shadow-none"
          >
            <Send size={17} />
          </Button>
        </div>
      </div>
    </main>
  );
}
