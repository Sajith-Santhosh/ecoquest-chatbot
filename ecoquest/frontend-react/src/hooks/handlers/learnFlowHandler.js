import { fetchAPI, apiPost, parseLesson, assembleLessonBlock, formatQuestionText, splitIntoSentences } from "../../utils";

export async function handleLearnFlow({
  userMessage,
  userMessageClean,
  topic,
  moduleIndex,
  lessonIndex,
  currentQ,
  awaitingResetChoice,
  awaitingHintChoice,
  newHistory,
  intent,
  patchActive,
  reply,
  setIsLoading,
}) {
  // ── Topic select (first message) ──────────────────────────────────────────
  if (!topic) {
    const topicRegex = /\b(solar|wind|hydro|hydropower|geothermal)\b/i;
    const match = userMessage.match(topicRegex);
    if (!match) {
      reply("I didn't quite catch that. Please tell me which topic you'd like to explore: Solar, Wind, Hydropower, or Geothermal.");
      return true;
    }
    let selectedTopic = match[1].toLowerCase();
    if (selectedTopic === "hydropower") selectedTopic = "hydro";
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
    return true;
  }

  // ── Reset command ─────────────────────────────────────────────────────────
  if (userMessageClean === "reset" && topic) {
    try {
      const courseRes = await fetchAPI(`/api/course/${topic}`);
      const modulesList = courseRes.modules || [];
      const qData = await apiPost("/api/generate-question", {
        topic,
        module_index: 0,
        lesson_index: 0,
      });
      const currentLessonContent = modulesList[0]?.submodules[0]?.content || "";
      const { lesson, funFact } = parseLesson(currentLessonContent);
      const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
      const resetMsg = `Progress for ${trackName} reset! Let's start fresh.`;
      const introText = `Let's explore ${trackName} energy : Module 1! 🚀`;
      const lessonPart = assembleLessonBlock(lesson, funFact, qData);
      const fullWelcome = `${resetMsg}\n${introText}\n\n${lessonPart}`;
      reply(fullWelcome, {
        moduleIndex: 0,
        lessonIndex: 0,
        currentQ: qData,
        updatedAt: Date.now(),
      });
    } catch (e) {
      reply(`❌ Failed to reset progress: ${e.message}`);
    }
    return true;
  }

  // ── Retry command ─────────────────────────────────────────────────────────
  if (userMessageClean === "retry" && topic) {
    if (currentQ && currentQ.type !== "error") {
      const qText = formatQuestionText(currentQ);
      reply(`Let's try that again! Here is your active challenge:\n\n${qText}`, { currentQ });
      return true;
    }
    const qData = await apiPost("/api/generate-question", {
      topic,
      module_index: moduleIndex,
      lesson_index: lessonIndex,
    });
    const qText = formatQuestionText(qData);
    reply(`Let's try that again!\n\n${qText}`, { currentQ: qData });
    return true;
  }

  // ── Awaiting reset choice ─────────────────────────────────────────────────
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
      reply("Please select a valid option:\nType **1** to restart your current module.\nType **2** to start the entire course from the beginning.");
      return true;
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
    reply(`${introText}\n\n${lessonPart}`, {
      moduleIndex: newModIdx,
      lessonIndex: newLesIdx,
      currentQ: qData,
      awaitingResetChoice: false,
    });
    return true;
  }
  // ── Direct reexplain from quick action ───────────────────────────────────
  if (userMessageClean === "reexplain" && topic && !awaitingHintChoice) {
    try {
      const hintRes = await apiPost("/api/generate-hint", {
        topic,
        module_index: moduleIndex,
        lesson_index: lessonIndex,
        user_text: "Please re-explain this lesson.",
      });
      reply(
        `${hintRes.hint || "I couldn't generate a re-explanation right now."}\n\nNeed another pass, or ready for the challenge?`,
        { awaitingHintChoice: true, currentQ }
      );
    } catch {
      reply("I couldn't generate a re-explanation right now. Please try again in a moment.", { awaitingHintChoice: true, currentQ });
    }
    return true;
  }
  // ── Awaiting hint choice ──────────────────────────────────────────────────
  if (awaitingHintChoice && topic) {
    const wantsReexplain = /\b(re\s*explain|reexplain|explain|again|detail|details|1)\b/i.test(userMessage);
    const wantsQuestion = /\b(question|challenge|current|back|go back|2)\b/i.test(userMessage);
    if (wantsQuestion) {
      const qText = formatQuestionText(currentQ);
      reply(`Welcome back to the current challenge 🎯\n\n${qText}`, { awaitingHintChoice: false, currentQ });
      return true;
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
      return true;
    }
    reply("Please choose one: **Re-explain** or **Go back to current question**.", { awaitingHintChoice: true, currentQ });
    return true;
  }

  // ── Hint request ──────────────────────────────────────────────────────────
  if (intent.is_hint_request && topic) {
    reply(
      "No worries — we can slow down 🌱\n\nWould you like me to re-explain this lesson, or should we go back to the current challenge?",
      { awaitingHintChoice: true, currentQ }
    );
    return true;
  }

  // ── Reset intent ──────────────────────────────────────────────────────────
  if (intent.is_reset_intent && topic) {
    patchActive({ awaitingResetChoice: true });
    reply(
      "I can absolutely help you start fresh! How would you like to handle this? 🤔\n\n" +
        "👉 **Option 1**: Take me back to **Lesson 1 of my current module**.\n" +
        "👉 **Option 2**: Start the **entire course all over again** (Module 1, Lesson 1).\n\n" +
        "*Reply with **1** or **2** to choose your path!*",
      { awaitingResetChoice: true }
    );
    return true;
  }

  // ── Comparison request ────────────────────────────────────────────────────
  if (intent.is_comparison_request) {
    const compRes = await apiPost("/api/compare", { user_text: userMessage });
    let comparisonText = "Comparison unavailable.";
    if (compRes && compRes.comparison) {
      comparisonText = typeof compRes.comparison === "string"
        ? compRes.comparison
        : JSON.stringify(compRes.comparison);
    }
    const courseRes = await fetchAPI(`/api/course/${topic}`);
    const modulesList = courseRes.modules || [];
    const currentLessonContent = modulesList[moduleIndex]?.submodules[lessonIndex]?.content || "";
    const { lesson, funFact } = parseLesson(currentLessonContent);
    const qText = formatQuestionText(currentQ);
    const funFactPart = funFact ? `\n\n💡 **Fun Fact:** ${funFact}` : "";
    const lessonPart = `Let's get back to where we left off 📚\n\n🧠 **Here is something interesting to learn**\n${lesson}${funFactPart}\n\n${qText}`;
    reply(`${comparisonText}\n\n${lessonPart}`, { currentQ });
    return true;
  }

  // ── Topic switch ──────────────────────────────────────────────────────────
  if (intent.is_topic_selection && intent.new_topic) {
    const newTopic = intent.new_topic;
    const courseRes = await fetchAPI(`/api/course/${newTopic}`);
    const savedProgress = patchActive.topicProgress?.[newTopic];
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
    patchActive({
      topic: newTopic,
      moduleIndex: modIdx,
      lessonIndex: lesIdx,
      currentQ: qData,
      chatHistory: [...newHistory, { role: "assistant", content: `${introText}\n\n${lessonPart}` }],
      updatedAt: Date.now(),
    });
    return true;
  }

  // ── Revision request ──────────────────────────────────────────────────────
  if (intent.is_revision_request) {
    let revisionBlock = "Pick a topic first to see your revision summary!";
    if (topic) {
      try {
        const courseRes = await fetchAPI(`/api/course/${topic}`);
        const currentModuleData = courseRes.modules[moduleIndex];
        const submodulesCovered = currentModuleData.submodules.slice(0, lessonIndex + 1);
        const summaryParagraphs = submodulesCovered.map((sub) => {
          const sentences = splitIntoSentences(sub.content);
          const summaryText = sentences.slice(0, 2).join(" ");
          const suffix = /[.!?]$/.test(summaryText) ? "" : ".";
          return `• **${sub.title || "Lesson"}**: ${summaryText}${suffix}`;
        });
        revisionBlock = `📚 **Here is a quick recap of what we've covered in Module ${moduleIndex + 1} so far:**\n\n${summaryParagraphs.join("\n\n")}`;
      } catch {
        revisionBlock = "*(Unable to build live summary at this moment.)*";
      }
    }
    reply(
      `${intent.reply || "You want to revise? Great idea!"}\n\n${revisionBlock}\n\nLet's keep moving forward! Answer the active challenge question when you are ready.`
    );
    return true;
  }

  return false;
}