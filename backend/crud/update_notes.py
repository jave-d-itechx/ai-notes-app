from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import Note
from backend.app.schemas import NoteResponse, NoteUpdate

router = APIRouter(prefix="/notes", tags=["Update"])


def _apply_note_update(
    notes_id: int, payload: NoteUpdate, db: Session, *, exclude_unset: bool
) -> Note:
    """Apply full or partial updates to an existing note and bump `updated_at`."""
    note = db.query(Note).filter(Note.notes_id == notes_id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Note with id {notes_id} not found",
        )

    updates = payload.model_dump(exclude_unset=exclude_unset)
    for field, value in updates.items():
        setattr(note, field, value)

    note.updated_at = func.now()
    db.commit()
    db.refresh(note)
    return note


@router.put(
    "/{notes_id}",
    response_model=NoteResponse,
    summary="Replace a note by ID",
)
def update_note(notes_id: int, note: NoteUpdate, db: Session = Depends(get_db)):
    """Replace `notes_header` and `notes_body` for an existing note."""
    return _apply_note_update(notes_id, note, db, exclude_unset=False)


@router.patch(
    "/{notes_id}",
    response_model=NoteResponse,
    summary="Partially update a note by ID",
)
def patch_note(notes_id: int, note: NoteUpdate, db: Session = Depends(get_db)):
    """Update only the provided fields on an existing note."""
    return _apply_note_update(notes_id, note, db, exclude_unset=True)
