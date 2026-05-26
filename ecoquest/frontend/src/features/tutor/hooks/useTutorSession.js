import { useMemo, useState } from "react";
import { starterMessages } from "../data/starterMessages";
import { topics } from "../data/topics";
import { isAnswerCorrect } from "../lib/answerCheck";
import { getDifficultyFromStreak } from "../lib/difficulty";

export function useTutorSession() {
  const [messages, setMessages] = useState(starterMessages);
  const [selectedTopic, setSelectedTopic] = useState(null);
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

  const activeQuestions = selectedTopic?.questions || [];
  const currentQuestion = activeQuestions[questionIndex % Math.max(activeQuestions.length, 1)];
  const progress = selectedTopic
    ? Math.min((questionIndex / selectedTopic.questions.length) * 100, 100)
    : 0;

  const showChoices =
    selectedTopic &&
    questionIndex < selectedTopic.questions.length &&
    currentQuestion;

  function addMessage(role, text) {
    setMessages((prev) => [...prev, { role, text }]);
  }

  function showFeedback(type, title, text) {
    setFeedback({ type, title, text });
    setTimeout(() => setFeedback(null), 1900);
  }

  function chooseTopic(topic) {
    setSelectedTopic(topic);
    setQuestionIndex(0);
    setScore(0);
    setStreak(0);
    setDifficulty("Guided");
    setHearts(5);
    setHintLevel(0);
    addMessage("user", topic.title);
    addMessage(
      "bot",
      `Great choice ${topic.emoji}\n${topic.intro}\n\nBefore answering I want you to think like an engineer.\n${topic.guidedHint}\n\nLesson 1\n${topic.questions[0].type}\n${topic.questions[0].question}`
    );
  }

  function completeModule(topic, feedbackText) {
    if (!completedBadges.includes(topic.badge)) {
      setCompletedBadges((prev) => [...prev, topic.badge]);
    }
    setXp((prev) => prev + 50);
    showFeedback("win", "Mastery badge unlocked", `${topic.badge} earned`);
    addMessage(
      "bot",
      `${feedbackText}\n\n🏆 Module complete\nYou completed ${topic.title}.\n\nYou earned ${topic.emoji} ${topic.badge}\n+50 XP\n\nTutor recap\n${topic.recap.map((item) => `• ${item}`).join("\n")}\n\nReflection question\n${topic.conceptCheck}`
    );
  }

  function giveHint() {
    if (!selectedTopic || !currentQuestion) {
      addMessage("bot", "Pick a renewable energy module first then I can guide you with hints.");
      return;
    }
    const levels = [
      `Hint 1 💡\n${currentQuestion.hint}`,
      `Hint 2 🧠\n${currentQuestion.scaffold}`,
      `Final nudge 👀\nEliminate the choices that do not match the energy conversion process. Then choose the option that best fits the system.`
    ];
    addMessage("bot", levels[Math.min(hintLevel, levels.length - 1)]);
    setHintLevel((prev) => prev + 1);
  }

  function askMeFirst() {
    if (!selectedTopic || !currentQuestion) {
      addMessage("bot", "Choose a topic first and I’ll start asking guiding questions.");
      return;
    }
    addMessage(
      "bot",
      `Let’s reason it out first.\nWhat is the starting energy source here and what useful output are we trying to produce?`
    );
  }

  function explainAfterTry() {
    if (!selectedTopic || !currentQuestion) {
      addMessage("bot", "Choose a topic first then try one question and I’ll explain it.");
      return;
    }
    addMessage(
      "bot",
      `Try answering first. After your attempt I’ll explain why the answer works and why the other options are weaker.`
    );
  }

  function answerQuestion(answer) {
    if (!selectedTopic || !currentQuestion) return;
    const correct = isAnswerCorrect(answer, currentQuestion.answer);

    addMessage("user", answer);
    setHintLevel(0);

    if (correct) {
      setScore((prev) => prev + 1);
      setStreak((prev) => prev + 1);
      setXp((prev) => prev + 10);
      showFeedback("correct", "Nice reasoning", "+10 XP added");
    } else {
      setStreak(0);
      setHearts((prev) => Math.max(prev - 1, 0));
      showFeedback("wrong", "Good attempt", "Let’s fix the concept");
    }

    const feedbackText = correct
      ? `Yes correct 🎉\nNow explain it in your own words: ${currentQuestion.explanation}`
      : `Not quite but good attempt.\nThe correct answer is ${currentQuestion.answer}.\nReasoning: ${currentQuestion.explanation}\n\nGuiding question\nWhich part of your answer confused the energy source with the conversion device?`;

    const nextIndex = questionIndex + 1;
    if (nextIndex >= selectedTopic.questions.length) {
      completeModule(selectedTopic, feedbackText);
    } else {
      const nextQuestion = selectedTopic.questions[nextIndex];
      addMessage(
        "bot",
        `${feedbackText}\n\nNext guided challenge\n${nextQuestion.type}\n${nextQuestion.question}\n\nThink first then answer. You can ask for a hint anytime.`
      );
    }

    setQuestionIndex(nextIndex);
    const nextStreak = correct ? streak + 1 : 0;
    setDifficulty(getDifficultyFromStreak(nextStreak));
  }

  function handleSend(text = input) {
    const value = text.trim();
    setInput("");

    if (!value) {
      addMessage("bot", "Try writing your idea first. It does not have to be perfect. I’ll guide you from there.");
      return;
    }

    const lower = value.toLowerCase();

    if (lower.includes("hint")) {
      addMessage("user", value);
      giveHint();
      return;
    }

    if (lower.includes("ask me")) {
      addMessage("user", value);
      askMeFirst();
      return;
    }

    if (lower.includes("explain")) {
      addMessage("user", value);
      explainAfterTry();
      return;
    }

    if (lower.includes("switch")) {
      addMessage("user", value);
      addMessage("bot", "Sure. Pick another module card and I’ll guide you through that renewable energy system.");
      return;
    }

    if (lower.includes("revise")) {
      addMessage("user", value);
      if (!selectedTopic) {
        addMessage("bot", "Choose a module first then I can revise the key ideas with you.");
        return;
      }
      addMessage(
        "bot",
        `Tutor recap for ${selectedTopic.title}\n${selectedTopic.recap.map((item) => `• ${item}`).join("\n")}\n\nNow try this: ${selectedTopic.conceptCheck}`
      );
      return;
    }

    if (lower.includes("real") || lower.includes("example")) {
      addMessage("user", value);
      if (!selectedTopic) {
        addMessage("bot", "Choose a topic first and I’ll connect it to a real system.");
        return;
      }
      addMessage(
        "bot",
        `Real world connection 🌍\n${selectedTopic.example}\n\nQuestion for you: Which component in that example is responsible for energy conversion?`
      );
      return;
    }

    if (lower.includes("hard")) {
      addMessage("user", value);
      if (!selectedTopic) {
        addMessage("bot", "Choose a module first and I’ll give you a deeper challenge.");
        return;
      }
      setDifficulty("Advanced");
      addMessage(
        "bot",
        `Advanced guided challenge\n${selectedTopic.hardQuestion}\n\nStart by listing the variables that affect output. I’ll help you refine your answer.`
      );
      return;
    }

    if (lower.includes("i don't know") || lower.includes("dont know") || lower.includes("don’t know")) {
      addMessage("user", value);
      giveHint();
      return;
    }

    if (selectedTopic) answerQuestion(value);
    else {
      addMessage("user", value);
      addMessage("bot", "Let’s keep it focused on renewable energy. Choose solar wind hydropower or geothermal to begin.");
    }
  }

  function resetDemo() {
    setMessages(starterMessages);
    setSelectedTopic(null);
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
  }

  function handleNodeClick(index) {
    if (!selectedTopic) return;
    if (index <= questionIndex && index < selectedTopic.questions.length) {
      setQuestionIndex(index);
      setHintLevel(0);
      const question = selectedTopic.questions[index];
      addMessage(
        "bot",
        `Jumping to guided lesson ${index + 1}\n${question.type}\n${question.question}\n\nWhat do you think first?`
      );
    }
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
    handleNodeClick
  };
}
