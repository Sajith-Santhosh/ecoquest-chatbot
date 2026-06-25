import os
import json
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

client = OpenAI(
    api_key=os.getenv("CHAT_AI_API_KEY"),
    base_url=os.getenv("CHAT_AI_BASE_URL")
)
MODEL = os.getenv("CHAT_AI_MODEL", "meta-llama-3.1-8b-instruct")

INTENT_SYSTEM_PROMPT = """You are an intent classifier for EcoQuest.
Analyze the user's input. Identify if the user is making an explicit selection/switch to a new topic, if they are asking to summarize/revise what they've learned, or if they explicitly want to restart/reset progress.

CRITICAL RULES:
1. ONLY set 'is_topic_selection' to true if the user explicitly commands a track setup or shift using action verbs (e.g., "switch to wind", "let's do wind", "teach me solar", "start solar track", "change topic to hydro" or their variants in casual or formal tones). NEVER set 'is_topic_selection' to true for standalone words or simple answers (e.g., typing just "wind" or "solar" on its own)—the user must explicitly state they want to switch or start the topic.
2. ONLY set 'is_revision_request' to true if the user asks to recap, summarize, revise, or review previous lessons (e.g., "can we revise", "summarize what I learned").
3. ONLY set 'is_reset_intent' to true if the user explicitly wants to start over, restart progress, reset, or learn from scratch (e.g., "start over", "restart", "from scratch", "reset progress").
4. ONLY set 'is_comparison_request' to true if the user is asking to compare, contrast, or pit energy sources against each other (e.g., "wind vs solar","which is better for me wind or solar?", "solar or hydro", "differences between wind and geothermal", "which is better for me wind or solar", "which would you suggest i learn first?" or their variants in casual or formal tones). This flags that a comparison explanation is needed before returning to the quiz.
5. If the user is just answering a quiz question (e.g., typing "A", "true", "sunlight"), set ALL flags to false.

Available topics: solar, wind, hydro, geothermal.

Return ONLY valid JSON:
{
  "is_topic_selection": true | false,
  "is_comparison_request": true | false,
  "is_revision_request": true | false,
  "is_reset_intent": true | false,
  "new_topic": "string (solar, wind, hydro, or geothermal) or null",
  "reply": "Friendly confirmation if switching or summarizing, else null"
}"""

def classify_intent(user_text: str) -> dict:
    """Analyzes text to safely manage topic shifts, revision requests, and reset configurations."""
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=150,
            temperature=0.1,
            messages=[
                {"role": "system", "content": INTENT_SYSTEM_PROMPT},
                {"role": "user", "content": user_text}
            ]
        )
        return json.loads(response.choices[0].message.content.strip())
    except Exception:
        # Fallback gracefully to silent all-false flags on off-topic inputs or transient errors
        return {
            "is_topic_selection": False, 
            "is_comparison_request": False,
            "is_revision_request": False,
            "is_reset_intent": False,
            "new_topic": None, 
            "reply": None
        }
