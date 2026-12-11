from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class NoteBase(BaseModel):
    """Shared fields for Note payloads."""

    title: str = Field(default="", max_length=255)
    content: str = ""


class NoteCreate(NoteBase):
    """Payload for creating a new note."""

    auto_save_note: bool = True


class NoteUpdate(BaseModel):
    """Payload for updating an existing note."""

    title: Optional[str] = Field(default=None, max_length=255)
    content: Optional[str] = None
    summary: Optional[str] = None
    tags: Optional[str] = Field(default=None, max_length=255)
    auto_save_note: Optional[bool] = None


class NoteResponse(NoteBase):
    """Response schema returned for a note record."""

    id: int
    summary: Optional[str] = None
    tags: Optional[str] = None
    auto_save_note: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
