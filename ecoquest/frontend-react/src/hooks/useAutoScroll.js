import { useRef, useEffect } from "react";

export function useAutoScroll(chatHistory, isLoading, activeId) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory, isLoading, activeId]);

  return { messagesEndRef };
}