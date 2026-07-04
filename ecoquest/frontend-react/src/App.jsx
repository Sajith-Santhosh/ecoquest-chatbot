import { useMemo } from "react";
import { Icon } from "./components/Icon";
import { ChatSidebar } from "./components/ChatSidebar";
import { ChatHeader } from "./components/ChatHeader";
import { ChatMessages } from "./components/ChatMessages";
import { ChatComposer } from "./components/ChatComposer";
import { useTheme } from "./hooks/useTheme";
import { useSessionManager } from "./hooks/useSessionManager";
import { computeTrackBars, computeEarnedStars } from "./utils/progressUtils";
import { useComposer } from "./hooks/useComposer";
import { useSendMessage } from "./hooks/useSendMessage";
import { useAutoScroll } from "./hooks/useAutoScroll";

export default function App() {
  const { darkMode, toggleTheme } = useTheme();
  const {
    sessions, activeId, sidebarOpen, setSidebarOpen,
    active, chatHistory, mode, topic, moduleIndex, lessonIndex,
    currentQ, awaitingResetChoice, awaitingHintChoice,
    patchActive, startNewChat, selectChat, deleteChat, switchMode,
  } = useSessionManager();

  const { inputText, setInputText, isLoading, sendMessage } = useSendMessage({
    topic,
    mode,
    moduleIndex,
    lessonIndex,
    currentQ,
    awaitingResetChoice,
    awaitingHintChoice,
    chatHistory,
    activeId,
    active,
    patchActive,
  });
  const { inputRef } = useComposer(isLoading, inputText);
  const { messagesEndRef } = useAutoScroll(chatHistory, isLoading, activeId);
  const trackBars = useMemo(
    () => computeTrackBars(active.topicProgress, topic, moduleIndex, lessonIndex),
    [active.topicProgress, topic, moduleIndex, lessonIndex]
  );

  const earnedStars = useMemo(
    () => computeEarnedStars(active.topicProgress, topic, moduleIndex),
    [active.topicProgress, topic, moduleIndex]
  );

  const sidebarProps = {
    sessions,
    activeId,
    darkMode,
    onNewChat: startNewChat,
    onSelectChat: selectChat,
    onDeleteChat: deleteChat,
    onToggleTheme: () => toggleTheme(),
    onClose: () => setSidebarOpen(false),
  };

  return (
    <div className={`app-shell${sidebarOpen ? "" : " sidebar-closed"}`}>
      <ChatSidebar className="desktop-sidebar" {...sidebarProps} />

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}
      {sidebarOpen && (
        <div className="sidebar-mobile">
          <ChatSidebar {...sidebarProps} />
        </div>
      )}

      {!sidebarOpen && (
        <button type="button" className="sidebar-reopen-btn" onClick={() => setSidebarOpen(true)} aria-label="Open sidebar">
          <Icon name="left_panel_open" size={20} />
        </button>
      )}

      <div className="chat-main">
        <ChatHeader
          active={active}
          topic={topic}
          mode={mode}
          moduleIndex={moduleIndex}
          lessonIndex={lessonIndex}
          darkMode={darkMode}
          trackBars={trackBars}
          earnedStars={earnedStars}
          onToggleTheme={toggleTheme}
          onSwitchMode={switchMode}
        />

        <ChatMessages
          mode={mode}
          topic={topic}
          chatHistory={chatHistory}
          isLoading={isLoading}
          activeId={activeId}
          currentQ={currentQ}
          awaitingHintChoice={awaitingHintChoice}
          onSendMessage={sendMessage}
          messagesEndRef={messagesEndRef}
        />

        <ChatComposer
          isLoading={isLoading}
          inputText={inputText}
          inputRef={inputRef}
          mode={mode}
          topic={topic}
          onInputChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage();
            }
          }}
          onSend={sendMessage}
        />
      </div>
    </div>
  );
}
