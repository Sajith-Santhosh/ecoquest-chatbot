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

## ⚙️ Configuration (Optional)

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
| `API_BASE_URL` | *(auto-detected)* | Backend URL (leave blank in Codespaces) |
| `DATA_DIR` | `./ecoquest/data` | Where the SQLite log file is saved |

---

## 🌐 Running in GitHub Codespaces

After `docker compose up --build -d`, go to the **Ports** tab and set both Port `5173` and Port `8000` to **Public**. Then open the Port 5173 link.

To run with a participant ID (for the research experiment):

```
https://your-codespace-5173.app.github.dev/?pid=JANE010190
```

---

## 📥 Downloading Chat Logs

All chat interactions are stored in `ecoquest/data/ecoquest.db` (or wherever `DATA_DIR` points).

**Option 1 — Export as JSON** (while the app is running):
```
http://localhost:8000/api/logs/export
```

**Option 2 — Download the database file directly:**
Right-click `ecoquest/data/ecoquest.db` in the file explorer → Download. Open it with [DB Browser for SQLite](https://sqlitebrowser.org/).

---

## 🔧 Troubleshooting

**"Failed to fetch" / CORS error** → Port 8000 isn't public. Go to the Ports tab and set it to Public.

**"Dockerfile not found"** → You're in the wrong folder. `cd` back to the root (the folder with `compose.yml`).

**Want to reset your progress?** → Type `reset` in the chat.