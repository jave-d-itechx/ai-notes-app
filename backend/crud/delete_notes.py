from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import Note

router = APIRouter(prefix="/api/notes", tags=["Delete"])


@router.delete(
    "/{id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a note by ID",
)
def delete_note(id: int, db: Session = Depends(get_db)):
    """Delete a note from the `notes` table by its `id`."""
    note = db.query(Note).filter(Note.id == id).first()
    if note is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Note with id {id} not found",
        )

    db.delete(note)
    db.commit()
    return {"detail": f"Note {id} deleted successfully", "id": id}
