import os
import re
from difflib import SequenceMatcher
from json.decoder import JSONDecodeError
from openai import OpenAI
from dotenv import load_dotenv
import json

load_dotenv()

client = OpenAI(
    api_key=os.getenv("CHAT_AI_API_KEY"),
    base_url=os.getenv("CHAT_AI_BASE_URL")
)
MODEL = os.getenv("CHAT_AI_MODEL", "meta-llama-3.1-8b-instruct")

# Strict prompt forcing the AI to stick entirely to the JSON content provided
# CRITICAL FIX: Explicitly instructed to distribute weights equally across all 8 game types 
# and provided strict, distinct schema instructions so multiple choice is not chosen as a formatting safety net.
QUESTION_SYSTEM_PROMPT = """You are a quiz and mini-game generator for EcoQuest.
Given the provided lesson content, generate ONE question or mini-game challenge.

CRITICAL SELECTION RULE:
You MUST pick randomly and evenly across all 4 available game formats. Do not bias toward any single type of game. Every single game format has an equal chance of being selected.

CRITICAL CONTENT RULES:
1. The question, options, and correct answers MUST be derived ONLY and directly from the provided text.
2. DO NOT use external knowledge, facts, or outside information not explicitly mentioned in the text.
3. Avoid fill-in-the-blank prompts that simply blank a repeated phrase or the same keyword used in the sentence itself. For example, do not generate a blank like "______ of geothermal potential" where the answer is the repeated phrase from the text.
4. If the lesson text contains a repeated topic phrase or obvious keyword, choose a different game type or rephrase the question so the missing answer is meaningful.
5. Use extremely simple, beginner-friendly language. Avoid any complex jargon, advanced technical details, or math calculations/formulas.
6. The question must be clear, direct, and suitable for a beginner.

AVAILABLE GAME TYPES & STRUCTURAL SCHEMAS:

- "multiple_choice": A traditional question with 4 unique options.
  -> Set "options": ["A. Option 1", "B. Option 2", "C. Option 3", "D. Option 4"]
  -> Set "correct_answer": The full text or label match (e.g., "B. Option 2")

- "true_false": A simple true or false statement based on the text.
  -> Set "options": ["True", "False"]
  -> Set "correct_answer": "True" or "False"

- "fill_in_blank": A sentence directly from or based on the text with a single critical keyword replaced by exactly 6 underscores "______". You MUST include the 6 underscores "______" in the "question" string where the missing word should go (e.g., "Solar energy comes from the ______.").
  -> Set "options": []
  -> Set "correct_answer": The exact missing word.

- "one_word": A direct question requiring a single-word or short answer.
  -> Set "options": []
  -> Set "correct_answer": The exact single-word.


Respond ONLY with valid JSON. Format:
{
  "type": "multiple_choice" | "true_false" | "fill_in_blank" | "one_word",
  "question": "text",
  "options": [],
  "correct_answer": "text",
  "explanation": "short explanation based ONLY on the text"
}"""

# Feedback prompt designed to be highly engaging with an example, stat, or "did you know" hook
FEEDBACK_SYSTEM_PROMPT = """You are an engaging tutor for EcoQuest.
Evaluate the user's answer based on the provided question and correct answer.

Determine which category the user's answer falls into and write your feedback based on these rules:

1. **Correct or Partially Correct Answer**:
   - Compliment the user for whatever they did right. Explain why the answer is correct in simple terms.
   
2. **Incorrect Answer** (when they tried to answer but got it wrong):
   - Tell them it's not quite right, reassure them ("don't worry, we're here to learn!"), and explain why.
   
3. **Unrelated/Off-topic Answer** (e.g. asking "who is Virat Kohli", talking about pizza, talking about any topic related to sports or movies or politics etc.):
   - Gently guide them back to the topic ("Please stick to our clean energy topics, I'll provide the correct answer this time!") and briefly explain.
   
4. **"I don't know" / Skip / Blank Answer** (e.g. "i don't know", "skip", "no idea", "unsure"):
   - Reassure them encouragingly ("Not an issue at all! That's exactly why I'm here — to help you learn!") and explain.

CRITICAL FEEDBACK FORMAT RULES:
1. Keep the total response short (1-2 sentences max, 1-2 lines max on the screen) using extremely simple, semi-casual, friendly, and encouraging language.
2. Avoid any robotic, academic, or textbook tone. Never include long explanations or math/formula details.
3. Be extremely lenient with minor spelling, capitalization, or phrasing variations.
4. The final sentence MUST be an engaging hook to keep the user interested. Choose one of these styles randomly:

   - A surprising "Did you know?" style trivia fact.

Respond ONLY with valid JSON. Format:
{
  "is_correct": true | false,
  "feedback": "text"
}"""

CONVERSATION_SYSTEM_PROMPT = """You are EcoQuest, a friendly AI assistant.
Answer naturally and clearly in short paragraphs.
Only answer questions that are about sustainability or renewable energy sources.
If the user asks anything outside that scope, do not answer the question content.
Avoid JSON formatting and return plain text only."""

OUT_OF_SCOPE_REPLY = "Thank you for your question. I am currently focused on sustainability and renewable energy topics only. If you would like, I would be very happy to help with any question related to sustainability or renewable energy sources."
HI_REPLY = "Hey there! I'm EcoQuest 🌱\n\nI make learning about renewable energy fun through interactive questions, mini challenges, and quick games.\n\nSo, what renewable energy source would you like to explore today?\n\n☀️ Solar Energy\n🌬️ Wind Energy\n💧 Hydropower\n🌋 Geothermal Energy"

def _normalize_answer(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def _is_sustainability_query(user_text: str) -> bool:
    text = (user_text or "").lower()
    
    # Allow greetings and bot identity/purpose queries
    identity_patterns = [
        r"\bwho are you\b",
        r"\bwhat is your name\b",
        r"\bwhat are you\b",
        r"\bhow are you\b",
        r"\bwhat do you do\b",
        r"\bwho created you\b",
        r"\babout you\b",
        r"\bhi\b",
        r"\bhello\b",
        r"\bhey\b",
    ]
    if any(re.search(pat, text) for pat in identity_patterns):
        return True

    patterns = [
        r"\bsustainab",
        r"\brenewable",
        r"\bclean energy\b",
        r"\bgreen energy\b",
        r"\bsolar\b",
        r"\bwind\b",
        r"\bhydro\b",
        r"\bhydropower\b",
        r"\bgeothermal\b",
        r"\bbiomass\b",
        r"\bbiofuel\b",
        r"\benergy efficiency\b",
        r"\bcarbon\b",
        r"\bco2\b",
        r"\bemission",
        r"\bdecarbon",
        r"\bclimate change\b",
        r"\bnet zero\b",
        r"\bgreenhouse gas\b",
        r"\brenewable source",
    ]
    return any(re.search(pattern, text) for pattern in patterns)


def _is_valid_question_payload(data: dict) -> bool:
    if not isinstance(data, dict):
        return False
    if data.get("type") not in {
        "multiple_choice",
        "true_false",
        "fill_in_blank",
        "one_word",
        "error",
    }:
        return False
    if not isinstance(data.get("question"), str) or not data["question"].strip():
        return False
    if not isinstance(data.get("correct_answer"), str):
        return False
    if not isinstance(data.get("options"), list):
        return False
    if data["type"] == "multiple_choice" and len(data["options"]) < 3:
        return False
    return True


def generate_question(content: str) -> dict:
    """Generates a structured quiz question or mini-game challenge based strictly on provided text."""
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=500,
            temperature=0.85, # Slightly raised temperature to maximize random exploration of types
            messages=[
                {"role": "system", "content": QUESTION_SYSTEM_PROMPT},
                {"role": "user", "content": f"Generate a challenge based strictly on this content:\n\n{content}"}
            ]
        )
        parsed = json.loads(response.choices[0].message.content.strip())
        if not _is_valid_question_payload(parsed):
            return {
                "type": "error",
                "question": "Sorry, I couldn't generate a valid quiz from this lesson. Please type retry to try again.",
                "options": [],
                "correct_answer": "",
                "explanation": "The model returned invalid or incomplete quiz data."
            }
        return parsed
    except (JSONDecodeError, ValueError):
        return {
            "type": "error",
            "question": "Sorry, the quiz generator returned an unexpected response. Please type retry to try again.",
            "options": [],
            "correct_answer": "",
            "explanation": "The model output could not be parsed into a valid quiz."
        }
    except Exception:
        # Casual error state fallback to present on the frontend
        return {
            "type": "error",
            "question": "Oh no! Looks like our chatbot LLM API is taking a quick nap or dropped the connection. 💤",
            "options": [],
            "correct_answer": "",
            "explanation": "Please give it a moment and try again in a little bit!"
        }


def _fuzzy_matches(correct: str, user_answer: str) -> bool:
    a = _normalize_answer(correct)
    b = _normalize_answer(user_answer)
    if not a or not b:
        return False
    if a == b or a in b or b in a:
        return True
    if a in {"true", "false"}:
        if a == "true" and b in {"true", "t", "yes", "y", "correct", "right"}:
            return True
        if a == "false" and b in {"false", "f", "no", "n", "incorrect", "wrong"}:
            return True
    try:
        if abs(float(a) - float(b)) < 0.05:
            return True
    except ValueError:
        pass
    return SequenceMatcher(None, a, b).ratio() >= 0.8


def evaluate_answer(question: str, correct_answer: str, user_answer: str) -> dict:
    """Grades the user's answer with leniency using the LLM engine."""
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=200,
            temperature=0.6,
            messages=[
                {"role": "system", "content": FEEDBACK_SYSTEM_PROMPT},
                {"role": "user", "content": f"Q: {question}\nCorrect: {correct_answer}\nUser: {user_answer}"}
            ]
        )
        return json.loads(response.choices[0].message.content.strip())
    except Exception:
        # Robust manual fallback that tolerates minor phrasing differences and numeric answers
        return {
            "is_correct": _fuzzy_matches(correct_answer, user_answer),
            "feedback": "Looks like our chatbot LLM API is taking a quick nap or dropped the connection. 💤"
        }
    
def generate_comparison(user_text: str) -> str:  # ← Returns STRING
    """Generates a comparison between energy sources."""
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=200,
            temperature=0.6,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert environmental educator. "
                        "Explain differences between energy sources in a simple, clear 2–3 sentence format. "
                        "Focus only on the comparison asked. Do not include any JSON or object formatting."
                    )
                },
                {"role": "user", "content": user_text}
            ]
        )
        result = response.choices[0].message.content.strip()
        
        # Make sure it's a string, not an object
        if isinstance(result, str):
            return result
        else:
            return str(result)
            
    except Exception:
        return "I couldn't generate the comparison right now."
    
def generate_hint_response(content: str, user_text: str) -> str:
    """Generates a beginner-friendly hint and simplified question."""
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=350,
            temperature=0.7,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are a friendly EcoQuest tutor. "
                        "The user asked to re-explain a lesson. Use only the lesson text. "
                        "Explain it differently from before, in a detailed beginner-friendly way using 4-5 short lines. "
                        "Format it beautifully with spacing and light emojis. Add one casual fun fact from the lesson. "
                        "Do not ask a quiz question, do not give an answer hint, and do not include JSON or object formatting."
                    )
                },
                {"role": "user", "content": f"User request: {user_text}\n\nLesson content:\n{content}"}
            ]
        )
        result = response.choices[0].message.content.strip()

        # Make sure it's a string, not an object
        if isinstance(result, str):
            return result
        else:
            return str(result)

    except Exception:
        return "I couldn't generate a hint right now."


def generate_conversation_reply(user_text: str) -> str:
    if (user_text or "").strip().lower() == "hi":
        return HI_REPLY
    if not _is_sustainability_query(user_text):
        return OUT_OF_SCOPE_REPLY
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=350,
            temperature=0.7,
            messages=[
                {"role": "system", "content": CONVERSATION_SYSTEM_PROMPT},
                {"role": "user", "content": user_text}
            ]
        )
        result = response.choices[0].message.content.strip()
        if isinstance(result, str) and result:
            return result
        return "I could not generate a response right now. Please try again."
    except Exception:
        return "I could not generate a response right now. Please try again."


def check_user_question(lesson_content: str, user_message: str) -> dict:
    """
    Analyzes whether the user's message is a question, and if so,
    whether it is related to the lesson content.
    If related, generates a 2-line answer.
    """
    prompt = f"""You are an EcoQuest analyzer.
Analyze the user's message in the context of the following lesson content:
Lesson Content: "{lesson_content}"
User Message: "{user_message}"

Determine:
1. Is the user's message a question? (e.g. they are asking for information, help, details, or an explanation).
   CRITICAL: If the user is just answering the quiz (e.g., "A", "B", "True", "False", or matching phrases from the options), or just typing a single word/phrase as a guess, set "is_question" to false.
2. If it is a question, is it related to the lesson content?
3. If it is a related question, provide a clear, helpful answer in exactly 2 lines (under 50 words).

Respond ONLY with a JSON object:
{{
  "is_question": true | false,
  "is_related": true | false,
  "answer": "string or null"
}}"""
    try:
        response = client.chat.completions.create(
            model=MODEL,
            max_tokens=150,
            temperature=0.1,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": "You are a precise analyzer. Respond only with valid JSON."},
                {"role": "user", "content": prompt}
            ]
        )
        return json.loads(response.choices[0].message.content.strip())
    except Exception:
        return {"is_question": False, "is_related": False, "answer": None}