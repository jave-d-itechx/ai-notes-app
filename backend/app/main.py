from contextlib import asynccontextmanager
import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from backend.app.ai import check_ai_health
from backend.app.database import Base, engine, get_db
from backend.crud import (
    ai_router,
    create_router,
    delete_router,
    read_router,
    update_router,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Ensure database tables exist on application startup."""
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="AI Notes App API",
    description="FastAPI + PostgreSQL CRUD backend for the Notes App.",
    version="1.0.0",
    lifespan=lifespan,
)

cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(create_router)
app.include_router(read_router)
app.include_router(update_router)
app.include_router(delete_router)
app.include_router(ai_router)


@app.get("/", tags=["Health"])
def root():
    """Verify that the API is running."""
    return {"status": "ok", "message": "Notes App API is running"}


@app.get("/api/health", tags=["Health"])
async def health_check(db: Session = Depends(get_db)):
    """Report database and local AI model connectivity."""
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception as exc:
        db_status = f"error: {exc}"

    ai_status = await check_ai_health()

    return {
        "status": "ok"
        if db_status == "connected" and ai_status == "connected"
        else "degraded",
        "database": db_status,
        "ai": ai_status,
    }
