from contextlib import asynccontextmanager
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.crud import create_router, delete_router, read_router, update_router
from backend.app.database import Base, engine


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


@app.get("/", tags=["Health"])
def health_check():
    """Verify that the API is running."""
    return {"status": "ok", "message": "Notes App API is running"}
