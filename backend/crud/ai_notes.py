from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.ai import ask_ai
from backend.app.database import get_db
from backend.app.models import Note
from backend.app.schemas import NoteResponse

router = APIRouter(prefix="/api/notes", tags=["AI"])


class SuggestRequest(BaseModel):
    """Optional live content override for next-phrase prediction."""

    content: Optional[str] = None


class SuggestResponse(BaseModel):
    """Response payload for AI text suggestion."""

    id: int
    suggestion: str


def _get_note_or_404(id: int, db: Session) -> Note:
    note = db.query(Note).filter(Note.id == id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Note with id {id} not found",
        )
    return note


@router.post(
    "/{id}/summarize",
    response_model=NoteResponse,
    summary="AI: Summarize a note",
)
async def summarize_note(id: int, db: Session = Depends(get_db)):
    """Generate a 1-3 sentence summary of the note's content and store it."""
    note = _get_note_or_404(id, db)
    if not note.content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot summarize an empty note.",
        )

    prompt = (
        "Summarize the following note clearly in 1 to 3 concise sentences. "
        "Return only the summary.\n\n"
        f"Title: {note.title or 'Untitled'}\n\n{note.content}"
    )
    summary = await ask_ai(prompt)
    note.summary = summary
    note.updated_at = func.now()
    db.commit()
    db.refresh(note)
    return note


@router.post(
    "/{id}/tags",
    response_model=NoteResponse,
    summary="AI: Generate tags for a note",
)
async def generate_tags(id: int, db: Session = Depends(get_db)):
    """Suggest 3-5 comma-separated keywords/tags for the note and store them."""
    note = _get_note_or_404(id, db)
    if not note.content.strip() and not note.title.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot generate tags for an empty note.",
        )

    prompt = (
        "Suggest 3 to 5 short keywords or tags for this note. "
        "Return ONLY a comma-separated list of tags (no bullets, no numbering, no extra text).\n\n"
        f"Title: {note.title or 'Untitled'}\n\n{note.content}"
    )
    raw_tags = await ask_ai(prompt)
    cleaned_tags = ", ".join(
        tag.strip().lstrip("#-• ")
        for tag in raw_tags.replace("\n", ",").split(",")
        if tag.strip()
    )[:255]

    note.tags = cleaned_tags
    note.updated_at = func.now()
    db.commit()
    db.refresh(note)
    return note


@router.post(
    "/{id}/suggest",
    response_model=SuggestResponse,
    summary="AI: Suggest next words or sentence for a note",
)
async def suggest_note_continuation(
    id: int,
    payload: Optional[SuggestRequest] = None,
    db: Session = Depends(get_db),
):
    """Predict a short, natural continuation based on the note's current text."""
    note = _get_note_or_404(id, db)
    text_source = (
        payload.content
        if payload is not None and payload.content is not None
        else note.content
    )
    if not text_source.strip() and not note.title.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Write a few words first to get a suggestion.",
        )

    prompt = (
        "Continue the following note naturally with 1 short phrase or sentence. "
        "Return ONLY the continuation text without repeating what is already written or adding quotes.\n\n"
        f"Title: {note.title or 'Untitled'}\n\n{text_source}"
    )
    suggestion = await ask_ai(prompt)
    return SuggestResponse(id=note.id, suggestion=suggestion.strip())
