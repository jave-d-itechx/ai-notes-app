from backend.crud.add_notes import router as create_router
from backend.crud.ai_notes import router as ai_router
from backend.crud.delete_notes import router as delete_router
from backend.crud.update_notes import router as update_router
from backend.crud.view_notes import router as read_router

__all__ = [
    "create_router",
    "read_router",
    "update_router",
    "delete_router",
    "ai_router",
]
