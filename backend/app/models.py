from sqlalchemy import Boolean, Column, DateTime, Identity, Integer, String, Text, func, text

from backend.app.database import Base


class Note(Base):
    """SQLAlchemy model matching the `notes` table specification."""

    __tablename__ = "notes"

    id = Column(Integer, Identity(always=True), primary_key=True, index=True)
    title = Column(String(255), nullable=False, server_default=text("''"), default="")
    content = Column(Text, nullable=False, server_default=text("''"), default="")
    summary = Column(Text, nullable=True)
    tags = Column(String(255), nullable=True)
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
