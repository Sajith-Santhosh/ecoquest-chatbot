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
| `DATA_DIR` | `./ecoquest/data` | Where the SQLite log file is saved |

---

## 🌐 Opening the App

Once running, open:
```
http://localhost:5173
```

---

## 🧪 Research Experiment — Participant Links

Each participant gets a personalised link containing their unique participant ID.

**Participant ID format:** `eco` + first 4 letters of first name (uppercase) + date of birth in `DDMMYY`

| Name | DOB | Participant ID |
|---|---|---|
| Jane Smith | 01 Jan 1990 | `ecoJANE010190` |
| Michael Brown | 25 Dec 1995 | `ecoMICH251295` |
| Li Wei | 07 Mar 2000 | `ecoLIWE070300` |

**Their link looks like:**
```
http://localhost:5173/?pid=ecoJANE010190
```

Just take the base URL and add `/?pid=PARTICIPANTID` to the end. The chatbot will automatically attach this ID to every message they send, linking their full chat log to their survey responses.

---

## 📥 Downloading Chat Logs

All interactions are stored in `ecoquest/data/ecoquest.db` (or wherever `DATA_DIR` points).

**Export as JSON** (while the app is running):
```
http://localhost:8000/api/logs/export
```

**Download the raw database:**
Grab `ecoquest/data/ecoquest.db` and open it with [DB Browser for SQLite](https://sqlitebrowser.org/) for a full spreadsheet-style view, filterable by participant ID, topic, and timestamp.

---

## 🔧 Troubleshooting

**"Failed to fetch" / connection error** → Backend isn't reachable. Make sure the containers are running (`docker compose ps`) and port 8000 is accessible.

**"Dockerfile not found"** → Wrong folder. `cd` to the root directory (the one containing `compose.yml`).

**Reset progress** → Type `reset` in the chat.
