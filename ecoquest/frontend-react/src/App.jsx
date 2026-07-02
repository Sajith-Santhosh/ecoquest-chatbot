import { useEffect, useMemo, useRef, useState } from "react";
import { Icon, MessageList, ChatSidebar } from "./components";
import {
  SESSIONS_KEY,
  ACTIVE_KEY,
  TOPIC_CARDS,
  TOPIC_ICON_NAMES,
  freshSession,
  loadSessions,
  deriveTitle,
  fetchAPI,
  apiPost,
  parseLesson,
  formatQuestionText,
  assembleLessonBlock,
  isValidQuizData,
  splitIntoSentences,
} from "./utils";

export default function App() {
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("ecoquest_theme");
    if (saved) return saved === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });

  const [initialData] = useState(() => {
    const loaded = loadSessions();
    const saved = localStorage.getItem(ACTIVE_KEY);
    const activeId = saved && loaded.some((s) => s.id === saved) ? saved : (loaded[0]?.id || null);
    return { sessions: loaded, activeId };
  });

  const [sessions, setSessions] = useState(initialData.sessions);
  const [activeId, setActiveId] = useState(initialData.activeId);

  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const saved = localStorage.getItem("ecoquest_sidebar_open");
    return saved === null ? true : saved === "true";
  });

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Active session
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

  // ── Persist everything ──────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("ecoquest_theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    localStorage.setItem(ACTIVE_KEY, activeId);
  }, [sessions, activeId]);

  useEffect(() => {
    localStorage.setItem("ecoquest_sidebar_open", String(sidebarOpen));
  }, [sidebarOpen]);

  // ── Auto-scroll ─────────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isLoading, activeId]);

  // ── Auto-resize textarea ────────────────────────────────────────────────────
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [inputText]);

  // ── Sticky cursor: refocus input after loading completes ───────────────────
  useEffect(() => {
    if (!isLoading) {
      inputRef.current?.focus();
    }
  }, [isLoading]);

  // ── Session helpers ─────────────────────────────────────────────────────────
  const patchActive = (patch) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== activeId) return s;
        const next = { ...s, ...patch, updatedAt: Date.now() };
        // Auto-sync topicProgress whenever we have a topic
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
    inputRef.current?.focus();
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

  const switchMode = (nextMode) => {
    if (nextMode === mode) return;
    patchActive({
      mode: nextMode,
      awaitingResetChoice: false,
      awaitingHintChoice: false,
      currentQ: nextMode === "conversation" ? null : currentQ,
    });
  };

  // ── Core send logic ─────────────────────────────────────────────────────────
  const sendMessage = async (forcedMessage = null) => {
    const userMessage = (forcedMessage ?? inputText).trim();
    if (!userMessage || isLoading) return;

    if (!forcedMessage) setInputText("");
    setIsLoading(true);

    const newHistory = [...chatHistory, { role: "user", content: userMessage }];
    const userMessageClean = userMessage.toLowerCase();

    patchActive({ chatHistory: newHistory });

    const reply = (content, extra = {}, customTopic = topic) => {
      patchActive({
        chatHistory: [...newHistory, { role: "assistant", content }],
        ...extra,
      });
    };

    try {
      if (mode === "conversation") {
        const conversation = await apiPost("/api/conversation", { user_text: userMessage });
        reply(conversation.reply || "I could not generate a response right now. Please try again.", {
          currentQ: null,
          awaitingResetChoice: false,
          awaitingHintChoice: false,
        });
        setIsLoading(false);
        return;
      }

      // ── PHASE 1: First message only (no topic selected yet) ───────────────────
      // User MUST type: solar, wind, hydro/hydropower, or geothermal
      if (!topic) {
        const topicRegex = /\b(solar|wind|hydro|hydropower|geothermal)\b/i;
        const match = userMessage.match(topicRegex);

        if (!match) {
          reply(
            "I didn't quite catch that. Please tell me which topic you'd like to explore: Solar, Wind, Hydropower, or Geothermal."
          );
          setIsLoading(false);
          return;
        }

        // Normalize the matched topic
        let selectedTopic = match[1].toLowerCase();
        if (selectedTopic === "hydropower") selectedTopic = "hydro";

        // Load the course and generate first question
        try {
          const courseRes = await fetchAPI(`/api/course/${selectedTopic}`);
          const modulesList = courseRes.modules || [];

          const qData = await apiPost("/api/generate-question", {
            topic: selectedTopic,
            module_index: 0,
            lesson_index: 0,
          });

          const currentLessonContent = modulesList[0]?.submodules[0]?.content || "";
          const { lesson, funFact } = parseLesson(currentLessonContent);

          const trackName = selectedTopic.charAt(0).toUpperCase() + selectedTopic.slice(1);
          const introText = `Let's explore ${trackName} energy : Module 1! 🚀`;
          const lessonPart = assembleLessonBlock(lesson, funFact, qData);
          const fullWelcome = `${introText}\n\n${lessonPart}`;

          patchActive({
            topic: selectedTopic,
            moduleIndex: 0,
            lessonIndex: 0,
            currentQ: qData,
            chatHistory: [...newHistory, { role: "assistant", content: fullWelcome }],
            updatedAt: Date.now(),
          });

        } catch (e) {
          reply(`❌ Failed to load topic: ${e.message}`);
        }

        setIsLoading(false);
        return;
      }

      // ── PHASE 2: All messages after topic selection (intent classifier) ──────
      // Hard reset command
      if (userMessageClean === "reset" && topic) {
        patchActive({ moduleIndex: 0, lessonIndex: 0, currentQ: null });
        reply(
          `Progress for ${topic.charAt(0).toUpperCase() + topic.slice(1)} reset! Let's start fresh.`,
          { currentQ: null }
        );
        setIsLoading(false);
        return;
      }

      // Retry command
      if (userMessageClean === "retry" && topic) {
        if (currentQ && currentQ.type !== "error") {
          const qText = formatQuestionText(currentQ);
          reply(`Let's try that again! Here is your active challenge:\n\n${qText}`, { currentQ });
          setIsLoading(false);
          return;
        }

        const qData = await apiPost("/api/generate-question", {
          topic,
          module_index: moduleIndex,
          lesson_index: lessonIndex,
        });
        const qText = formatQuestionText(qData);
        reply(`Let's try that again!\n\n${qText}`, { currentQ: qData });
        setIsLoading(false);
        return;
      }

      // Awaiting reset choice
      if (awaitingResetChoice && topic) {
        let resMessage = "";
        let newModIdx = moduleIndex;
        let newLesIdx = lessonIndex;
        if (userMessageClean.includes("1") || userMessageClean.includes("current")) {
          newLesIdx = 0;
          resMessage = `Restarted Module ${moduleIndex + 1} from scratch! Let's conquer it this time.`;
        } else if (
          userMessageClean.includes("2") ||
          userMessageClean.includes("all over") ||
          userMessageClean.includes("scratch")
        ) {
          newModIdx = 0;
          newLesIdx = 0;
          resMessage = `Reset your entire ${topic.charAt(0).toUpperCase() + topic.slice(1)} track back to the very beginning!`;
        } else {
          reply(
            "Please select a valid option:\nType **1** to restart your current module.\nType **2** to start the entire course from the beginning."
          );
          setIsLoading(false);
          return;
        }

        const courseRes = await fetchAPI(`/api/course/${topic}`);
        const modulesList = courseRes.modules || [];
        const currentLessonContent = modulesList[newModIdx]?.submodules[newLesIdx]?.content || "";
        const { lesson, funFact } = parseLesson(currentLessonContent);

        const qData = await apiPost("/api/generate-question", {
          topic,
          module_index: newModIdx,
          lesson_index: newLesIdx,
        });

        const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
        const introText = `🔄 ${resMessage}\n\nLet's explore ${trackName} energy and module ${newModIdx + 1}! 🚀`;
        const lessonPart = assembleLessonBlock(lesson, funFact, qData);
        const resetReplyText = `${introText}\n\n${lessonPart}`;
        reply(resetReplyText, {
          moduleIndex: newModIdx,
          lessonIndex: newLesIdx,
          currentQ: qData,
          awaitingResetChoice: false,
        });
        setIsLoading(false);
        return;
      }

      // ── Determine intent ──────────────────────────────────────────────────
      const intent = await apiPost("/api/intent", { user_text: userMessage });
      const newTopic = intent.new_topic;

      if (intent.reply && intent.reply.includes("api isnt working")) {
        reply(intent.reply + "\n\n*(Type **retry** to check the connection again!)*");
        setIsLoading(false);
        return;
      }

      // Awaiting hint choice
      if (awaitingHintChoice && topic) {
        const wantsReexplain = /\b(re\s*explain|reexplain|explain|again|detail|details|1)\b/i.test(userMessage);
        const wantsQuestion = /\b(question|challenge|current|back|go back|2)\b/i.test(userMessage);

        if (wantsQuestion) {
          const qText = formatQuestionText(currentQ);
          reply(`Welcome back to the current challenge 🎯\n\n${qText}`, { awaitingHintChoice: false, currentQ });
          setIsLoading(false);
          return;
        }

        if (wantsReexplain) {
          try {
            const hintRes = await apiPost("/api/generate-hint", {
              topic,
              module_index: moduleIndex,
              lesson_index: lessonIndex,
              user_text: `${userMessage} — please explain it differently from the previous explanation.`,
            });

            reply(
              `${hintRes.hint || "I couldn't generate a re-explanation right now."}\n\nNeed another pass, or ready for the challenge?`,
              { awaitingHintChoice: true, currentQ }
            );
          } catch {
            reply("I couldn't generate a re-explanation right now. Please try again in a moment.", { awaitingHintChoice: true, currentQ });
          }
          setIsLoading(false);
          return;
        }

        reply(
          "Please choose one: **Re-explain** or **Go back to current question**.",
          { awaitingHintChoice: true, currentQ }
        );
        setIsLoading(false);
        return;
      }

      
      // ── Hint request ───────────────────────────────────────────────────────
      if (intent.is_hint_request && topic) {
        reply(
          "No worries — we can slow down 🌱\n\nWould you like me to re-explain this lesson, or should we go back to the current challenge?",
          { awaitingHintChoice: true, currentQ }
        );
        setIsLoading(false);
        return;
      }

    
      // ── Reset intent ──────────────────────────────────────────────────────
      if (intent.is_reset_intent && topic) {
        patchActive({ awaitingResetChoice: true });
        reply(
          "I can absolutely help you start fresh! How would you like to handle this? 🤔\n\n" +
            "👉 **Option 1**: Take me back to **Lesson 1 of my current module**.\n" +
            "👉 **Option 2**: Start the **entire course all over again** (Module 1, Lesson 1).\n\n" +
            "*Reply with **1** or **2** to choose your path!*",
          { awaitingResetChoice: true }
        );
        setIsLoading(false);
        return;
      }

      // ── Comparison request ────────────────────────────────────────────────
      if (intent.is_comparison_request) {
        const compRes = await apiPost("/api/compare", { user_text: userMessage });
        
        let comparisonText = "Comparison unavailable.";
        if (compRes && compRes.comparison) {
          comparisonText = typeof compRes.comparison === 'string' 
            ? compRes.comparison 
            : JSON.stringify(compRes.comparison);
        }
        
        // Get the lesson content from the knowledge base
        const courseRes = await fetchAPI(`/api/course/${topic}`);
        const modulesList = courseRes.modules || [];
        const currentLessonContent = modulesList[moduleIndex]?.submodules[lessonIndex]?.content || "";
        const { lesson, funFact } = parseLesson(currentLessonContent);
        
        // Build full lesson block with question
        const qText = formatQuestionText(currentQ);
        const lessonIntro = "Let's get back to where we left off 📚";
        const funFactPart = funFact ? `\n\n💡 **Fun Fact:** ${funFact}` : "";
        const lessonPart = `${lessonIntro}\n\n🧠 **Here is something interesting to learn**\n${lesson}${funFactPart}\n\n${qText}`;
        
        const fullResponse = `${comparisonText}\n\n${lessonPart}`;
        
        reply(fullResponse, { currentQ });
        setIsLoading(false);
        return;
      }
      
      // ── Topic selection ───────────────────────────────────────────────────
      if (intent.is_topic_selection && newTopic) {
        const courseRes = await fetchAPI(`/api/course/${newTopic}`);

        const savedProgress = active.topicProgress?.[newTopic];
        const modIdx = savedProgress?.moduleIndex ?? 0;
        const lesIdx = savedProgress?.lessonIndex ?? 0;
        const isReturning = !!savedProgress;

        const qData = await apiPost("/api/generate-question", {
          topic: newTopic,
          module_index: modIdx,
          lesson_index: lesIdx,
        });

        const currentLessonContent = courseRes.modules[modIdx]?.submodules[lesIdx]?.content || "";
        const { lesson, funFact } = parseLesson(currentLessonContent);

        const trackName = newTopic.charAt(0).toUpperCase() + newTopic.slice(1);
        const introText = isReturning
          ? `Welcome back! Let's explore ${trackName} energy : Module ${modIdx + 1}! 🚀`
          : `Let's explore ${trackName} energy : Module ${modIdx + 1}! 🚀`;
        const lessonPart = assembleLessonBlock(lesson, funFact, qData);
        const fullWelcome = `${introText}\n\n${lessonPart}`;

        patchActive({
          topic: newTopic,
          moduleIndex: modIdx,
          lessonIndex: lesIdx,
          currentQ: qData,
          chatHistory: [...newHistory, { role: "assistant", content: fullWelcome }],
          updatedAt: Date.now(),
        });

        setIsLoading(false);
        return;
      }

      // ── Revision / recap request ──────────────────────────────────────────
      if (intent.is_revision_request) {
        let revisionBlock = "Pick a topic first to see your revision summary!";
        if (topic) {
          try {
            const courseRes = await fetchAPI(`/api/course/${topic}`);
            const mIdx = moduleIndex;
            const lIdx = lessonIndex;
            const currentModuleData = courseRes.modules[mIdx];
            const submodulesCovered = currentModuleData.submodules.slice(0, lIdx + 1);
            const summaryParagraphs = submodulesCovered.map((sub) => {
              const sentences = splitIntoSentences(sub.content);
              const summaryText = sentences.slice(0, 2).join(" ");
              const suffix = /[.!?]$/.test(summaryText) ? "" : ".";
              return `• **${sub.title || "Lesson"}**: ${summaryText}${suffix}`;
            });
            revisionBlock = `📚 **Here is a quick recap of what we've covered in Module ${mIdx + 1} so far:**\n\n${summaryParagraphs.join("\n\n")}`;
          } catch {
            revisionBlock = "*(Unable to build live summary at this moment.)*";
          }
        }
        reply(
          `${intent.reply || "You want to revise? Great idea!"}\n\n${revisionBlock}\n\nLet's keep moving forward! Answer the active challenge question when you are ready.`
        );
        setIsLoading(false);
        return;
      }

      // ── Answer evaluation ─────────────────────────────────────────────────
      if (topic && currentQ) {
        const payload = {
          question: currentQ.question,
          correct_answer: currentQ.correct_answer,
          user_answer: userMessage,
        };
        const evalRes = await apiPost("/api/evaluate-answer", payload);
        const isCorrect = evalRes.is_correct || false;
        let feedbackBody = evalRes.feedback || "";

        if (feedbackBody.includes("taking a quick nap")) {
          feedbackBody +=
            "\n\n*(Your input wasn't evaluated. Type **retry** to load your current question again!)*";
          reply(feedbackBody);
          setIsLoading(false);
          return;
        }

        let nextModIdx = moduleIndex;
        let nextLesIdx = lessonIndex;
        const courseRes = await fetchAPI(`/api/course/${topic}`);
        const modulesList = courseRes.modules || [];

        const currentMod = modulesList[nextModIdx];
        const submodules = currentMod?.submodules || [];
        if (nextLesIdx < submodules.length - 1) {
          nextLesIdx += 1;
        } else {
          nextModIdx += 1;
          nextLesIdx = 0;
        }

        const headerStatus = isCorrect
          ? `🎉 **Correct!** ${feedbackBody}`
          : `${feedbackBody} (Correct answer: \`${currentQ.correct_answer}\`)`;

        if (nextModIdx < modulesList.length) {
          let moduleTransitionText = "";
          if (nextModIdx > moduleIndex) {
            const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
            const starColorName = topic === "wind" ? "Green" : (topic === "solar" ? "Yellow" : (topic === "hydro" ? "Cyan" : "Red"));
            moduleTransitionText = `\n\n🏆 **Module Completed!**\n` +
              `Congratulations, you've finished **Module ${moduleIndex + 1}** of the ${trackName} energy course! 🎉\n` +
              `✨ You earned a **${starColorName} Star** ⭐ for completing it!\n\n` +
              `👉 **Welcome to Module ${nextModIdx + 1}!** Let's keep the momentum going! 🚀`;
          }

          const nextLessonContent = modulesList[nextModIdx]?.submodules[nextLesIdx]?.content || "";
          const { lesson: nextLesson, funFact: nextFunFact } = parseLesson(nextLessonContent);

          const nextQData = await apiPost("/api/generate-question", {
            topic,
            module_index: nextModIdx,
            lesson_index: nextLesIdx,
          });
          if (!isValidQuizData(nextQData) || nextQData.type === "error") {
            reply(
              "Sorry, I couldn't generate the next question right now. Let's try again in a moment."
            );
            setIsLoading(false);
            return;
          }

          const feedbackPart = `${headerStatus}${moduleTransitionText}`;
          const lessonPart = assembleLessonBlock(nextLesson, nextFunFact, nextQData);
          const answerText = `${feedbackPart}\n\n${lessonPart}`;

          patchActive({
            moduleIndex: nextModIdx,
            lessonIndex: nextLesIdx,
            currentQ: nextQData,
            chatHistory: [...newHistory, { role: "assistant", content: answerText }],
            updatedAt: Date.now(),
          });

        } else {
          const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
          const starColorName = topic === "wind" ? "Green" : (topic === "solar" ? "Yellow" : (topic === "hydro" ? "Cyan" : "Red"));
          
          const completionText = `\n\n🏆 **Course Completed!**\n` +
            `Congratulations! You've successfully finished the final module (**Module ${moduleIndex + 1}**) and completed the entire ${trackName} energy track! 🎓🎉\n` +
            `✨ You earned a **${starColorName} Star** ⭐ for completing this module!\n\n` +
            `Type **start from scratch** to choose your restart path!`;
          
          const fullContent = `${headerStatus}${completionText}`;
          
          patchActive({
            moduleIndex: nextModIdx,
            lessonIndex: nextLesIdx,
            currentQ: null,
            chatHistory: [...newHistory, { role: "assistant", content: fullContent }],
            updatedAt: Date.now(),
          });
          
        }

        setIsLoading(false);
        return;
      }

      // ── Fallback (shouldn't reach here if quiz is active) ──────────────────
      reply(
        "I didn't quite catch that. Please answer the quiz question or type a command like reset, retry, or summarize."
      );
      setIsLoading(false);
      return;
    } catch (e) {
      reply(`❌ Connection error: ${e.message}`);
      setIsLoading(false);
    }
    setIsLoading(false);
  };

  // ── Multi-track progress loops ──────────────────────────────────────────────
  const TRACK_COLORS = { solar: "#f59e0b", wind: "#10b981", hydro: "#06b6d4", hydropower: "#06b6d4", geothermal: "#ef4444" };
  const TRACK_LABELS = { solar: "Solar", wind: "Wind", hydro: "Hydro", hydropower: "Hydro", geothermal: "Geo" };
  const TRACK_MODULES_COUNT = { solar: 6, wind: 5, hydro: 5, geothermal: 6 };
  const calcProgress = (mIdx, lIdx) => Math.min(100, ((mIdx * 5 + lIdx + 1) / 15) * 100);

  const trackBars = useMemo(() => {
    const tp = active.topicProgress || {};
    const bars = [];
    const seen = new Set();
    for (const [t, prog] of Object.entries(tp)) {
      const key = t === "hydropower" ? "hydro" : t;
      if (seen.has(key)) continue;
      seen.add(key);
      const isCurrent = t === topic;
      const mIdx = isCurrent ? moduleIndex : prog.moduleIndex;
      const lIdx = isCurrent ? lessonIndex : prog.lessonIndex;
      bars.push({
        topic: t,
        label: TRACK_LABELS[t] || t,
        color: TRACK_COLORS[t] || "var(--accent)",
        pct: mIdx >= (TRACK_MODULES_COUNT[t] || 5) ? 100 : calcProgress(mIdx, lIdx),
        mIdx,
        lIdx,
        isCurrent,
      });
    }
    return bars;
  }, [active.topicProgress, topic, moduleIndex, lessonIndex]);

  const earnedStars = useMemo(() => {
    const stars = [];
    const topics = ["solar", "wind", "hydro", "geothermal"];
    const progress = active?.topicProgress || {};
    
    topics.forEach((t) => {
      const isCurrent = t === topic;
      let mIdx = 0;
      if (isCurrent) {
        mIdx = moduleIndex;
      } else if (progress[t]) {
        mIdx = progress[t].moduleIndex;
      } else if (t === "hydro" && progress["hydropower"]) {
        mIdx = progress["hydropower"].moduleIndex;
      }
      
      const color = TRACK_COLORS[t] || "var(--accent)";
      const maxModules = TRACK_MODULES_COUNT[t] || 5;
      const completedModules = Math.min(mIdx, maxModules);
      
      for (let i = 0; i < completedModules; i++) {
        stars.push({
          topic: t,
          moduleNumber: i + 1,
          color,
        });
      }
    });
    
    return stars;
  }, [active?.topicProgress, topic, moduleIndex]);

  const sidebarProps = {
    sessions,
    activeId,
    darkMode,
    onNewChat: startNewChat,
    onSelectChat: selectChat,
    onDeleteChat: deleteChat,
    onToggleTheme: () => setDarkMode((v) => !v),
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
        <header className="chat-header">
          <div className="chat-header-left">
            {mode === "learn" && topic && (
              <span className="header-topic-icon">
                <Icon name={TOPIC_ICON_NAMES[topic] || "school"} size={20} filled />
              </span>
            )}
            <div>
              <div className="chat-header-title">{deriveTitle(active)}</div>
              <div className="chat-header-sub">
                {mode === "conversation"
                  ? "Conversation mode · Ask anything"
                  : topic
                  ? (moduleIndex >= (TRACK_MODULES_COUNT[topic] || 5)
                      ? `${topic.charAt(0).toUpperCase() + topic.slice(1)} · Track Completed! 🎓`
                      : `${topic.charAt(0).toUpperCase() + topic.slice(1)} · Module ${moduleIndex + 1} · Lesson ${lessonIndex + 1}`)
                  : "Renewable energy learning assistant"}
              </div>
            </div>
          </div>

          <div className="chat-header-center">
            <div className="mode-switch">
              <button
                type="button"
                className={`mode-switch-btn${mode === "learn" ? " active" : ""}`}
                onClick={() => switchMode("learn")}
              >
                Learn
              </button>
              <button
                type="button"
                className={`mode-switch-btn${mode === "conversation" ? " active" : ""}`}
                onClick={() => switchMode("conversation")}
              >
                Conversation
              </button>
            </div>
            {mode === "learn" && (
              <div className="header-stars-badge">
                <Icon name="grade" size={18} className="star-icon-global" filled />
                <span className="star-count-text">{earnedStars.length} {earnedStars.length === 1 ? "Star" : "Stars"}</span>
              </div>
            )}
          </div>

          <div className="chat-header-right">
            {mode === "learn" && trackBars.length > 0 && (
              <div className="multi-track-wrap">
                {trackBars.map((bar) => (
                  <div key={bar.topic} className={`module-track${bar.isCurrent ? " current" : ""}`}>
                    <span className="module-track-topic" style={{ color: bar.color }}>{bar.label}</span>
                    <div className="module-track-bar">
                      <div className="module-track-fill" style={{ width: `${bar.pct}%`, background: bar.color }} />
                    </div>
                    <span className="module-track-label">
                      {bar.pct >= 100 ? "Done" : `M${bar.mIdx + 1}·L${bar.lIdx + 1}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button type="button" onClick={() => setDarkMode((v) => !v)} className="icon-btn mobile-only" aria-label="Toggle theme">
              <Icon name={darkMode ? "light_mode" : "dark_mode"} size={22} />
            </button>
          </div>
        </header>

        <section className="chat-messages">
          <div className="chat-inner">
            {mode === "learn" && !topic && chatHistory.length <= 1 && (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Icon name="energy_savings_leaf" size={40} filled />
                </div>
                <h2 className="empty-state-title">What would you like to learn?</h2>
                <p className="empty-state-bio" style={{ margin: "0.5rem 0 1rem 0", fontSize: "0.95rem", opacity: 0.8, textAlign: "center", maxWidth: "480px" }}>
                  Your friendly AI tutor for renewable energy. Ditch the boring textbooks — let's learn in an interactive, gamified way! ⚡
                </p>
                <p className="empty-state-sub" style={{ marginBottom: "1.5rem" }}>Choose and type a topic below to begin.</p>
                <div className="topic-cards-row">
                  {TOPIC_CARDS.map((item) => (
                    <button type="button" key={item.label} className="topic-card" style={{ "--card-accent": item.accent }} onClick={() => sendMessage(item.label)}>
                      <img src={item.img} alt={item.label} className="topic-card-img" />
                      <span className="topic-card-label">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {mode === "conversation" && chatHistory.length <= 1 && (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Icon name="forum" size={40} filled />
                </div>
                <h2 className="empty-state-title">Conversation mode</h2>
                <p className="empty-state-sub" style={{ marginBottom: "1.5rem" }}>
                  Ask questions about sustainability and renewable energy in this mode.
                </p>
                <div className="topic-cards-row">
                  {TOPIC_CARDS.map((item) => (
                    <button type="button" key={item.label} className="topic-card" style={{ "--card-accent": item.accent }} onClick={() => sendMessage(item.label)}>
                      <img src={item.img} alt={item.label} className="topic-card-img" />
                      <span className="topic-card-label">{item.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

           <MessageList
              activeId={activeId}
              chatHistory={chatHistory.length <= 1 && ((mode === "learn" && !topic) || mode === "conversation") ? [] : chatHistory}
              isLoading={isLoading}
              awaitingHintChoice={awaitingHintChoice}
              currentQ={mode === "conversation" ? null : currentQ}
              onHintChoice={sendMessage}
              onAnswerChoice={sendMessage}
            />
            <div ref={messagesEndRef} />
          </div>
        </section>

        <footer className="composer-wrap">
          <div className="composer-fade" aria-hidden="true" />
          <div className="composer-inner">
            <div className={`composer${isLoading ? " disabled" : ""}`}>
              <textarea
                ref={inputRef}
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder={
                  mode === "conversation"
                    ? "Ask anything..."
                    : topic
                    ? "Type your reply..."
                    : "Try Solar, Wind, Hydro, or Geothermal..."
                }
                className="composer-input"
                disabled={isLoading}
              />
              <button type="button" onClick={() => sendMessage()} disabled={isLoading || !inputText.trim()} className="send-btn" aria-label="Send message">
                <Icon name="arrow_upward" size={20} />
              </button>
            </div>
            <p className="composer-hint">
              <Icon name="keyboard_return" size={14} /> Enter to send · Shift+Enter for new line · Progress saves automatically
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
