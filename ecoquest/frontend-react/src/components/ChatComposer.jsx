import React from "react";
import { Icon } from "./Icon";

export function ChatComposer({
  isLoading,
  inputText,
  inputRef,
  mode,
  topic,
  onInputChange,
  onKeyDown,
  onSend,
}) {
  return (
    <footer className="composer-wrap">
      <div className="composer-fade" aria-hidden="true" />
      <div className="composer-inner">
        <div className={`composer${isLoading ? " disabled" : ""}`}>
          <textarea
            ref={inputRef}
            rows={1}
            value={inputText}
            onChange={onInputChange}
            onKeyDown={onKeyDown}
            placeholder={
              mode === "conversation"
                ? "Ask anything..."
                : topic
                ? "Type your reply..."
                : "Try Solar, Wind, Hydro, or Geothermal..."
            }
            className="composer-input"
            disabled={isLoading}
          />
          <button
            type="button"
            onClick={onSend}
            disabled={isLoading || !inputText.trim()}
            className="send-btn"
            aria-label="Send message"
          >
            <Icon name="arrow_upward" size={20} />
          </button>
        </div>
        <p className="composer-hint">
          <Icon name="keyboard_return" size={14} /> Enter to send · Shift+Enter for new line · Progress saves automatically. AI is not always right.
        </p>
      </div>
    </footer>
  );
}