# How to Run the AI Notes App

Follow these steps after cloning the repository.

---

## Prerequisites

- Git
- Docker Desktop (make sure `docker --version` and `docker compose version` work, and allocate at least **4 GB of RAM** in **Docker Desktop → Settings → Resources** for the local AI model)

---

## 1. Clone the Repository

```bash
git clone https://github.com/jave-d-itechx/ai-notes-app.git
cd ai-notes-app
```

---

## 2. Configure Environment Variables

Copy `.env.example` to `.env`:

Update `.env` with the Docker service configuration:

> **Note:** `DATABASE_URL` uses `db` and `OLLAMA_URL` uses `ollama` because containers communicate by Docker Compose service name, not `localhost`.

---

## 3. Build and Start All Containers

From the project root, run:

```bash
docker compose up --build -d
```

Check that all 4 containers (`db`, `ollama`, `backend`, `frontend`) are running:

```bash
docker compose ps
```

---

## 4. Download the Local AI Model (One-Time Setup)

Pull the Ollama model into the `ollama_data` volume (this only needs to be done once—it persists across restarts):

```bash
docker compose exec ollama ollama pull qwen2.5
```

_(Make sure the pulled model name matches `OLLAMA_MODEL` in your `.env`.)_

---

## 5. Open and Test the App

- **Frontend (Notes App):** http://localhost:3000
- **Backend API:** http://localhost:8000
- **Health Check:** http://localhost:8000/api/health (should show `"database": "connected"` and `"ai": "connected"`)

---

## 6. Stopping and Restarting

To stop the containers (your notes and AI model are preserved in the `pgdata` and `ollama_data` volumes):

```bash
docker compose down
```

To start them again later:

```bash
docker compose up -d
```

---

## Optional: Running Locally Without Docker

If you prefer to run the backend and frontend directly on your machine:

1. Ensure **PostgreSQL** (`notes_db`) and **Ollama** (`ollama pull qwen2.5`) are running locally, and set `DATABASE_URL=postgresql://postgres:1234@localhost:5432/notes_db` and `OLLAMA_URL=http://localhost:11434` in `.env`.
2. **Backend** (from project root):
   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r backend/requirements.txt
   python -m uvicorn backend.app.main:app --reload
   ```
3. **Frontend** (in a second terminal):
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:5173 in your browser.
