import { useTutorSession } from "../hooks/useTutorSession";
import { FeedbackToast } from "../components/FeedbackToast";
import { TutorHeader } from "../components/TutorHeader";
import { ProfileSidebar } from "../components/ProfileSidebar";
import { TutorChatPanel } from "../components/TutorChatPanel";
import { ModulesSidebar } from "../components/ModulesSidebar";

export function TutorPage() {
  const session = useTutorSession();

  return (
    <div className="min-h-screen overflow-hidden bg-[#f5f5f0] text-emerald-800">
      <FeedbackToast feedback={session.feedback} />
      <TutorHeader
        hearts={session.hearts}
        xp={session.xp}
        streak={session.streak}
        onReset={session.resetDemo}
      />
      <div className="mx-auto grid max-w-7xl gap-6 p-4 lg:grid-cols-[260px_minmax(680px,900px)_300px] lg:p-6">
        <ProfileSidebar
          topics={session.topics}
          selectedTopic={session.selectedTopic}
          score={session.score}
          difficulty={session.difficulty}
          progress={session.progress}
          completedBadges={session.completedBadges}
        />
        <TutorChatPanel
          messages={session.messages}
          selectedTopic={session.selectedTopic}
          currentQuestion={session.currentQuestion}
          showChoices={session.showChoices}
          input={session.input}
          setInput={session.setInput}
          onSend={session.handleSend}
          onAnswer={session.answerQuestion}
        />
        <ModulesSidebar
          topics={session.topics}
          selectedTopic={session.selectedTopic}
          questionIndex={session.questionIndex}
          onChooseTopic={session.chooseTopic}
          onNodeClick={session.handleNodeClick}
        />
      </div>
    </div>
  );
}
