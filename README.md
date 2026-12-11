# Dockerized AI Notes App

A full-stack, containerized Notes application built for **ITE 386 – Cloud Computing (Activity 1)**. Users can create, view, search, edit (with auto-save and a per-note toggle), and delete notes, enhanced with local AI features powered by **Ollama** (`qwen2.5`).

---

## Features

### Notes CRUD

- **Create** notes with a title and content (`POST /api/notes`)
- **List** all notes ordered newest first (`GET /api/notes`) with real-time search
- **View** a single note (`GET /api/notes/{id}`)
- **Edit** notes (`PUT` / `PATCH /api/notes/{id}`) with 500ms auto-save or manual save toggle
- **Delete** notes with a confirmation modal (`DELETE /api/notes/{id}`)

### Local AI Features (Ollama)

- **Summarize Note** — generates a 1–3 sentence summary (`POST /api/notes/{id}/summarize`)
- **Suggest Title** — proposes a short title with Accept / Reject preview (`POST /api/notes/{id}/title`)
- **Generate Tags** — suggests 3–5 keyword tags (`POST /api/notes/{id}/tags`)
- **Improve Writing** — fixes grammar and clarity with Accept / Reject preview (`POST /api/notes/{id}/improve`)
- **Expand Note** — expands short bullet points into full sentences with Accept / Reject preview (`POST /api/notes/{id}/expand`)
- **Suggest Next** — predicts an inline continuation (`Tab` to accept, keep typing to dismiss) (`POST /api/notes/{id}/suggest`)
- **Ask Your Notes** — answers questions using the content of your saved notes (`POST /api/notes/ask`)

### System & Health

- **Health Check** (`GET /api/health`) reports PostgreSQL and Ollama connectivity.
- **Graceful AI Fallback** — if Ollama is unavailable or slow, the app displays a friendly message while normal notes CRUD continues working.

---

## Tech Stack

| Layer          | Technology                                                |
| -------------- | --------------------------------------------------------- |
| **Frontend**   | React 19, TypeScript, Vite, Tailwind CSS v4               |
| **Backend**    | FastAPI (Python 3.12), SQLAlchemy, Pydantic, HTTPX        |
| **Database**   | PostgreSQL 16 (persisted via `pgdata` Docker volume)      |
| **AI Runtime** | Ollama (local, persisted via `ollama_data` Docker volume) |
| **AI Model**   | `qwen2.5` / `qwen2.5:1.5b` (no paid or online AI APIs)    |
| **Containers** | Docker & Docker Compose                                   |

---

## Architecture

```
Web Browser (http://localhost:3000)
      │
      ▼
  frontend (React + Vite :3000)
      │
      ▼
  backend (FastAPI :8000) ──▶ db (PostgreSQL :5432, volume: pgdata)
      │
      └──▶ ollama (Ollama :11434, volume: ollama_data)
```

The frontend communicates **only** with the FastAPI backend; the backend is the only service that communicates with PostgreSQL and Ollama using Docker service names (`db` and `ollama`).

---

## Project Structure

```text
├── docker-compose.yml
├── .env.example
├── .gitignore
├── how-to-run.md
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── notes_db.sql
│   ├── app/
│   │   ├── main.py         # FastAPI app, CORS, and /api/health
│   │   ├── database.py     # SQLAlchemy engine & session
│   │   ├── models.py       # Note table definition
│   │   ├── schemas.py      # Pydantic request/response schemas
│   │   └── ai.py           # Ollama HTTPX client & health check
│   └── crud/
│       ├── add_notes.py    # Create note endpoint
│       ├── view_notes.py   # Read notes endpoints
│       ├── update_notes.py # Update note endpoints
│       ├── delete_notes.py # Delete note endpoint
│       └── ai_notes.py     # AI endpoints
└── frontend/
    ├── Dockerfile
    ├── package.json
    └── src/
        ├── App.tsx
        ├── api/notes.ts
        ├── types/note.ts
        └── components/
```

---

## Getting Started

See [how-to-run.md](./how-to-run.md) for step-by-step instructions to clone and run the project.
