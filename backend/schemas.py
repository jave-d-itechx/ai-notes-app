from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class NoteBase(BaseModel):
    """Shared fields for Note payloads."""

    notes_header: Optional[str] = Field(default=None, max_length=255)
    notes_body: Optional[str] = None


class NoteCreate(NoteBase):
    """Payload for creating a new note."""

    pass


class NoteUpdate(NoteBase):
    """Payload for updating an existing note."""

    pass


class NoteResponse(NoteBase):
    """Response schema returned for a note record."""

    notes_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
