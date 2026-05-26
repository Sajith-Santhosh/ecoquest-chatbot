import {
  Target,
  Lightbulb,
  MessageCircle
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { TopicCard } from "./TopicCard";
import { LessonPath } from "./LessonPath";

export function ModulesSidebar({
  topics,
  selectedTopic,
  questionIndex,
  onChooseTopic,
  onNodeClick,
  isLoading
}) {
  return (
    <aside className="space-y-5">
      <section className="rounded-[2rem] border-4 border-emerald-600 bg-white p-5 shadow-[0_8px_0_#047857]">
        <div className="mb-4">
          <p className="text-xs font-black uppercase tracking-wide text-amber-600">choose path</p>
          <h2 className="text-xl font-black text-emerald-800">Energy modules</h2>
          <p className="mt-1 text-xs font-bold text-slate-400">pick a topic and Questy guides the lesson</p>
        </div>
        <div className="grid gap-3">
          {topics.map((topic) => (
            <TopicCard
              key={topic.id}
              topic={topic}
              onPick={isLoading ? () => {} : onChooseTopic}
              active={selectedTopic?.id === topic.id}
            />
          ))}
        </div>
      </section>

      <LessonPath
        selectedTopic={selectedTopic}
        questionIndex={questionIndex}
        onNodeClick={onNodeClick}
      />

      <section className="grid gap-3">
        <Card className="border-4 border-slate-100 bg-white shadow-[0_6px_0_#e5e7eb]">
          <CardContent className="flex items-center gap-3 p-4">
            <Target className="text-emerald-800" size={26} />
            <div>
              <p className="font-black">Guided learning</p>
              <p className="text-xs font-bold text-slate-400">questions before direct answers</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-4 border-yellow-100 bg-white shadow-[0_6px_0_#fef3c7]">
          <CardContent className="flex items-center gap-3 p-4">
            <Lightbulb className="text-yellow-500" size={26} />
            <div>
              <p className="font-black">Hints first</p>
              <p className="text-xs font-bold text-slate-400">support before attempt</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-4 border-sky-100 bg-white shadow-[0_6px_0_#dbeafe]">
          <CardContent className="flex items-center gap-3 p-4">
            <MessageCircle className="text-sky-500" size={26} />
            <div>
              <p className="font-black">Reflect after</p>
              <p className="text-xs font-bold text-slate-400">explain your reasoning</p>
            </div>
          </CardContent>
        </Card>
      </section>
    </aside>
  );
}
