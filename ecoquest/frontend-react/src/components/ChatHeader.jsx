import React from "react";
import { Icon } from "./Icon";
import { deriveTitle, TOPIC_ICON_NAMES } from "../utils";
import { TRACK_MODULES_COUNT } from "../utils/progressUtils";

export function ChatHeader({
  active,
  topic,
  mode,
  moduleIndex,
  lessonIndex,
  darkMode,
  trackBars,
  earnedStars,
  onToggleTheme,
  onSwitchMode,
}) {
  return (
    <header className="chat-header">
      <div className="chat-header-left">
        {mode === "learn" && topic && (
          <span className="header-topic-icon">
            <Icon name={TOPIC_ICON_NAMES[topic] || "school"} size={20} filled />
          </span>
        )}
        <div>
          <div className="chat-header-title">{deriveTitle(active)}</div>
          <div className="chat-header-sub">
            {mode === "conversation"
              ? "Conversation mode · Ask anything"
              : topic
              ? (moduleIndex >= (TRACK_MODULES_COUNT[topic] || 5)
                  ? `${topic.charAt(0).toUpperCase() + topic.slice(1)} · Track Completed! 🎓`
                  : `${topic.charAt(0).toUpperCase() + topic.slice(1)} · Module ${moduleIndex + 1} · Lesson ${lessonIndex + 1}`)
              : "Renewable energy learning assistant"}
          </div>
        </div>
      </div>

      <div className="chat-header-center">
        {topic && (
          <div className="mode-switch">
            <button
              type="button"
              className={`mode-switch-btn${mode === "learn" ? " active" : ""}`}
              onClick={() => onSwitchMode("learn")}
            >
              Learn
            </button>
            <button
              type="button"
              className={`mode-switch-btn${mode === "conversation" ? " active" : ""}`}
              onClick={() => onSwitchMode("conversation")}
            >
              Conversation
            </button>
          </div>
        )}
        {mode === "learn" && topic && (
          <div className="header-stars-badge">
            <Icon name="grade" size={18} className="star-icon-global" filled />
            <span className="star-count-text">
              {earnedStars.length} {earnedStars.length === 1 ? "Star" : "Stars"}
            </span>
          </div>
        )}
      </div>

      <div className="chat-header-right">
        {mode === "learn" && trackBars.length > 0 && (
          <div className="multi-track-wrap">
            {trackBars.map((bar) => (
              <div key={bar.topic} className={`module-track${bar.isCurrent ? " current" : ""}`}>
                <span className="module-track-topic" style={{ color: bar.color }}>{bar.label}</span>
                <div className="module-track-bar">
                  <div className="module-track-fill" style={{ width: `${bar.pct}%`, background: bar.color }} />
                </div>
                <span className="module-track-label">
                  {bar.pct >= 100 ? "Done" : `M${bar.mIdx + 1}·L${bar.lIdx + 1}`}
                </span>
              </div>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={onToggleTheme}
          className="icon-btn mobile-only"
          aria-label="Toggle theme"
        >
          <Icon name={darkMode ? "light_mode" : "dark_mode"} size={22} />
        </button>
      </div>
    </header>
  );
}