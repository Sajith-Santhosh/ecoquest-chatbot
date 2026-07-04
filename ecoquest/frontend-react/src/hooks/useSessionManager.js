import { useState, useEffect, useMemo } from "react";
import {
  SESSIONS_KEY,
  ACTIVE_KEY,
  freshSession,
  loadSessions,
  deriveTitle,
  fetchAPI,
  parseLesson,
  splitIntoSentences,
  formatQuestionText,
  getFactIntro,
  getQuestionIntro,
} from "../utils";

export function useSessionManager() {
  const [initialData] = useState(() => {
    const loaded = loadSessions();
    const saved = localStorage.getItem(ACTIVE_KEY);
    const activeId = saved && loaded.some((s) => s.id === saved) ? saved : (loaded[0]?.id || null);
    return { sessions: loaded, activeId };
  });

  const [sessions, setSessions] = useState(initialData.sessions);
  const [activeId, setActiveId] = useState(initialData.activeId);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem("ecoquest_sidebar_open");
    return saved === null ? true : saved === "true";
  });

  useEffect(() => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    localStorage.setItem(ACTIVE_KEY, activeId);
  }, [sessions, activeId]);

  useEffect(() => {
    localStorage.setItem("ecoquest_sidebar_open", String(sidebarOpen));
  }, [sidebarOpen]);

  const active = useMemo(
    () => sessions.find((s) => s.id === activeId) || sessions[0],
    [sessions, activeId]
  );

  const {
    chatHistory,
    mode = "learn",
    topic,
    moduleIndex,
    lessonIndex,
    currentQ,
    awaitingResetChoice,
    awaitingHintChoice,
  } = active;

  const patchActive = (patch) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeId) return s;
        const next = { ...s, ...patch, updatedAt: Date.now() };
        if (next.topic) {
          next.topicProgress = {
            ...(s.topicProgress || {}),
            ...(next.topicProgress || {}),
            [next.topic]: {
              moduleIndex: next.moduleIndex,
              lessonIndex: next.lessonIndex,
            },
          };
        }
        next.title = deriveTitle(next);
        return next;
      })
    );
  };

  const startNewChat = () => {
    const created = freshSession();
    setSessions((prev) => [created, ...prev]);
    setActiveId(created.id);
    setSidebarOpen(false);
  };

  const selectChat = (id) => {
    setActiveId(id);
    if (window.innerWidth <= 768) setSidebarOpen(false);
  };

  const deleteChat = (id) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      if (!filtered.length) {
        const created = freshSession();
        setActiveId(created.id);
        return [created];
      }
      if (id === activeId) setActiveId(filtered[0].id);
      return filtered;
    });
  };

  const switchMode = async (nextMode) => {
    if (!topic) return;
    if (nextMode === mode) return;

    if (nextMode === "learn" && mode === "conversation" && topic) {
      try {
        const courseRes = await fetchAPI(`/api/course/${topic}`);
        const modulesList = courseRes.modules || [];

        if (moduleIndex >= modulesList.length) {
          const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
          const completionMsg = `Welcome back! You have successfully completed the entire ${trackName} energy track! 🎓🎉\n\nType **start from scratch** to choose your restart path!`;
          patchActive({
            mode: nextMode,
            awaitingResetChoice: false,
            awaitingHintChoice: false,
            chatHistory: [...chatHistory, { role: "assistant", content: completionMsg }],
          });
          return;
        }

        const currentModule = modulesList[moduleIndex];
        const currentLesson = currentModule?.submodules?.[lessonIndex];
        const currentLessonContent = currentLesson?.content || "";
        const { lesson } = parseLesson(currentLessonContent);

        const facts = [];
        modulesList.forEach((m, mIdx) => {
          (m.submodules || []).forEach((sub, sIdx) => {
            if (mIdx === moduleIndex && sIdx === lessonIndex) return;
            const { funFact } = parseLesson(sub.content);
            if (funFact) {
              facts.push(funFact);
            } else {
              const sentences = splitIntoSentences(sub.content);
              if (sentences.length > 0) {
                facts.push(sentences[sentences.length - 1]);
              }
            }
          });
        });

        let randomFact = "";
        if (facts.length > 0) {
          randomFact = facts[Math.floor(Math.random() * facts.length)];
        } else {
          const { funFact } = parseLesson(currentLessonContent);
          randomFact = funFact || "Renewable energy is key to protecting our environment.";
        }

        const intro = "Welcome back! Let's get back to where we left off 📚";
        const factIntro = getFactIntro();
        const qIntroText = currentQ ? getQuestionIntro(currentQ.type) : "";
        const qText = currentQ ? formatQuestionText(currentQ) : "";

        const fullMessage = `${intro}\n\n${lesson}\n\n${factIntro} ${randomFact}${qText ? `\n\n${qIntroText}\n${qText}` : ""}`;

        patchActive({
          mode: nextMode,
          awaitingResetChoice: false,
          awaitingHintChoice: false,
          chatHistory: [...chatHistory, { role: "assistant", content: fullMessage }],
        });
      } catch (e) {
        console.error("Failed to switch to learn mode:", e);
        patchActive({
          mode: nextMode,
          awaitingResetChoice: false,
          awaitingHintChoice: false,
        });
      }
    } else {
      if (nextMode === "conversation" && mode === "learn") {
        const welcomeMessage = "Welcome to conversation mode! Here you can ask anything about renewable energy methods in general, but within a renewable energy context, so ask away! 💬";
        patchActive({
          mode: nextMode,
          awaitingResetChoice: false,
          awaitingHintChoice: false,
          chatHistory: [...chatHistory, { role: "assistant", content: welcomeMessage }],
        });
      } else {
        patchActive({
          mode: nextMode,
          awaitingResetChoice: false,
          awaitingHintChoice: false,
        });
      }
    }
  };

  return {
    sessions,
    activeId,
    sidebarOpen,
    setSidebarOpen,
    active,
    chatHistory,
    mode,
    topic,
    moduleIndex,
    lessonIndex,
    currentQ,
    awaitingResetChoice,
    awaitingHintChoice,
    patchActive,
    startNewChat,
    selectChat,
    deleteChat,
    switchMode,
  };
}