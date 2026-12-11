from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import Note
from backend.app.schemas import NoteResponse

router = APIRouter(prefix="/api/notes", tags=["Read"])


@router.get(
    "",
    response_model=List[NoteResponse],
    summary="List all notes (newest first)",
)
def read_notes(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
):
    """Retrieve a paginated list of notes ordered newest first."""
    return (
        db.query(Note)
        .order_by(Note.updated_at.desc(), Note.id.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


@router.get(
    "/{id}",
    response_model=NoteResponse,
    summary="Get one note by ID",
)
def read_note(id: int, db: Session = Depends(get_db)):
    """Retrieve a single note by its `id`."""
    note = db.query(Note).filter(Note.id == id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Note with id {id} not found",
        )
    return note
