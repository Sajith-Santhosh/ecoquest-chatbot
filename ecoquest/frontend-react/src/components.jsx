import React from "react";
import { getSessionIcon, deriveTitle, formatRelativeTime } from "./utils";

export function Icon({ name, size = 20, filled = false, className = "" }) {
  return (
    <span
      className={`material-symbols-rounded ${className}`}
      style={{
        fontSize: size,
        fontVariationSettings: filled ? "'FILL' 1" : "'FILL' 0",
      }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

export function MessageContent({ text }) {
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

export function ChatSidebar({
  className = "",
  sessions,
  activeId,
  darkMode,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onToggleTheme,
  onClose,
}) {
  return (
    <aside className={`chat-sidebar ${className}`.trim()}>
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <span className="sidebar-brand-icon">
            <Icon name="energy_savings_leaf" size={22} filled />
          </span>
          <span className="sidebar-brand-name">EcoQuest</span>
        </div>
        {onClose && (
          <button
            type="button"
            className="icon-btn sidebar-close-btn"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <Icon name="left_panel_close" size={20} />
          </button>
        )}
      </div>

      <button type="button" className="new-chat-btn" onClick={onNewChat}>
        <Icon name="add" size={20} />
        New chat
      </button>

      <div className="chat-list-section">
        <p className="chat-list-label">Recent</p>
        <div className="chat-list">
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`chat-list-item-wrap${session.id === activeId ? " active" : ""}`}
            >
              <button
                type="button"
                className="chat-list-item"
                onClick={() => onSelectChat(session.id)}
              >
                <span className="chat-list-icon">
                  <Icon name={getSessionIcon(session)} size={18} />
                </span>
                <span className="chat-list-text">
                  <span className="chat-list-title">{deriveTitle(session)}</span>
                  <span className="chat-list-time">
                    {formatRelativeTime(session.updatedAt)}
                  </span>
                </span>
              </button>
              {sessions.length > 1 && (
                <button
                  type="button"
                  className="chat-delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(session.id);
                  }}
                  aria-label="Delete chat"
                >
                  <Icon name="delete_outline" size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="sidebar-bottom">
        <button
          type="button"
          className="sidebar-settings-btn"
          onClick={onToggleTheme}
        >
          <Icon name={darkMode ? "light_mode" : "dark_mode"} size={20} />
          <span>{darkMode ? "Light mode" : "Dark mode"}</span>
        </button>
      </div>
    </aside>
  );
}

export function MessageList({
  activeId,
  chatHistory,
  isLoading,
  awaitingHintChoice,
  currentQ,
  onHintChoice,
  onAnswerChoice,
}) {
  const lastMsg = chatHistory[chatHistory.length - 1];
  const isErrorState =
    currentQ?.type === "error" ||
    (lastMsg &&
      lastMsg.role === "assistant" &&
      (lastMsg.content.includes("taking a quick nap") || lastMsg.content.includes("retry")));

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
              <span className="message-sender">{msg.role === "assistant" ? "EcoQuest" : "You"}</span>
              <div className={`message-bubble ${msg.role}`}>
                <MessageContent text={msg.content} />
                {msg.role === "assistant" && isLastMsg && (
                  <>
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
                        {awaitingHintChoice && (
                          <div className="hint-choice-actions">
                            <button type="button" onClick={() => onHintChoice("reexplain")} className="hint-choice-btn">
                              <span aria-hidden="true">🧠</span>
                              <span>Re-explain</span>
                            </button>
                            <button type="button" onClick={() => onHintChoice("go back to current question")} className="hint-choice-btn secondary">
                              <span aria-hidden="true">🎯</span>
                              <span>Current question</span>
                            </button>
                          </div>
                        )}
                        {!awaitingHintChoice && currentQ && ["multiple_choice", "true_false"].includes(currentQ.type) && (
                          <div className={`answer-choice-actions ${currentQ.type === "true_false" ? "two" : ""}`}>
                            {currentQ.options.map((option) => (
                              <button type="button" key={option} onClick={() => onAnswerChoice(option)} className="answer-choice-btn">
                                {option}
                              </button>
                            ))}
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
              <span className="typing-dots inline"><span /><span /><span /></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}