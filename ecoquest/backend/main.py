from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import json
import os
from sqlalchemy.orm import Session
from utils.llm import generate_question, evaluate_answer
from utils.db import get_db, ChatLog

app = FastAPI(title="EcoQuest API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Request Models ---
class GenerateQuestionRequest(BaseModel):
    topic: str
    module_index: int = 0
    lesson_index: int = 0

class EvaluationRequest(BaseModel):
    question: str
    correct_answer: str
    user_answer: str

class IntentRequest(BaseModel):
    user_text: str

class LogRequest(BaseModel):
    pid: str | None = None
    session_id: str
    topic: str | None = None
    role: str
    content: str

class ComparisonRequest(BaseModel):
    user_text: str

class HintRequest(BaseModel):
    topic: str
    module_index: int = 0
    lesson_index: int = 0
    user_text: str

# --- Helper Function ---
def load_knowledge_base(topic: str):
    """Loads the specific JSON knowledge base based on the chosen topic."""
    path = os.path.join("knowledge_base", f"{topic}_knowledge_base.json")
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail=f"Knowledge base for topic '{topic}' not found.")
    try:
        with open(path, "r") as f:
            return json.load(f)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to load knowledge base: {str(e)}")

# --- Endpoints ---

@app.get("/api/course/{topic}")
def get_course_data(topic: str):
    """Returns the full curriculum for a chosen topic."""
    return load_knowledge_base(topic)

@app.post("/api/generate-question")
def api_generate_question(req: GenerateQuestionRequest):
    """Generates a question using module/lesson indices sent from the frontend."""
    course = load_knowledge_base(req.topic)
    modules = course.get("modules", [])
    
    try:
        current_module = modules[req.module_index]
        submodules = current_module.get("submodules", [])
        current_lesson = submodules[req.lesson_index]
        content = current_lesson["content"]
        
        # Split into sentences and keep the first two
        sentences = [s.strip() for s in content.replace("—", ".").split(".") if s.strip()]
        lesson_content = ". ".join(sentences[:2]) + "." if sentences else ""
    except IndexError:
        raise HTTPException(status_code=400, detail="Topic completed or invalid index position.")

    return generate_question(lesson_content)

@app.post("/api/evaluate-answer")
def api_evaluate_answer(req: EvaluationRequest):
    """Evaluates the user's answer via LLM. No state tracking — frontend handles progress."""
    return evaluate_answer(req.question, req.correct_answer, req.user_answer)

@app.post("/api/intent")
def api_classify_intent(req: IntentRequest):
    """Exposes intent classification to the frontend securely."""
    from utils.intent import classify_intent
    return classify_intent(req.user_text)

@app.post("/api/log")
def log_message(req: LogRequest, db: Session = Depends(get_db)):
    """Logs a single chat message for research purposes. Fire-and-forget from frontend."""
    entry = ChatLog(
        pid=req.pid,
        session_id=req.session_id,
        topic=req.topic,
        role=req.role,
        content=req.content,
    )
    db.add(entry)
    db.commit()
    return {"status": "ok"}
    
@app.get("/api/logs/export")
def export_logs(db: Session = Depends(get_db)):
    """Dumps all chat logs as JSON for the professor to download research data."""
    logs = db.query(ChatLog).order_by(ChatLog.timestamp).all()
    return [
        {
            "id": log.id,
            "pid": log.pid,
            "session_id": log.session_id,
            "topic": log.topic,
            "role": log.role,
            "content": log.content,
            "timestamp": log.timestamp.isoformat() if log.timestamp else None,
        }
        for log in logs
    ]
@app.post("/api/compare")
def api_generate_comparison(req: ComparisonRequest):
    """Generates a comparison between energy sources."""
    from utils.llm import generate_comparison
    try:
        # get_comparison must return a STRING
        comparison_text = generate_comparison(req.user_text)
        
        # Return as dict with 'comparison' key
        return {
            "comparison": comparison_text,  # ← MUST be a string
            "success": True
        }
    except Exception as e:
        return {
            "comparison": "I couldn't generate the comparison right now. Please try again.",
            "success": False
        }
    
@app.post("/api/generate-hint")
def api_generate_hint(req: HintRequest):
    """Re-explains the current lesson and creates a simplified follow-up question."""
    from utils.llm import generate_hint_response
    course = load_knowledge_base(req.topic)
    modules = course.get("modules", [])

    try:
        current_module = modules[req.module_index]
        submodules = current_module.get("submodules", [])
        current_lesson = submodules[req.lesson_index]
        content = current_lesson["content"]
    except IndexError:
        raise HTTPException(status_code=400, detail="Topic completed or invalid index position.")

    return {"hint": generate_hint_response(content, req.user_text), "success": True}