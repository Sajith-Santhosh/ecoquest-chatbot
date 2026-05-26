# ecoquest-chatbot
EcoQuest Chatbot is a gamified and interactive AI learning platform that transforms structured knowledge into guided lessons, adaptive revision, and dynamically generated quizzes using LLMs.


## React UI (primary frontend)

```bash
cd ecoquest/frontend
npm install
npm run dev
```

Open http://localhost:5173 — API defaults to http://localhost:8000

## Full stack (Docker)

```bash
docker-compose up --build
```

- React UI: http://localhost:5173
- Streamlit UI (legacy): http://localhost:8501
- Backend API: http://localhost:8000

## Local backend + Streamlit (without Docker)

```bash
cd ecoquest
pip install -r backend/requirements.txt
pip install -r streamlit-frontend/requirements.txt
```