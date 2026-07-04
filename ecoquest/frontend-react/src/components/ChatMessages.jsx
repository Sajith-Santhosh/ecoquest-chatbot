import React from "react";
import { Icon } from "./Icon";
import { TOPIC_CARDS } from "../utils";

function MessageContent({ text }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**"))
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        if (part.startsWith("*") && part.endsWith("*"))
          return <em key={idx}>{part.slice(1, -1)}</em>;
        if (part.startsWith("`") && part.endsWith("`"))
          return <code key={idx}>{part.slice(1, -1)}</code>;
        return (
          <span key={idx} className="whitespace-pre-wrap">
            {part}
          </span>
        );
      })}
    </>
  );
}

function MessageList({
  activeId,
  chatHistory,
  isLoading,
  awaitingHintChoice,
  currentQ,
  onHintChoice,
  onAnswerChoice,
  topic,
}) {
  const lastMsg = chatHistory[chatHistory.length - 1];
  const isErrorState =
    currentQ?.type === "error" ||
    (lastMsg &&
      lastMsg.role === "assistant" &&
      (lastMsg.content.includes("taking a quick nap") ||
        lastMsg.content.includes("retry")));

  return (
    <div className="message-list">
      {chatHistory.map((msg, idx) => {
        const isLastMsg = idx === chatHistory.length - 1;
        return (
          <div key={`${activeId}-${idx}`} className={`message-row ${msg.role}`}>
            {msg.role === "assistant" && (
              <div className="message-avatar assistant">
                <Icon name="smart_toy" size={18} filled />
              </div>
            )}
            <div className="message-stack">
              <span className="message-sender">
                {msg.role === "assistant" ? "EcoQuest" : "You"}
              </span>
              <div className={`message-bubble ${msg.role}`}>
                <MessageContent text={msg.content} />

                {msg.role === "assistant" && isLastMsg && (
                  <>
                    {/* Error state — show retry button only */}
                    {isErrorState ? (
                      <div className="answer-choice-actions">
                        <button
                          type="button"
                          onClick={() => onAnswerChoice("retry")}
                          className="answer-choice-btn"
                          style={{
                            borderColor: "var(--error, #ef4444)",
                            color: "var(--error, #ef4444)",
                            background: "rgba(239, 68, 68, 0.08)",
                          }}
                        >
                          <span aria-hidden="true" style={{ marginRight: "0.25rem" }}>🔄</span>
                          <span>Retry</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* Hint choice buttons */}
                        {awaitingHintChoice && (
                          <div className="hint-choice-actions">
                            <button
                              type="button"
                              onClick={() => onHintChoice("reexplain")}
                              className="hint-choice-btn"
                            >
                              <span aria-hidden="true">🧠</span>
                              <span>Re-explain</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onHintChoice("go back to current question")}
                              className="hint-choice-btn secondary"
                            >
                              <span aria-hidden="true">🎯</span>
                              <span>Current question</span>
                            </button>
                          </div>
                        )}

                        {/* MCQ / true-false answer buttons */}
                        {!awaitingHintChoice &&
                          currentQ &&
                          ["multiple_choice", "true_false"].includes(currentQ.type) && (
                            <div className={`answer-choice-actions ${currentQ.type === "true_false" ? "two" : ""}`}>
                              {currentQ.options.map((option) => (
                                <button
                                  type="button"
                                  key={option}
                                  onClick={() => onAnswerChoice(option)}
                                  className="answer-choice-btn"
                                >
                                  {option}
                                </button>
                              ))}
                            </div>
                          )}

                        {/* Quick actions — show on ALL last assistant messages when topic exists */}
                        {topic && !awaitingHintChoice && (
                          <div className="quick-actions">
                            <button
                              type="button"
                              className="quick-action-btn"
                              onClick={() => onAnswerChoice("reset")}
                            >
                              🔄 Reset
                            </button>
                            <button
                              type="button"
                              className="quick-action-btn"
                              onClick={() => onAnswerChoice("revise")}
                            >
                              📚 Revise
                            </button>
                            <button
                              type="button"
                              className="quick-action-btn"
                              onClick={() => onAnswerChoice("reexplain")}
                            >
                              🧠 Re-explain
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </div>
            {msg.role === "user" && (
              <div className="message-avatar user">
                <Icon name="person" size={18} />
              </div>
            )}
          </div>
        );
      })}

      {isLoading && (
        <div className="message-row assistant">
          <div className="message-avatar assistant">
            <Icon name="smart_toy" size={18} filled />
          </div>
          <div className="message-stack">
            <span className="message-sender">EcoQuest</span>
            <div className="message-bubble assistant thinking">
              <span className="typing-label">Thinking</span>
              <span className="typing-dots inline">
                <span /><span /><span />
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ChatMessages({
  mode,
  topic,
  chatHistory,
  isLoading,
  activeId,
  currentQ,
  awaitingHintChoice,
  onSendMessage,
  messagesEndRef,
}) {
  return (
    <section className="chat-messages">
      <div className="chat-inner">
        {mode === "learn" && !topic && chatHistory.length <= 1 && (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Icon name="energy_savings_leaf" size={40} filled />
            </div>
            <h2 className="empty-state-title">What would you like to learn?</h2>
            <p
              className="empty-state-bio"
              style={{
                margin: "0.5rem 0 1rem 0",
                fontSize: "0.95rem",
                opacity: 0.8,
                textAlign: "center",
                maxWidth: "480px",
              }}
            >
              Your friendly AI tutor for renewable energy. Ditch the boring textbooks — let's learn in an interactive, gamified way! ⚡
            </p>
            <p className="empty-state-sub" style={{ marginBottom: "1.5rem" }}>
              Choose and type a topic below to begin.
            </p>
            <div className="topic-cards-row">
              {TOPIC_CARDS.map((item) => (
                <button
                  type="button"
                  key={item.label}
                  className="topic-card"
                  style={{ "--card-accent": item.accent }}
                  onClick={() => onSendMessage(item.label)}
                >
                  <img src={item.img} alt={item.label} className="topic-card-img" />
                  <span className="topic-card-label">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "conversation" && chatHistory.length <= 1 && (
          <div className="empty-state">
            <div className="empty-state-icon">
              <Icon name="forum" size={40} filled />
            </div>
            <h2 className="empty-state-title">Conversation mode</h2>
            <p className="empty-state-sub" style={{ marginBottom: "1.5rem" }}>
              Ask questions about sustainability and renewable energy in this mode.
            </p>
            <div className="topic-cards-row">
              {TOPIC_CARDS.map((item) => (
                <button
                  type="button"
                  key={item.label}
                  className="topic-card"
                  style={{ "--card-accent": item.accent }}
                  onClick={() => onSendMessage(item.label)}
                >
                  <img src={item.img} alt={item.label} className="topic-card-img" />
                  <span className="topic-card-label">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <MessageList
          activeId={activeId}
          chatHistory={
            chatHistory.length <= 1 &&
            ((mode === "learn" && !topic) || mode === "conversation")
              ? []
              : chatHistory
          }
          isLoading={isLoading}
          awaitingHintChoice={awaitingHintChoice}
          currentQ={mode === "conversation" ? null : currentQ}
          onHintChoice={onSendMessage}
          onAnswerChoice={onSendMessage}
          topic={mode === "conversation" ? null : topic}
        />
        <div ref={messagesEndRef} />
      </div>
    </section>
  );
}
