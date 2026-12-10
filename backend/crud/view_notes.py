from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import Note
from backend.app.schemas import NoteResponse

router = APIRouter(prefix="/notes", tags=["Read"])


@router.get(
    "/",
    response_model=List[NoteResponse],
    summary="Get all notes",
)
def read_notes(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Retrieve a paginated list of notes ordered by most recently updated."""
    return (
        db.query(Note)
        .order_by(Note.updated_at.desc(), Note.notes_id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get(
    "/{notes_id}",
    response_model=NoteResponse,
    summary="Get a single note by ID",
)
def read_note(notes_id: int, db: Session = Depends(get_db)):
    """Retrieve a single note by its `notes_id`."""
    note = db.query(Note).filter(Note.notes_id == notes_id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Note with id {notes_id} not found",
        )
    return note
