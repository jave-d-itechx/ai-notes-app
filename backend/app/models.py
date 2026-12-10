from sqlalchemy import Boolean, Column, DateTime, Identity, Integer, String, Text, func, text

from backend.app.database import Base


class Note(Base):
    """SQLAlchemy model matching the `notes` table in notes_db.sql."""

    __tablename__ = "notes"

    notes_id = Column(Integer, Identity(always=True), primary_key=True, index=True)
    notes_header = Column(String(255), nullable=True)
    notes_body = Column(Text, nullable=True)
    auto_save_note = Column(
        Boolean, nullable=False, server_default=text("true"), default=True
    )
    created_at = Column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
