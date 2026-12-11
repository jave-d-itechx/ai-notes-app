from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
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


class TitlePreviewResponse(BaseModel):
    """Preview payload for AI-suggested title."""

    id: int
    title: str


class ContentPreviewResponse(BaseModel):
    """Preview payload for AI-improved or AI-expanded note content."""

    id: int
    content: str


class AskNotesRequest(BaseModel):
    """Question payload for Ask Your Notes."""

    question: str = Field(..., min_length=1, max_length=1000)


class AskNotesResponse(BaseModel):
    """Answer payload for Ask Your Notes."""

    question: str
    answer: str


def _get_note_or_404(id: int, db: Session) -> Note:
    note = db.query(Note).filter(Note.id == id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Note with id {id} not found",
        )
    return note


def _require_non_empty_content(note: Note, action: str) -> None:
    if not note.content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot {action} an empty note.",
        )


@router.post(
    "/ask",
    response_model=AskNotesResponse,
    summary="AI (Bonus): Ask a question across all saved notes",
)
async def ask_your_notes(
    payload: AskNotesRequest,
    db: Session = Depends(get_db),
):
    """Answer a user question using the content of all saved notes."""
    question = payload.question.strip()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please enter a question.",
        )

    notes = (
        db.query(Note)
        .order_by(Note.updated_at.desc(), Note.id.desc())
        .limit(30)
        .all()
    )
    if not notes:
        return AskNotesResponse(
            question=question,
            answer="You don't have any saved notes yet. Create a note first and ask again!",
        )

    notes_context = "\n\n---\n\n".join(
        f"Title: {n.title or 'Untitled Note'}\nContent:\n{n.content}"
        for n in notes
        if n.title.strip() or n.content.strip()
    )

    prompt = (
        "You are a helpful assistant for a personal Notes app. "
        "Answer the user's question using ONLY the saved notes provided below. "
        "If the answer is not in the notes, say clearly that you couldn't find it in the saved notes.\n\n"
        f"SAVED NOTES:\n{notes_context}\n\n"
        f"QUESTION: {question}"
    )
    answer = await ask_ai(prompt)
    return AskNotesResponse(question=question, answer=answer)


@router.post(
    "/{id}/summarize",
    response_model=NoteResponse,
    summary="AI: Summarize a note",
)
async def summarize_note(id: int, db: Session = Depends(get_db)):
    """Generate a 1-3 sentence summary of the note's content and store it."""
    note = _get_note_or_404(id, db)
    _require_non_empty_content(note, "summarize")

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
    "/{id}/title",
    response_model=TitlePreviewResponse,
    summary="AI: Suggest a short title for a note",
)
async def suggest_title(id: int, db: Session = Depends(get_db)):
    """Generate a short, descriptive title based on the note's content."""
    note = _get_note_or_404(id, db)
    _require_non_empty_content(note, "suggest a title for")

    prompt = (
        "Generate a short, clear title (3 to 7 words) for the following note. "
        "Return ONLY the title text without quotes or punctuation at the end.\n\n"
        f"{note.content}"
    )
    raw_title = await ask_ai(prompt)
    cleaned_title = raw_title.strip().strip("\"'").splitlines()[0][:255]
    return TitlePreviewResponse(id=note.id, title=cleaned_title)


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
    "/{id}/improve",
    response_model=ContentPreviewResponse,
    summary="AI: Improve writing and fix grammar",
)
async def improve_writing(id: int, db: Session = Depends(get_db)):
    """Fix grammar and make the note's content clearer."""
    note = _get_note_or_404(id, db)
    _require_non_empty_content(note, "improve")

    prompt = (
        "Fix grammar, spelling, and clarity in the following note while keeping the original meaning and tone. "
        "Return ONLY the improved note text without any commentary.\n\n"
        f"{note.content}"
    )
    improved = await ask_ai(prompt)
    return ContentPreviewResponse(id=note.id, content=improved)


@router.post(
    "/{id}/expand",
    response_model=ContentPreviewResponse,
    summary="AI: Expand bullet points into full sentences",
)
async def expand_note(id: int, db: Session = Depends(get_db)):
    """Turn short bullet points or brief notes into full sentences."""
    note = _get_note_or_404(id, db)
    _require_non_empty_content(note, "expand")

    prompt = (
        "Expand the following short notes or bullet points into clear, complete, well-structured sentences/paragraphs. "
        "Return ONLY the expanded note text without any preamble.\n\n"
        f"Title: {note.title or 'Untitled'}\n\n{note.content}"
    )
    expanded = await ask_ai(prompt)
    return ContentPreviewResponse(id=note.id, content=expanded)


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
