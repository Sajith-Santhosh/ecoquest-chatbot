# 🌱 EcoQuest — Renewable Energy Learning Chatbot (Team 1)

An interactive chatbot that teaches Solar, Wind, Hydro, and Geothermal energy through quizzes and mini-challenges.

---

## 🚀 Running the App

Make sure you're in the root project folder (the one containing `compose.yml`), then run:

```bash
docker compose up --build -d
```

That's it. Docker handles everything — no manual installs needed.

To stop:

```bash
docker compose down
```

---

## ⚙️ Configuration

Copy the example env file and fill in your API key:

```bash
cp .env.example .env
```

The defaults work out of the box. You only need to set `CHAT_AI_API_KEY`.

| Variable | Default | What it does |
|---|---|---|
| `CHAT_AI_API_KEY` | *(required)* | Your LLM API key |
| `API_PORT` | `8000` | Backend port |
| `UI_PORT` | `5173` | Frontend port |
| `API_BASE_URL` | *(leave blank)* | Backend URL, auto-detected if empty |

---

## 🌐 Opening the App

Once running, open:
```
http://localhost:5173
```

---

## 🔧 Troubleshooting

**"Failed to fetch" / connection error** → Backend isn't reachable. Make sure the containers are running (`docker compose ps`) and port 8000 is accessible.

**"Dockerfile not found"** → Wrong folder. `cd` to the root directory (the one containing `compose.yml`).

**Reset progress** → Type `reset` in the chat.
