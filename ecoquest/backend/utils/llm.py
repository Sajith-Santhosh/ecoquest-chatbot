import os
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
You MUST pick randomly and evenly across all 8 available game formats. Do not bias toward multiple choice. Every single game format has an equal chance of being selected.

CRITICAL CONTENT RULES:
1. The question, riddle, options, and correct answers MUST be derived ONLY and directly from the provided text.
2. DO NOT use external knowledge, facts, or outside information not explicitly mentioned in the text.

AVAILABLE GAME TYPES & STRUCTURAL SCHEMAS:

- "multiple_choice": A traditional question with 4 unique options.
  -> Set "options": ["A. Option 1", "B. Option 2", "C. Option 3", "D. Option 4"]
  -> Set "correct_answer": The full text or label match (e.g., "B. Option 2")

- "true_false": A simple true or false statement based on the text.
  -> Set "options": ["True", "False"]
  -> Set "correct_answer": "True" or "False"

- "fill_in_blank": A sentence directly from or based on the text with a critical keyword replaced by blank spaces (e.g., "______").
  -> Set "options": []
  -> Set "correct_answer": The exact missing word or short phrase.

- "one_word": A direct question requiring a single-word or short answer.
  -> Set "options": []
  -> Set "correct_answer": The exact single-word or phrase.

- "riddle": A context-driven "Who am I?" or "What am I?" riddle describing a specific term, component, or concept from the text.
  -> Set "options": []
  -> Set "correct_answer": The concept being described.

- "would_you_rather": Present a balanced, conceptually relevant choice comparing two distinct things or scenarios explicitly detailed in the text.
  -> Set "options": ["A. [Choice A text]", "B. [Choice B text]"]
  -> Set "correct_answer": "A" or "B" (whichever choice fits the prompt's condition better conceptually)

- "find_incorrect": Present 4 statements where 3 are perfectly true based on the text, and exactly 1 statement is explicitly false or altered. The user must find the wrong statement.
  -> Set "options": ["A. [True statement 1]", "B. [True statement 2]", "C. [Incorrect statement]", "D. [True statement 3]"]
  -> Set "correct_answer": The label and text of the false option (e.g., "C. [Incorrect statement]")

Respond ONLY with valid JSON. Format:
{
  "type": "multiple_choice" | "true_false" | "fill_in_blank" | "one_word" | "riddle" | "would_you_rather" | "find_incorrect",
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
   
3. **Unrelated/Off-topic Answer** (e.g. asking "who is Virat Kohli", talking about pizza, etc.):
   - Gently guide them back to the topic ("Please stick to our clean energy topics, I'll provide the correct answer this time!") and briefly explain.
   
4. **"I don't know" / Skip / Blank Answer** (e.g. "i don't know", "skip", "no idea", "unsure"):
   - Reassure them encouragingly ("Not an issue at all! That's exactly why I'm here — to help you learn!") and explain.

CRITICAL FEEDBACK FORMAT RULES:
1. Keep the total response short (2-3 sentences max) using simple, casual language.
2. Be extremely lenient with minor spelling, capitalization, or phrasing variations.
3. The final sentence MUST be an engaging hook to keep the user interested. Choose one of these styles randomly:
   - A realistic everyday example related to the topic.
   - A quick relevant statistic.
   - A surprising "Did you know?" style trivia fact.

Respond ONLY with valid JSON. Format:
{
  "is_correct": true | false,
  "feedback": "text"
}"""

def generate_question(content: str) -> dict:
    """Generates a structured quiz question or mini-game based strictly on provided text."""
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
        return json.loads(response.choices[0].message.content.strip())
    except Exception:
        # Casual error state fallback to present on the frontend
        return {
            "type": "error",
            "question": "Oh no! Looks like our chatbot LLM API is taking a quick nap or dropped the connection. 💤",
            "options": [],
            "correct_answer": "",
            "explanation": "Please give it a moment and try again in a little bit!"
        }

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
        # Simple manual fallback checking if strings match when lowercase with explicit API error notice
        return {
            "is_correct": user_answer.lower().strip() == correct_answer.lower().strip(),
            "feedback": "Looks like our chatbot LLM API is taking a quick nap or dropped the connection. 💤"
        }