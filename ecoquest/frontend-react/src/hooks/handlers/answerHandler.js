import { fetchAPI, apiPost, parseLesson, assembleLessonBlock, isValidQuizData } from "../../utils";

export async function handleAnswer({
  userMessage,
  topic,
  moduleIndex,
  lessonIndex,
  currentQ,
  newHistory,
  patchActive,
  reply,
}) {
  const courseRes = await fetchAPI(`/api/course/${topic}`);
  const modulesList = courseRes.modules || [];
  const submodules = modulesList[moduleIndex]?.submodules || [];
  const currentLessonContent = submodules[lessonIndex]?.content || "";

  // Check if the user is asking a question instead of answering
  const checkRes = await apiPost("/api/check-question", {
    lesson_content: currentLessonContent,
    user_message: userMessage,
  });

  if (checkRes.is_question) {
    let responsePrefix = "";
    if (checkRes.is_related) {
      responsePrefix = checkRes.answer ? checkRes.answer.trim() : "";
    } else {
      responsePrefix = "We have a Conversation Mode for this question as it's outside the scope of this lesson. You can ask this question in Conversation Mode using the toggle button at the top of the screen! 💬";
    }

    if (currentQ && currentQ.correct_answer) {
      responsePrefix += ` (Correct answer: \`${currentQ.correct_answer}\`)`;
    }

    let nextModIdx = moduleIndex;
    let nextLesIdx = lessonIndex;

    if (nextLesIdx < submodules.length - 1) {
      nextLesIdx += 1;
    } else {
      nextModIdx += 1;
      nextLesIdx = 0;
    }

    if (nextModIdx < modulesList.length) {
      let moduleTransitionText = "";
      if (nextModIdx > moduleIndex) {
        const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
        const starColorName = topic === "wind" ? "Green" : topic === "solar" ? "Yellow" : topic === "hydro" ? "Cyan" : "Red";
        moduleTransitionText =
          `\n\n🏆 **Module Completed!**\n` +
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
        reply(`${responsePrefix}\n\nSorry, I couldn't generate the next question right now. Let's try again in a moment.`);
        return;
      }

      const lessonPart = assembleLessonBlock(nextLesson, nextFunFact, nextQData);
      patchActive({
        moduleIndex: nextModIdx,
        lessonIndex: nextLesIdx,
        currentQ: nextQData,
        chatHistory: [
          ...newHistory,
          { role: "assistant", content: `${responsePrefix}${moduleTransitionText}\n\n${lessonPart}` },
        ],
        updatedAt: Date.now(),
      });
    } else {
      const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
      const starColorName = topic === "wind" ? "Green" : topic === "solar" ? "Yellow" : topic === "hydro" ? "Cyan" : "Red";
      const completionText =
        `\n\n🏆 **Course Completed!**\n` +
        `Congratulations! You've successfully finished the final module (**Module ${moduleIndex + 1}**) and completed the entire ${trackName} energy track! 🎓🎉\n` +
        `✨ You earned a **${starColorName} Star** ⭐ for completing this module!\n\n` +
        `Type **start from scratch** to choose your restart path!`;

      patchActive({
        moduleIndex: nextModIdx,
        lessonIndex: nextLesIdx,
        currentQ: null,
        chatHistory: [
          ...newHistory,
          { role: "assistant", content: `${responsePrefix}${completionText}` },
        ],
        updatedAt: Date.now(),
      });
    }
    return;
  }

  const evalRes = await apiPost("/api/evaluate-answer", {
    question: currentQ.question,
    correct_answer: currentQ.correct_answer,
    user_answer: userMessage,
  });

  const isCorrect = evalRes.is_correct || false;
  let feedbackBody = evalRes.feedback || "";

  if (feedbackBody.includes("taking a quick nap")) {
    feedbackBody += "\n\n*(Your input wasn't evaluated. Type **retry** to load your current question again!)*";
    reply(feedbackBody);
    return;
  }

  let nextModIdx = moduleIndex;
  let nextLesIdx = lessonIndex;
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
      const starColorName = topic === "wind" ? "Green" : topic === "solar" ? "Yellow" : topic === "hydro" ? "Cyan" : "Red";
      moduleTransitionText =
        `\n\n🏆 **Module Completed!**\n` +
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
      reply("Sorry, I couldn't generate the next question right now. Let's try again in a moment.");
      return;
    }

    const lessonPart = assembleLessonBlock(nextLesson, nextFunFact, nextQData);
    patchActive({
      moduleIndex: nextModIdx,
      lessonIndex: nextLesIdx,
      currentQ: nextQData,
      chatHistory: [
        ...newHistory,
        { role: "assistant", content: `${headerStatus}${moduleTransitionText}\n\n${lessonPart}` },
      ],
      updatedAt: Date.now(),
    });
  } else {
    const trackName = topic.charAt(0).toUpperCase() + topic.slice(1);
    const starColorName = topic === "wind" ? "Green" : topic === "solar" ? "Yellow" : topic === "hydro" ? "Cyan" : "Red";
    const completionText =
      `\n\n🏆 **Course Completed!**\n` +
      `Congratulations! You've successfully finished the final module (**Module ${moduleIndex + 1}**) and completed the entire ${trackName} energy track! 🎓🎉\n` +
      `✨ You earned a **${starColorName} Star** ⭐ for completing this module!\n\n` +
      `Type **start from scratch** to choose your restart path!`;

    patchActive({
      moduleIndex: nextModIdx,
      lessonIndex: nextLesIdx,
      currentQ: null,
      chatHistory: [
        ...newHistory,
        { role: "assistant", content: `${headerStatus}${completionText}` },
      ],
      updatedAt: Date.now(),
    });
  }
}