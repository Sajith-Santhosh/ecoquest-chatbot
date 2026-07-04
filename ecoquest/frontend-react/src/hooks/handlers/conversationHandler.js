import { apiPost } from "../../utils";

export async function handleConversation({ userMessage, patchActive, newHistory }) {
  const conversation = await apiPost("/api/conversation", { user_text: userMessage });
  patchActive({
    chatHistory: [
      ...newHistory,
      {
        role: "assistant",
        content: conversation.reply || "I could not generate a response right now. Please try again.",
      },
    ],
    awaitingResetChoice: false,
    awaitingHintChoice: false,
  });
}