export function isLlmUnavailable(text = "") {
  return text.includes("taking a quick nap") || text.includes("api isnt working");
}

export function formatQuestionBlock(questionData) {
  if (!questionData?.question) return "";

  let text = questionData.question;

  if (questionData.type === "multiple_choice" && questionData.options?.length) {
    text += `\n\n${questionData.options.join("\n")}`;
  } else if (questionData.type === "true_false") {
    text += "\n\n(True or False?)";
  } else if (questionData.type === "fill_in_blank" || questionData.type === "one_word") {
    text += "\n\n(Type your answer in the chat.)";
  }

  if (isLlmUnavailable(text) || questionData.type === "error") {
    text += "\n\n(Type retry to attempt generating this question again.)";
  }

  return text;
}

export function normalizeApiQuestion(questionData) {
  if (!questionData) return null;

  if (questionData.type === "multiple_choice") {
    return {
      ...questionData,
      choices: questionData.options || [],
      answer: questionData.correct_answer
    };
  }

  if (questionData.type === "true_false") {
    return {
      ...questionData,
      choices: ["True", "False"],
      answer: questionData.correct_answer
    };
  }

  return {
    ...questionData,
    choices: [],
    answer: questionData.correct_answer
  };
}

export function hasChoiceOptions(questionData) {
  const normalized = normalizeApiQuestion(questionData);
  return normalized?.choices?.length > 0;
}

export function buildLessonSummary(course, state) {
  const modules = course?.modules || [];
  const moduleIndex = state?.current_module_index ?? 0;
  const lessonIndex = state?.current_lesson_index ?? 0;
  const currentModule = modules[moduleIndex];

  if (!currentModule) return "";

  const covered = (currentModule.submodules || []).slice(0, lessonIndex + 1);
  const lines = covered.map((sub) => {
    const raw = sub.content || "";
    const sentences = raw
      .replace(/—/g, ".")
      .split(".")
      .map((s) => s.trim())
      .filter(Boolean);
    const snippet = sentences.length ? `${sentences.slice(0, 2).join(". ")}.` : "";
    return `• ${sub.title || "Lesson"}: ${snippet}`;
  });

  return `📚 Recap for Module ${moduleIndex + 1}:\n\n${lines.join("\n")}`;
}
