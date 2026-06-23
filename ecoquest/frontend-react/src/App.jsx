import { useEffect, useMemo, useRef, useState } from "react";

// ─── API URL Resolution (from old app) ───────────────────────────────────────
const getApiUrl = () => {
  const hostname = window.location.hostname;
  if (hostname.includes("github.dev") || hostname.includes("app.github.dev")) {
    return `https://${hostname.replace("-5173", "-8000")}`;
  }
  return import.meta.env.VITE_API_URL || "http://localhost:8000";
};

const API_URL = getApiUrl();

const fetchAPI = async (endpoint, method = "GET", data = null) => {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (data) options.body = JSON.stringify(data);
  const res = await fetch(`${API_URL}${endpoint}`, options);
  if (!res.ok) throw new Error(`Backend connection failed: ${res.statusText}`);
  return res.json();
};

const apiPost = (endpoint, data) => fetchAPI(endpoint, "POST", data);

const VALID_QUIZ_TYPES = new Set([
  "multiple_choice",
  "true_false",
  "fill_in_blank",
  "one_word",
  "error",
]);

const isValidQuizData = (data) => {
  return (
    data &&
    typeof data === "object" &&
    typeof data.type === "string" &&
    VALID_QUIZ_TYPES.has(data.type) &&
    typeof data.question === "string" &&
    typeof data.correct_answer === "string" &&
    Array.isArray(data.options)
  );
};

const splitIntoSentences = (text) => {
  return String(text)
    .replace(/—/g, ".")
    .split(".")
    .map((s) => s.trim())
    .filter(Boolean);
};

const extractShortenedFact = (content) => {
  const sentences = splitIntoSentences(content);
  return sentences.length > 0 ? sentences.slice(0, 2).join(". ") + "." : "";
};

const parseLesson = (content) => {
  const sentences = splitIntoSentences(content);
  const lesson = sentences.slice(0, 2).join(". ") + (sentences.length > 0 ? "." : "");
  const funFact = sentences.length > 2 ? sentences[2] + "." : "";
  return { lesson, funFact };
};

const getRandomLessonIntro = () => {
  const intros = [
    "Let’s learn something new ⚡",
    "Let’s explore this idea 🌱",
    "Time for a quick concept 🚀",
    "Let's check out a cool concept 🌍",
    "Here is something interesting to learn 🧠",
    "Ready for a quick insight? ⚡",
  ];
  return intros[Math.floor(Math.random() * intros.length)];
};

const getQuestionIntro = (qType) => {
  if (qType === "true_false") {
    return "True or False? 🤔";
  }
  if (qType === "multiple_choice") {
    return "Pick the correct option 🎯";
  }
  if (qType === "fill_in_blank") {
    const intros = ["Fill in the blank 🧠", "Complete this 🔍"];
    return intros[Math.floor(Math.random() * intros.length)];
  }
  const intros = [
    "Let’s see how you do 👀",
    "Quick check for you ⚡",
    "Try this one 🌟",
  ];
  return intros[Math.floor(Math.random() * intros.length)];
};

const formatQuestionText = (qData) => {
  if (!qData || typeof qData.question !== "string") return "";

  let text = qData.question;
  if (Array.isArray(qData.options) && qData.options.length > 0) {
    text += "\n\n" + qData.options.join("\n");
  }

  if (qData.type === "error" || text.includes("taking a quick nap")) {
    text += "\n\n*(Type **retry** to attempt generating this question again!)*";
  }

  return text;
};

const assembleLessonBlock = (lessonContent, funFactContent, qData) => {
  const intro = getRandomLessonIntro();
  const funFactPart = funFactContent ? `\n\n💡 **Fun Fact:** ${funFactContent}` : "";
  const qIntro = getQuestionIntro(qData?.type);
  const qText = formatQuestionText(qData);
  
  return `${intro}\n\n${lessonContent}${funFactPart}\n\n${qIntro}\n${qText}`;
};

// ─── Playful helpers (from old app) ──────────────────────────────────────────
const getPlayfulTransition = () => {
  const transitions = [
    "Let's keep the momentum going! 🚀 Here is your next one:",
    "Ready for another challenge? 👀 Let's see how you do with this:",
    "Now let's change gears a bit. 🔥 What do you think about this:",
    "Let's see if you can nail this one! 🧠",
    "Moving forward! ⚡ Let's see:",
  ];
  return transitions[Math.floor(Math.random() * transitions.length)];
};

const getFactIntro = () => {
  const intros = [
    "💡 Did you know?",
    "🧠 Fun fact:",
    "🌍 Here is an interesting detail:",
    "⚡ Quick insight:",
    "🔍 Something to think about:",
  ];
  return intros[Math.floor(Math.random() * intros.length)];
};

const getCorrectHeader = () => {
  const headers = [
    "🎉 **Correct!**",
    "🎉 **Nailed it!**",
    "🎉 **Spot on!**",
    "🎉 **You got it!**",
  ];
  return headers[Math.floor(Math.random() * headers.length)];
};

// ─── Session / localStorage helpers (from new app) ───────────────────────────
const SESSIONS_KEY = "ecoquest_sessions";
const ACTIVE_KEY = "ecoquest_active_chat";

const uuid = () =>
  window.crypto?.randomUUID?.() ||
  `chat-${Math.random().toString(36).slice(2)}-${Date.now()}`;

const STARTER_MESSAGE =
  "Hey there! I'm EcoQuest 🌱\n\n" +
  "I make learning about renewable energy fun through interactive questions, mini challenges, and quick games.\n\n" +
  "So, what renewable energy source would you like to explore today?\n\n" +
  "☀️ **Solar Energy**\n🌬️ **Wind Energy**\n💧 **Hydropower**\n🌋 **Geothermal Energy**";

const TOPIC_CARDS = [
  {
    label: "Solar",
    img: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&q=80",
    accent: "#f59e0b",
  },
  {
    label: "Wind",
    img: "https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=400&q=80",
    accent: "#3b82f6",
  },
  {
    label: "Hydro",
    img: "https://images.unsplash.com/photo-1606050309588-741702cceb9b?w=400&q=80",
    accent: "#06b6d4",
  },
  {
    label: "Geothermal",
    img: "https://plus.unsplash.com/premium_photo-1661963749842-8c69a3f99987?w=400&q=80",
    accent: "#ef4444",
  },
];

function freshSession() {
  return {
    id: uuid(),
    title: "New chat",
    topic: null,
    currentQ: null,
    moduleIndex: 0,
    lessonIndex: 0,
    awaitingResetChoice: false,
    topicProgress: {},
    chatHistory: [{ role: "assistant", content: STARTER_MESSAGE }],
    updatedAt: Date.now(),
    createdAt: Date.now(),
  };
}

function loadSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [freshSession()];
    const parsed = JSON.parse(raw);
    return parsed.length ? parsed : [freshSession()];
  } catch {
    return [freshSession()];
  }
}

function deriveTitle(session) {
  if (session.topic) {
    const label = session.topic.charAt(0).toUpperCase() + session.topic.slice(1);
    return `${label} · Module ${session.moduleIndex + 1}`;
  }
  const firstUser = session.chatHistory.find((m) => m.role === "user");
  if (firstUser)
    return firstUser.content.slice(0, 42) + (firstUser.content.length > 42 ? "…" : "");
  return "New chat";
}

function getSessionIcon(session) {
  if (session.topic && TOPIC_ICON_NAMES[session.topic])
    return TOPIC_ICON_NAMES[session.topic];
  return "chat_bubble_outline";
}

function formatRelativeTime(ts) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// ─── UI constants (from new app) ─────────────────────────────────────────────
const TOPIC_ICON_NAMES = {
  solar: "wb_sunny",
  wind: "air",
  hydro: "water_drop",
  hydropower: "water_drop",
  geothermal: "volcano",
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function Icon({ name, size = 20, filled = false, className = "" }) {
  return (
    <span
      className={`material-symbols-rounded ${className}`}
      style={{
        fontSize: size,
        fontVariationSettings: filled ? "'FILL' 1" : "'FILL' 0",
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

function MessageContent({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**"))
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("*") && part.endsWith("*"))
          return <em key={idx}>{part.slice(1, -1)}</em>;
        if (part.startsWith("`") && part.endsWith("`"))
          return <code key={idx}>{part.slice(1, -1)}</code>;
        return (
          <span key={idx} className="whitespace-pre-wrap">
            {part}
          </span>
        );
      })}
    </>
  );
}

function ChatSidebar({
  className = "",
  sessions,
  activeId,
  darkMode,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onToggleTheme,
  onClose,
}) {
  return (
    <aside className={`chat-sidebar ${className}`.trim()}>
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon">
            <Icon name="energy_savings_leaf" size={22} filled />
          </span>
          <span className="sidebar-brand-name">EcoQuest</span>
        </div>
        {onClose && (
          <button
            type="button"
            className="icon-btn sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <Icon name="left_panel_close" size={20} />
          </button>
        )}
      </div>

      <button type="button" className="new-chat-btn" onClick={onNewChat}>
        <Icon name="add" size={20} />
        New chat
      </button>

      <div className="chat-list-section">
        <p className="chat-list-label">Recent</p>
        <div className="chat-list">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`chat-list-item-wrap${session.id === activeId ? " active" : ""}`}
            >
              <button
                type="button"
                className="chat-list-item"
                onClick={() => onSelectChat(session.id)}
              >
                <span className="chat-list-icon">
                  <Icon name={getSessionIcon(session)} size={18} />
                </span>
                <span className="chat-list-text">
                  <span className="chat-list-title">{deriveTitle(session)}</span>
                  <span className="chat-list-time">
                    {formatRelativeTime(session.updatedAt)}
                  </span>
                </span>
              </button>
              {sessions.length > 1 && (
                <button
                  type="button"
                  className="chat-delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(session.id);
                  }}
                  aria-label="Delete chat"
                >
                  <Icon name="delete_outline" size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-bottom">
        <button
          type="button"
          className="sidebar-settings-btn"
          onClick={onToggleTheme}
        >
          <Icon name={darkMode ? "light_mode" : "dark_mode"} size={20} />
          <span>{darkMode ? "Light mode" : "Dark mode"}</span>
        </button>
      </div>
    </aside>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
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

  // Read participant ID from URL once on mount
  const [pid] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("pid") || null;
  });

  // Fire-and-forget log to backend
  const logMessage = (role, content, customTopic = active.topic) => {
    apiPost("/api/log", {
      pid,
      session_id: active.id,
      topic: customTopic || null,
      role,
      content,
    }).catch((error) => {
      console.error("Chat log save failed:", error);
    });
  };

  // Active session
  const active = useMemo(
    () => sessions.find((s) => s.id === activeId) || sessions[0],
    [sessions, activeId]
  );

  const { chatHistory, topic, moduleIndex, lessonIndex, currentQ, awaitingResetChoice } =
    active;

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

  // ── Core send logic (old app logic, new UI wiring) ──────────────────────────
  const sendMessage = async (forcedMessage = null) => {
    const userMessage = (forcedMessage ?? inputText).trim();
    if (!userMessage || isLoading) return;

    if (!forcedMessage) setInputText("");
    setIsLoading(true);

    const newHistory = [...chatHistory, { role: "user", content: userMessage }];
    const userMessageClean = userMessage.toLowerCase();

    // Optimistically append user message
    patchActive({ chatHistory: newHistory });

    // Immediately log the user message
    logMessage("user", userMessage);

    const reply = (content, extra = {}, customTopic = topic) => {
      patchActive({
        chatHistory: [...newHistory, { role: "assistant", content }],
        ...extra,
      });
      logMessage("assistant", content, customTopic);
    };

    try {
      // ── Hard reset command ────────────────────────────────────────────────
      if (userMessageClean === "reset" && topic) {
        patchActive({ moduleIndex: 0, lessonIndex: 0, currentQ: null });
        reply(
          `Progress for ${topic.charAt(0).toUpperCase() + topic.slice(1)} reset! Let's start fresh.`,
          { currentQ: null }
        );
        setIsLoading(false);
        return;
      }

      // ── Retry command ─────────────────────────────────────────────────────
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

      // ── Awaiting reset choice ─────────────────────────────────────────────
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

      // ── Topic selection ───────────────────────────────────────────────────
      if (intent.is_topic_selection && newTopic) {
        const courseRes = await fetchAPI(`/api/course/${newTopic}`);

        // Restore saved progress if the user has been to this topic before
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
        
        // Log the assistant reply with the new topic context
        logMessage("assistant", fullWelcome, newTopic);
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
              return `• **${sub.title || "Lesson"}**: ${sentences.slice(0, 2).join(" ")}.`;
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
          if (isCorrect && nextModIdx > moduleIndex) {
            moduleTransitionText = `\n\nLet's start with Module ${nextModIdx + 1}! 🎉`;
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
          
          logMessage("assistant", answerText);
        } else {
          reply(
            `${headerStatus}\n\n🏆 **Course Complete!** You've finished the entire ${topic} track.\n\nType **start from scratch** to choose your restart path!`,
            { currentQ: null }
          );
        }

        setIsLoading(false);
        return;
      }

      // ── Fallback ──────────────────────────────────────────────────────────
      reply(
        "I didn't quite catch that. Please tell me which topic you'd like to explore: Solar, Wind, Hydropower, or Geothermal."
      );
      setIsLoading(false);
      return;
    } catch (e) {
      reply(`❌ Connection error: ${e.message}`);
      setIsLoading(false);
    }

    setIsLoading(false);
    // Focus will be restored by the isLoading useEffect
  };

  // ── Multi-track progress bars ───────────────────────────────────────────────
  const TRACK_COLORS = {
    solar: "#f59e0b",
    wind: "#3b82f6",
    hydro: "#06b6d4",
    hydropower: "#06b6d4",
    geothermal: "#ef4444",
  };
  const TRACK_LABELS = {
    solar: "Solar",
    wind: "Wind",
    hydro: "Hydro",
    hydropower: "Hydro",
    geothermal: "Geo",
  };
  const calcProgress = (mIdx, lIdx) =>
    Math.min(100, ((mIdx * 5 + lIdx + 1) / 15) * 100);

  const trackBars = useMemo(() => {
    const tp = active.topicProgress || {};
    // Build list from topicProgress, using live values for the current topic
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
        pct: calcProgress(mIdx, lIdx),
        mIdx,
        lIdx,
        isCurrent,
      });
    }
    return bars;
  }, [active.topicProgress, topic, moduleIndex, lessonIndex]);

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

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className={`app-shell${sidebarOpen ? "" : " sidebar-closed"}`}>
      {/* Desktop Sidebar */}
      <ChatSidebar className="desktop-sidebar" {...sidebarProps} />

      {/* Mobile Sidebar overlay */}
      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}
      {sidebarOpen && (
        <div className="sidebar-mobile">
          <ChatSidebar {...sidebarProps} />
        </div>
      )}

      {/* Sidebar re-open button */}
      {!sidebarOpen && (
        <button
          type="button"
          className="sidebar-reopen-btn"
          onClick={() => setSidebarOpen(true)}
          aria-label="Open sidebar"
        >
          <Icon name="left_panel_open" size={20} />
        </button>
      )}

      {/* Main chat area */}
      <div className="chat-main">
        {/* Header */}
        <header className="chat-header">
          <div className="chat-header-left">
            {topic && (
              <span className="header-topic-icon">
                <Icon
                  name={TOPIC_ICON_NAMES[topic] || "school"}
                  size={20}
                  filled
                />
              </span>
            )}
            <div>
              <div className="chat-header-title">{deriveTitle(active)}</div>
              <div className="chat-header-sub">
                {topic
                  ? `${topic.charAt(0).toUpperCase() + topic.slice(1)} · Module ${moduleIndex + 1} · Lesson ${lessonIndex + 1}`
                  : "Renewable energy learning assistant"}
              </div>
            </div>
          </div>
          <div className="chat-header-right">
            {trackBars.length > 0 && (
              <div className="multi-track-wrap">
                {trackBars.map((bar) => (
                  <div
                    key={bar.topic}
                    className={`module-track${bar.isCurrent ? " current" : ""}`}
                  >
                    <span
                      className="module-track-topic"
                      style={{ color: bar.color }}
                    >
                      {bar.label}
                    </span>
                    <div className="module-track-bar">
                      <div
                        className="module-track-fill"
                        style={{ width: `${bar.pct}%`, background: bar.color }}
                      />
                    </div>
                    <span className="module-track-label">
                      M{bar.mIdx + 1}·L{bar.lIdx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={() => setDarkMode((v) => !v)}
              className="icon-btn mobile-only"
              aria-label="Toggle theme"
            >
              <Icon name={darkMode ? "light_mode" : "dark_mode"} size={22} />
            </button>
          </div>
        </header>

        {/* Messages */}
        <section className="chat-messages">
          <div className="chat-inner">
            {/* Empty state */}
            {!topic && chatHistory.length <= 1 && (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Icon name="energy_savings_leaf" size={40} filled />
                </div>
                <h2 className="empty-state-title">What would you like to learn?</h2>
                <p className="empty-state-bio" style={{ margin: "0.5rem 0 1rem 0", fontSize: "0.95rem", opacity: 0.8, textAlign: "center", maxWidth: "480px" }}>
                  Your friendly AI tutor for renewable energy. Ditch the boring textbooks — let's learn in an interactive, gamified way! ⚡
                </p>
                <p className="empty-state-sub" style={{ marginBottom: "1.5rem" }}>
                  Choose and type a topic below to begin.
                </p>
                <div className="topic-cards-row">
                  {TOPIC_CARDS.map((item) => (
                    <div key={item.label} className="topic-card" style={{ "--card-accent": item.accent }}>
                      <img src={item.img} alt={item.label} className="topic-card-img" />
                      <span className="topic-card-label">{item.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Message list */}
            <div className="message-list">
              {(!topic && chatHistory.length <= 1 ? [] : chatHistory).map(
                (msg, idx) => (
                  <div
                    key={`${activeId}-${idx}`}
                    className={`message-row ${msg.role}`}
                  >
                    {msg.role === "assistant" && (
                      <div className="message-avatar assistant">
                        <Icon name="smart_toy" size={18} filled />
                      </div>
                    )}
                    <div className="message-stack">
                      <span className="message-sender">
                        {msg.role === "assistant" ? "EcoQuest" : "You"}
                      </span>
                      <div className={`message-bubble ${msg.role}`}>
                        <MessageContent text={msg.content} />
                      </div>
                    </div>
                    {msg.role === "user" && (
                      <div className="message-avatar user">
                        <Icon name="person" size={18} />
                      </div>
                    )}
                  </div>
                )
              )}

              {/* Thinking indicator */}
              {isLoading && (
                <div className="message-row assistant">
                  <div className="message-avatar assistant">
                    <Icon name="smart_toy" size={18} filled />
                  </div>
                  <div className="message-stack">
                    <span className="message-sender">EcoQuest</span>
                    <div className="message-bubble assistant thinking">
                      <span className="typing-label">Thinking</span>
                      <span className="typing-dots inline">
                        <span />
                        <span />
                        <span />
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div ref={messagesEndRef} />
          </div>
        </section>

        {/* Composer / input area */}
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
                  topic
                    ? "Type your reply…"
                    : "Try Solar, Wind, Hydro, or Geothermal…"
                }
                className="composer-input"
                disabled={isLoading}
              />
              <button
                type="button"
                onClick={() => sendMessage()}
                disabled={isLoading || !inputText.trim()}
                className="send-btn"
                aria-label="Send message"
              >
                <Icon name="arrow_upward" size={20} />
              </button>
            </div>

            <p className="composer-hint">
              <Icon name="keyboard_return" size={14} />
              Enter to send · Shift+Enter for new line · Progress saves automatically
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}