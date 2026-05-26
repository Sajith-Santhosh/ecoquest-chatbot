import { useState } from "react";
import { starterMessages } from "../data/starterMessages";
import { topics, getTopicById } from "../data/topics";
import { getDifficultyFromStreak } from "../lib/difficulty";
import { toApiTopicId, fromApiTopicId } from "../lib/topicApiMap";
import {
  formatQuestionBlock,
  normalizeApiQuestion,
  hasChoiceOptions,
  buildLessonSummary,
  isLlmUnavailable
} from "../lib/questionFormat";
import * as tutorApi from "@/services/api/tutorApi";

const transitions = [
  "Let's keep the momentum going! 🚀 Here is your next one:",
  "Ready for another challenge? 👀 Let's see how you do with this:",
  "Now let's change gears a bit. 🔥 What do you think about this:",
  "Let's see if you can nail this one! 🧠",
  "Moving forward! ⚡ Let's see:"
];

const factIntros = [
  "💡 Did you know?",
  "🧠 Fun fact:",
  "🌍 Here is an interesting detail:",
  "⚡ Quick insight:",
  "🔍 Something to think about:"
];

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export function useChatbotSession() {
  const [messages, setMessages] = useState(starterMessages);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [apiTopicId, setApiTopicId] = useState(null);
  const [topicState, setTopicState] = useState(null);
  const [courseData, setCourseData] = useState(null);
  const [apiQuestion, setApiQuestion] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [difficulty, setDifficulty] = useState("Guided");
  const [input, setInput] = useState("");
  const [completedBadges, setCompletedBadges] = useState([]);
  const [hearts, setHearts] = useState(5);
  const [xp, setXp] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [awaitingResetChoice, setAwaitingResetChoice] = useState(false);
  const [courseComplete, setCourseComplete] = useState(false);

  const currentQuestion = normalizeApiQuestion(apiQuestion);
  const lessonCount = courseData?.modules?.[topicState?.current_module_index ?? 0]?.submodules?.length || 5;
  const progress = topicState
    ? Math.min(((topicState.current_lesson_index + 1) / lessonCount) * 100, 100)
    : 0;

  const showChoices =
    selectedTopic &&
    apiQuestion &&
    !courseComplete &&
    hasChoiceOptions(apiQuestion);

  function addMessage(role, text) {
    setMessages((prev) => [...prev, { role, text }]);
  }

  function showFeedback(type, title, text) {
    setFeedback({ type, title, text });
    setTimeout(() => setFeedback(null), 1900);
  }

  async function loadQuestion(topicId) {
    const question = await tutorApi.generateQuestion(topicId);
    setApiQuestion(question);
    return question;
  }

  async function startTopic(topic) {
    const topicId = toApiTopicId(topic.id);
    setIsLoading(true);
    setCourseComplete(false);

    try {
      const [state, course, question] = await Promise.all([
        tutorApi.getTopicState(topicId),
        tutorApi.getCourse(topicId),
        tutorApi.generateQuestion(topicId)
      ]);

      setSelectedTopic(topic);
      setApiTopicId(topicId);
      setTopicState(state);
      setCourseData(course);
      setApiQuestion(question);
      setQuestionIndex(state.current_lesson_index ?? 0);
      setScore(0);
      setStreak(0);
      setDifficulty("Guided");
      setHearts(5);
      setHintLevel(0);
      setAwaitingResetChoice(false);

      const moduleIndex = state.current_module_index ?? 0;
      const modules = course.modules || [];
      const moduleTitle = modules[moduleIndex]?.module_title || `Module ${moduleIndex + 1}`;

      addMessage("user", topic.title);
      addMessage(
        "bot",
        `Great choice ${topic.emoji}\nLet's start with **Module ${moduleIndex + 1}: ${moduleTitle}**.\n\nHere is your challenge:\n\n${formatQuestionBlock(question)}`
      );
    } catch (error) {
      addMessage(
        "bot",
        `Could not start ${topic.title} on the server.\n${error.message}\n\nOnly topics with a knowledge base are available right now (solar is ready).`
      );
    } finally {
      setIsLoading(false);
    }
  }

  function chooseTopic(topic) {
    startTopic(topic);
  }

  async function processResetChoice(value, topicId) {
    const lower = value.toLowerCase();
    let mode = null;

    if (lower.includes("1") || lower.includes("current") || lower.includes("module")) {
      mode = "module";
    } else if (
      lower.includes("2") ||
      lower.includes("all over") ||
      lower.includes("entire") ||
      lower.includes("scratch")
    ) {
      mode = "total";
    } else {
      addMessage(
        "bot",
        "Please select a valid option:\nType **1** to restart your current module.\nType **2** to start the entire course from the beginning."
      );
      return;
    }

    setIsLoading(true);
    try {
      const resetRes = await tutorApi.resetTopicState(topicId, mode);
      const question = await loadQuestion(topicId);
      const state = await tutorApi.getTopicState(topicId);
      setTopicState(state);
      setQuestionIndex(state.current_lesson_index ?? 0);
      setAwaitingResetChoice(false);
      setCourseComplete(false);
      addMessage(
        "bot",
        `🔄 ${resetRes.message}\n\nHere is your challenge:\n\n${formatQuestionBlock(question)}`
      );
    } catch (error) {
      addMessage("bot", `Reset failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function submitAnswer(answer, { skipUserLog = false } = {}) {
    if (!selectedTopic || !apiTopicId || !apiQuestion) return;

    if (!skipUserLog) addMessage("user", answer);
    setHintLevel(0);
    setIsLoading(true);

    try {
      const evaluation = await tutorApi.evaluateAnswer({
        topic: apiTopicId,
        question: apiQuestion.question,
        correct_answer: apiQuestion.correct_answer,
        user_answer: answer
      });

      const feedbackBody = evaluation.feedback || "";
      if (isLlmUnavailable(feedbackBody)) {
        addMessage(
          "bot",
          `${feedbackBody}\n\n(Type **retry** to load your current question again.)`
        );
        return;
      }

      const isCorrect = evaluation.is_correct === true;

      if (isCorrect) {
        setScore((prev) => prev + 1);
        setStreak((prev) => prev + 1);
        setXp((prev) => prev + 10);
        showFeedback("correct", "Nice reasoning", "+10 XP added");
        setDifficulty(getDifficultyFromStreak(streak + 1));
      } else {
        setStreak(0);
        setHearts((prev) => Math.max(prev - 1, 0));
        showFeedback("wrong", "Good attempt", "Let's fix the concept");
        setDifficulty("Guided");
        addMessage(
          "bot",
          `❌ Not quite! ${feedbackBody}\n\nThe correct answer was: ${apiQuestion.correct_answer}\n\nTry again when you are ready.`
        );
        return;
      }

      const advanceRes = await tutorApi.advanceLesson(apiTopicId, true);

      if (advanceRes.status === "advanced") {
        const [state, course, nextQuestion] = await Promise.all([
          tutorApi.getTopicState(apiTopicId),
          tutorApi.getCourse(apiTopicId),
          loadQuestion(apiTopicId)
        ]);

        setTopicState(state);
        setCourseData(course);
        setQuestionIndex(state.current_lesson_index ?? 0);

        const modules = course.modules || [];
        const moduleIndex = state.current_module_index ?? 0;
        const lessonIndex = state.current_lesson_index ?? 0;
        const nextSub = modules[moduleIndex]?.submodules?.[lessonIndex];
        const rawContent = nextSub?.content || "";
        const sentences = rawContent
          .replace(/—/g, ".")
          .split(".")
          .map((s) => s.trim())
          .filter(Boolean);
        const shortenedFact = sentences.length ? `${sentences.slice(0, 2).join(". ")}.` : "";

        const header = isCorrect
          ? `🎉 Correct! ${feedbackBody}`
          : `❌ Not quite! ${feedbackBody}\n\nThe correct answer was: ${apiQuestion.correct_answer}`;

        addMessage(
          "bot",
          `${header}\n\n${pickRandom(factIntros)} ${shortenedFact}\n\n${pickRandom(transitions)}\n\n${formatQuestionBlock(nextQuestion)}`
        );
      } else {
        setCourseComplete(true);
        setApiQuestion(null);
        const header = isCorrect
          ? `🎉 Correct! ${feedbackBody}`
          : `❌ Not quite! ${feedbackBody}\n\nThe correct answer was: ${apiQuestion.correct_answer}`;

        if (!completedBadges.includes(selectedTopic.badge)) {
          setCompletedBadges((prev) => [...prev, selectedTopic.badge]);
        }
        setXp((prev) => prev + 50);
        showFeedback("win", "Course complete", selectedTopic.badge);

        addMessage(
          "bot",
          `${header}\n\n🏆 Course complete! You finished the entire ${selectedTopic.title} track.\n\nType **reset** or pick another module card to continue.`
        );
      }
    } catch (error) {
      addMessage("bot", `Could not evaluate your answer: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  function answerQuestion(answer) {
    submitAnswer(answer);
  }

  async function handleRetry() {
    if (!apiTopicId) return;
    setIsLoading(true);
    try {
      const question = await loadQuestion(apiTopicId);
      addMessage("bot", `Let's try that again!\n\n${formatQuestionBlock(question)}`);
    } catch (error) {
      addMessage("bot", `Retry failed: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleIntentMessage(value) {
    const intent = await tutorApi.classifyIntent(value);

    if (intent.reply && isLlmUnavailable(intent.reply)) {
      addMessage("bot", `${intent.reply}\n\n(Type **retry** to check the connection again.)`);
      return true;
    }

    if (awaitingResetChoice && apiTopicId) {
      await processResetChoice(value, apiTopicId);
      return true;
    }

    if (intent.is_reset_intent && apiTopicId) {
      setAwaitingResetChoice(true);
      addMessage(
        "bot",
        "I can help you start fresh! How would you like to handle this? 🤔\n\n👉 **Option 1**: Restart **Lesson 1 of your current module**.\n👉 **Option 2**: Start the **entire course all over again**.\n\nReply with **1** or **2**."
      );
      return true;
    }

    if (intent.is_topic_selection && intent.new_topic) {
      const uiId = fromApiTopicId(intent.new_topic);
      const topic = getTopicById(uiId);
      if (topic) {
        await startTopic(topic);
        if (intent.reply) {
          setMessages((prev) => {
            const next = [...prev];
            const last = next[next.length - 1];
            if (last?.role === "bot") {
              next[next.length - 1] = { role: "bot", text: `${intent.reply}\n\n${last.text}` };
            }
            return next;
          });
        }
      }
      return true;
    }

    if (intent.is_revision_request) {
      if (!apiTopicId || !courseData || !topicState) {
        addMessage("bot", "Pick a topic first to see your revision summary.");
        return true;
      }
      const summary = buildLessonSummary(courseData, topicState);
      addMessage(
        "bot",
        `${intent.reply || "Great idea — let's revise."}\n\n${summary}\n\nAnswer the active challenge when you are ready.`
      );
      return true;
    }

    return false;
  }

  async function handleSend(text = input) {
    const value = text.trim();
    setInput("");

    if (!value) {
      addMessage("bot", "Try writing your idea first. It does not have to be perfect. I'll guide you from there.");
      return;
    }

    const lower = value.toLowerCase();

    if (lower === "reset" && apiTopicId) {
      addMessage("user", value);
      setIsLoading(true);
      try {
        await tutorApi.resetTopicState(apiTopicId, "total");
        const question = await loadQuestion(apiTopicId);
        const state = await tutorApi.getTopicState(apiTopicId);
        setTopicState(state);
        setQuestionIndex(0);
        setCourseComplete(false);
        addMessage("bot", `Progress reset! Let's start fresh.\n\n${formatQuestionBlock(question)}`);
      } catch (error) {
        addMessage("bot", `Reset failed: ${error.message}`);
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (lower === "retry" && apiTopicId) {
      addMessage("user", value);
      await handleRetry();
      return;
    }

    if (lower.includes("switch")) {
      addMessage("user", value);
      addMessage("bot", "Sure. Pick another module card and I'll connect you to that track.");
      return;
    }

    if (lower.includes("revise")) {
      addMessage("user", value);
      if (!courseData || !topicState) {
        addMessage("bot", "Choose a module first then I can revise with you.");
        return;
      }
      addMessage("bot", buildLessonSummary(courseData, topicState));
      return;
    }

    addMessage("user", value);

    if (isLoading) return;

    setIsLoading(true);
    try {
      const handled = await handleIntentMessage(value);
      if (handled) return;

      if (apiTopicId && apiQuestion && !courseComplete) {
        await submitAnswer(value, { skipUserLog: true });
        return;
      }

      addMessage(
        "bot",
        "Pick a renewable energy module card to start, or type solar, wind, hydropower, or geothermal."
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function resetDemo() {
    if (apiTopicId) {
      try {
        await tutorApi.resetTopicState(apiTopicId, "total");
      } catch {
      }
    }

    setMessages(starterMessages);
    setSelectedTopic(null);
    setApiTopicId(null);
    setTopicState(null);
    setCourseData(null);
    setApiQuestion(null);
    setQuestionIndex(0);
    setScore(0);
    setStreak(0);
    setDifficulty("Guided");
    setInput("");
    setCompletedBadges([]);
    setHearts(5);
    setXp(0);
    setFeedback(null);
    setHintLevel(0);
    setAwaitingResetChoice(false);
    setCourseComplete(false);
  }

  function handleNodeClick(index) {
    if (!topicState) return;
    if (index <= topicState.current_lesson_index) {
      addMessage(
        "bot",
        `You are on Lesson ${topicState.current_lesson_index + 1}. Answer the current challenge to move forward in chatbot mode.`
      );
    }
  }

  function giveHint() {
    if (!apiQuestion?.explanation) {
      addMessage("bot", "Pick a module first. Hints come from the lesson after you try an answer.");
      return;
    }
    const levels = [
      `Hint 💡\nThink about the core idea in the question.`,
      `Scaffold 🧠\n${apiQuestion.explanation}`,
      `Final nudge 👀\nCompare each option against the lesson content you just studied.`
    ];
    addMessage("bot", levels[Math.min(hintLevel, levels.length - 1)]);
    setHintLevel((prev) => prev + 1);
  }

  return {
    topics,
    messages,
    selectedTopic,
    questionIndex,
    score,
    streak,
    difficulty,
    input,
    setInput,
    completedBadges,
    hearts,
    xp,
    feedback,
    progress,
    currentQuestion,
    showChoices,
    chooseTopic,
    answerQuestion,
    handleSend,
    resetDemo,
    handleNodeClick,
    isLoading,
    topicState,
    courseComplete,
    isChatbotMode: true
  };
}
