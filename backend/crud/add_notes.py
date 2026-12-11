from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import Note
from backend.app.schemas import NoteCreate, NoteResponse

router = APIRouter(prefix="/api/notes", tags=["Create"])


@router.post(
    "",
    response_model=NoteResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new note",
)
def create_note(note: NoteCreate, db: Session = Depends(get_db)):
    """Insert a new note into the `notes` table."""
    db_note = Note(
        title=note.title,
        content=note.content,
        auto_save_note=note.auto_save_note,
    )
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    return db_note
