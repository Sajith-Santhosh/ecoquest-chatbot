import { apiFetch } from "./client";

export function getTopicState(topic) {
  return apiFetch(`/api/state/${topic}`);
}

export function resetTopicState(topic, mode = "total") {
  return apiFetch("/api/state/reset", {
    method: "POST",
    body: JSON.stringify({ topic, mode })
  });
}

export function getCourse(topic) {
  return apiFetch(`/api/course/${topic}`);
}

export function generateQuestion(topic) {
  return apiFetch("/api/generate-question", {
    method: "POST",
    body: JSON.stringify({ topic })
  });
}

export function evaluateAnswer(payload) {
  return apiFetch("/api/evaluate-answer", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function advanceLesson(topic, isCorrect) {
  return apiFetch("/api/state/advance", {
    method: "POST",
    body: JSON.stringify({ topic, is_correct: isCorrect })
  });
}

export function classifyIntent(message) {
  return apiFetch("/api/intent", {
    method: "POST",
    body: JSON.stringify({ message })
  });
}
