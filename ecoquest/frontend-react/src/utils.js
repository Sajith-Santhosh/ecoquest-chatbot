// ─── Constants & UI Config ───────────────────────────────────────────────────
export const SESSIONS_KEY = "ecoquest_sessions";
export const ACTIVE_KEY = "ecoquest_active_chat";

export const STARTER_MESSAGE =
  "Hey there! I'm EcoQuest 🌱\n\n" +
  "I make learning about renewable energy fun through interactive questions, mini challenges, and quick games.\n\n" +
  "So, what renewable energy source would you like to explore today?\n\n" +
  "☀️ **Solar Energy**\n🌬️ **Wind Energy**\n💧 **Hydropower**\n🌋 **Geothermal Energy**";

export const TOPIC_CARDS = [
  {
    label: "Solar",
    img: "https://images.unsplash.com/photo-1509391366360-2e959784a276?w=400&q=80",
    accent: "#f59e0b",
  },
  {
    label: "Wind",
    img: "https://images.unsplash.com/photo-1466611653911-95081537e5b7?w=400&q=80",
    accent: "#10b981",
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

export const TOPIC_ICON_NAMES = {
  solar: "wb_sunny",
  wind: "air",
  hydro: "water_drop",
  hydropower: "water_drop",
  geothermal: "volcano",
};

const VALID_QUIZ_TYPES = new Set([
  "multiple_choice",
  "true_false",
  "fill_in_blank",
  "one_word",
  "error",
]);

// ─── API & Networking ────────────────────────────────────────────────────────
export const getApiUrl = () => {
  const hostname = window.location.hostname;
  if (hostname.includes("github.dev") || hostname.includes("app.github.dev")) {
    return `https://${hostname.replace("-5173", "-8000")}`;
  }
  return import.meta.env.VITE_API_URL || "http://localhost:8000";
};

const API_URL = getApiUrl();

export const fetchAPI = async (endpoint, method = "GET", data = null) => {
  const options = {
    method,
    headers: { "Content-Type": "application/json" },
  };
  if (data) options.body = JSON.stringify(data);
  const res = await fetch(`${API_URL}${endpoint}`, options);
  if (!res.ok) throw new Error(`Backend connection failed: ${res.statusText}`);
  return res.json();
};

export const apiPost = (endpoint, data) => fetchAPI(endpoint, "POST", data);

// ─── Data Validation & Infrastructure ────────────────────────────────────────
export const isValidQuizData = (data) => {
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

export const uuid = () =>
  window.crypto?.randomUUID?.() ||
  `chat-${Math.random().toString(36).slice(2)}-${Date.now()}`;

export function freshSession() {
  return {
    id: uuid(),
    title: "New chat",
    mode: "learn",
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

export function loadSessions() {
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [freshSession()];
    const parsed = JSON.parse(raw);
    if (!parsed.length) return [freshSession()];
    return parsed.map((session) => ({
      ...session,
      mode: session.mode === "conversation" ? "conversation" : "learn",
    }));
  } catch {
    return [freshSession()];
  }
}

export function deriveTitle(session) {
  if (session.mode === "conversation") {
    return "Conversation";
  }
  if (session.topic) {
    const label = session.topic.charAt(0).toUpperCase() + session.topic.slice(1);
    return `${label} · Module ${session.moduleIndex + 1}`;
  }
  const firstUser = session.chatHistory.find((m) => m.role === "user");
  if (firstUser)
    return firstUser.content.slice(0, 42) + (firstUser.content.length > 42 ? "…" : "");
  return "New chat";
}

export function getSessionIcon(session) {
  if (session.mode === "conversation") {
    return "forum";
  }
  if (session.topic && TOPIC_ICON_NAMES[session.topic])
    return TOPIC_ICON_NAMES[session.topic];
  return "chat_bubble_outline";
}

export function formatRelativeTime(ts) {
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

// ─── Text Parsing & Lesson Builders ─────────────────────────────────────────
export const splitIntoSentences = (text) => {
  if (!text) return [];
  const normalized = String(text).replace(/—/g, ".");
  
  // Split on punctuation followed by whitespace, keeping the punctuation
  const rawParts = normalized.split(/([.!?]\s+)/);
  
  const sentences = [];
  let currentSentence = "";
  
  const endsWithAbbr = /\b(?:[A-Za-z]\.|U\.S|U\.\s*S|e\.g|i\.e|Dr|Mr|Mrs|Ms|vs|etc)\.?\s*$/i;
  
  for (let i = 0; i < rawParts.length; i++) {
    const part = rawParts[i];
    if (part === undefined || part === null) continue;
    
    if (/^[.!?]\s*$/.test(part)) {
      currentSentence += part;
    } else {
      if (currentSentence) {
        const trimmed = currentSentence.trim();
        if (endsWithAbbr.test(trimmed)) {
          currentSentence += part;
          continue;
        }
        sentences.push(currentSentence.trim());
        currentSentence = part;
      } else {
        currentSentence = part;
      }
    }
  }
  
  if (currentSentence.trim()) {
    sentences.push(currentSentence.trim());
  }
  
  return sentences.filter(Boolean);
};

export const extractShortenedFact = (content) => {
  const sentences = splitIntoSentences(content);
  return sentences.slice(0, 2).join(" ");
};

export const parseLesson = (content) => {
  const sentences = splitIntoSentences(content);
  const lesson = sentences.slice(0, 2).join(" ");
  const funFact = sentences.length > 2 ? sentences[2] : "";
  return { lesson, funFact };
};

export const formatQuestionText = (qData) => {
  if (!qData || typeof qData.question !== "string") return "";

  let text = qData.question;

  if (qData.type === "error" || text.includes("taking a quick nap")) {
    text += "\n\n*(Type **retry** to attempt generating this question again!)*";
  }

  return text;
};

export const assembleLessonBlock = (lessonContent, funFactContent, qData) => {
  const intro = getRandomLessonIntro();
  const funFactPart = funFactContent ? `\n\n💡 **Fun Fact:** ${funFactContent}` : "";
  const qIntro = getQuestionIntro(qData?.type);
  const qText = formatQuestionText(qData);
  
  return `${intro}\n\n${lessonContent}${funFactPart}\n\n${qIntro}\n${qText}`;
};

// ─── Playful Copy Helpers ────────────────────────────────────────────────────
export const getRandomLessonIntro = () => {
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

export const getQuestionIntro = (qType) => {
  if (qType === "true_false") return "True or False? 🤔";
  if (qType === "multiple_choice") return "Pick the correct option 🎯";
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

export const getPlayfulTransition = () => {
  const transitions = [
    "Let's keep the momentum going! 🚀 Here is your next one:",
    "Ready for another challenge? 👀 Let's see how you do with this:",
    "Now let's change gears a bit. 🔥 What do you think about this:",
    "Let's see if you can nail this one! 🧠",
    "Moving forward! ⚡ Let's see:",
  ];
  return transitions[Math.floor(Math.random() * transitions.length)];
};

export const getFactIntro = () => {
  const intros = [
    "💡 Did you know?",
    "🧠 Fun fact:",
    "🌍 Here is an interesting detail:",
    "⚡ Quick insight:",
    "🔍 Something to think about:",
  ];
  return intros[Math.floor(Math.random() * intros.length)];
};

export const getCorrectHeader = () => {
  const headers = [
    "🎉 **Correct!**",
    "🎉 **Nailed it!**",
    "🎉 **Spot on!**",
    "🎉 **You got it!**",
  ];
  return headers[Math.floor(Math.random() * headers.length)];
};