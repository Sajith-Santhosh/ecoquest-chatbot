import os
from datetime import datetime
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./data/ecoquest.db")

# Ensure the data directory exists
db_path = DATABASE_URL.replace("sqlite:///", "")
os.makedirs(os.path.dirname(os.path.abspath(db_path)), exist_ok=True)

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


class ChatLog(Base):
    """
    Logs every chat message for research purposes.
    Each row is one message (user or assistant) linked to a participant ID and session.
    """
    __tablename__ = "chat_logs"

    id         = Column(Integer, primary_key=True, autoincrement=True)
    pid        = Column(String, nullable=True)    # Participant ID from ?pid= URL param
    session_id = Column(String, nullable=False)   # Frontend UUID per chat session
    topic      = Column(String, nullable=True)    # Current energy topic
    role       = Column(String, nullable=False)   # "user" or "assistant"
    content    = Column(Text, nullable=False)     # Message content
    timestamp  = Column(DateTime, default=datetime.utcnow)


Base.metadata.create_all(bind=engine)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()