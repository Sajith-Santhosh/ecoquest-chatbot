import { useTutorSession } from "../hooks/useTutorSession";
import { useChatbotSession } from "../hooks/useChatbotSession";
import { FeedbackToast } from "../components/FeedbackToast";
import { TutorHeader } from "../components/TutorHeader";
import { ProfileSidebar } from "../components/ProfileSidebar";
import { TutorChatPanel } from "../components/TutorChatPanel";
import { ModulesSidebar } from "../components/ModulesSidebar";

const useChatbotApi = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());

export function TutorPage() {
  const localSession = useTutorSession();
  const chatbotSession = useChatbotSession();
  const session = useChatbotApi ? chatbotSession : localSession;

  return (
    <div className="min-h-screen overflow-hidden bg-[#f5f5f0] text-emerald-800">
      <FeedbackToast feedback={session.feedback} />
      <TutorHeader
        hearts={session.hearts}
        xp={session.xp}
        streak={session.streak}
        onReset={session.resetDemo}
        isChatbotMode={useChatbotApi}
      />
      <div className="mx-auto grid max-w-7xl gap-6 p-4 lg:grid-cols-[260px_minmax(680px,900px)_300px] lg:p-6">
        <ProfileSidebar
          topics={session.topics}
          selectedTopic={session.selectedTopic}
          score={session.score}
          difficulty={session.difficulty}
          progress={session.progress}
          completedBadges={session.completedBadges}
          topicState={session.topicState}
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
          isLoading={session.isLoading}
          isChatbotMode={useChatbotApi}
        />
        <ModulesSidebar
          topics={session.topics}
          selectedTopic={session.selectedTopic}
          questionIndex={session.topicState?.current_lesson_index ?? session.questionIndex}
          onChooseTopic={session.chooseTopic}
          onNodeClick={session.handleNodeClick}
          isLoading={session.isLoading}
        />
      </div>
    </div>
  );
}
