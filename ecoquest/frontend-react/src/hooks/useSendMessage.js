import { useState } from "react";
import { apiPost } from "../utils";
import { handleConversation } from "./handlers/conversationHandler";
import { handleLearnFlow } from "./handlers/learnFlowHandler";
import { handleAnswer } from "./handlers/answerHandler";

export function useSendMessage({
  topic,
  mode,
  moduleIndex,
  lessonIndex,
  currentQ,
  awaitingResetChoice,
  awaitingHintChoice,
  chatHistory,
  active,
  patchActive,
}) {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const sendMessage = async (forcedMessage = null) => {
    const userMessage = (forcedMessage ?? inputText).trim();
    if (!userMessage || isLoading) return;

    if (!forcedMessage) setInputText("");
    setIsLoading(true);

    const newHistory = [...chatHistory, { role: "user", content: userMessage }];
    const userMessageClean = userMessage.toLowerCase();
    patchActive({ chatHistory: newHistory });

    const reply = (content, extra = {}) => {
      patchActive({
        chatHistory: [...newHistory, { role: "assistant", content }],
        ...extra,
      });
    };

    try {
      if (mode === "conversation") {
        await handleConversation({ userMessage, patchActive, newHistory });
        setIsLoading(false);
        return;
      }

      let isDirectAnswer = false;
      if (currentQ && Array.isArray(currentQ.options)) {
        const cleanInput = userMessageClean.trim();
        isDirectAnswer = currentQ.options.some((opt) => {
          const cleanOpt = opt.toLowerCase().trim();
          return (
            cleanInput === cleanOpt ||
            cleanInput === cleanOpt.replace(/^[a-d]\.\s*/, "")
          );
        });
      }

      const handled = await handleLearnFlow({
        userMessage,
        userMessageClean,
        topic,
        moduleIndex,
        lessonIndex,
        currentQ,
        awaitingResetChoice,
        awaitingHintChoice,
        newHistory,
        intent: (!topic || isDirectAnswer)
          ? {
              is_topic_selection: false,
              is_comparison_request: false,
              is_revision_request: false,
              is_reset_intent: false,
              is_hint_request: false,
              new_topic: null,
              reply: null,
            }
          : await apiPost("/api/intent", { user_text: userMessage }),
        active,
        patchActive,
        reply,
      });

      if (handled) {
        setIsLoading(false);
        return;
      }

      if (topic && currentQ) {
        await handleAnswer({
          userMessage,
          topic,
          moduleIndex,
          lessonIndex,
          currentQ,
          newHistory,
          patchActive,
          reply,
        });
        setIsLoading(false);
        return;
      }

      reply("I didn't quite catch that. Please answer the quiz question or type a command like reset, retry, or summarize.");
    } catch (e) {
      reply(`❌ Connection error: ${e.message}`);
    }

    setIsLoading(false);
  };

  return { inputText, setInputText, isLoading, sendMessage };
}