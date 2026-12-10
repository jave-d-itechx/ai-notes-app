import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createNote, deleteNote, fetchNotes, updateNote } from "./api/notes";
import Logo from "./assets/notes_logo.png";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import { EmptyNotesLanding } from "./components/EmptyNotesLanding";
import { NoteEditor } from "./components/NoteEditor";
import { Sidebar } from "./components/Sidebar";
import type { Note, SaveStatus } from "./types/note";

const AUTO_SAVE_DELAY_MS = 500;

export function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<number | null>(null);
  const [header, setHeader] = useState("");
  const [body, setBody] = useState("");
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notePendingDelete, setNotePendingDelete] = useState<Note | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isComposingNew, setIsComposingNew] = useState(false);

  const activeIdRef = useRef<number | null>(null);
  const autoSaveRef = useRef(true);
  const latestDraftRef = useRef({ header: "", body: "" });
  const inFlightCreateRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);

  const clearPendingSave = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialNotes() {
      try {
        const data = await fetchNotes();
        if (!isMounted) return;
        setNotes(data);
        if (data.length > 0) {
          const first = data[0];
          activeIdRef.current = first.notes_id;
          autoSaveRef.current = first.auto_save_note;
          latestDraftRef.current = {
            header: first.notes_header ?? "",
            body: first.notes_body ?? "",
          };
          setActiveNoteId(first.notes_id);
          setHeader(first.notes_header ?? "");
          setBody(first.notes_body ?? "");
          setAutoSaveEnabled(first.auto_save_note);
          setSaveStatus("saved");
        }
      } catch (err) {
        if (!isMounted) return;
        setErrorMessage(
          err instanceof Error
            ? `Could not connect to backend: ${err.message}`
            : "Could not connect to backend",
        );
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadInitialNotes();
    return () => {
      isMounted = false;
      clearPendingSave();
    };
  }, [clearPendingSave]);

  const persistDraft = useCallback(async () => {
    const draft = latestDraftRef.current;
    const targetId = activeIdRef.current;
    const autoSaveFlag = autoSaveRef.current;

    if (targetId === null) {
      if (!draft.header.trim() && !draft.body.trim()) {
        setSaveStatus("idle");
        return;
      }
      if (inFlightCreateRef.current) {
        return;
      }

      inFlightCreateRef.current = true;
      setSaveStatus("saving");
      setErrorMessage(null);

      try {
        const created = await createNote({
          notes_header: draft.header || null,
          notes_body: draft.body || null,
          auto_save_note: autoSaveFlag,
        });

        setNotes((prev) => [created, ...prev]);

        if (activeIdRef.current === null) {
          activeIdRef.current = created.notes_id;
          setActiveNoteId(created.notes_id);
        }

        const changedWhileSaving =
          latestDraftRef.current.header !== draft.header ||
          latestDraftRef.current.body !== draft.body;

        if (changedWhileSaving) {
          void persistDraft();
        } else {
          setSaveStatus("saved");
        }
      } catch (err) {
        setSaveStatus("error");
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to create note",
        );
      } finally {
        inFlightCreateRef.current = false;
      }
      return;
    }

    setSaveStatus("saving");
    setErrorMessage(null);

    try {
      const updated = await updateNote(targetId, {
        notes_header: draft.header || null,
        notes_body: draft.body || null,
        auto_save_note: autoSaveFlag,
      });

      setNotes((prev) => {
        const remaining = prev.filter((n) => n.notes_id !== updated.notes_id);
        return [updated, ...remaining];
      });

      const changedWhileSaving =
        latestDraftRef.current.header !== draft.header ||
        latestDraftRef.current.body !== draft.body;

      if (!changedWhileSaving) {
        setSaveStatus("saved");
      }
    } catch (err) {
      setSaveStatus("error");
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update note",
      );
    }
  }, []);

  const scheduleAutoSave = useCallback(
    (nextHeader: string, nextBody: string) => {
      latestDraftRef.current = { header: nextHeader, body: nextBody };
      setSaveStatus("unsaved");
      clearPendingSave();

      if (!autoSaveRef.current) {
        return;
      }

      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void persistDraft();
      }, AUTO_SAVE_DELAY_MS);
    },
    [clearPendingSave, persistDraft],
  );

  const handleHeaderChange = (value: string) => {
    setHeader(value);
    scheduleAutoSave(value, body);
  };

  const handleBodyChange = (value: string) => {
    setBody(value);
    scheduleAutoSave(header, value);
  };

  const handleToggleAutoSave = async () => {
    const nextValue = !autoSaveRef.current;
    autoSaveRef.current = nextValue;
    setAutoSaveEnabled(nextValue);

    if (!nextValue) {
      clearPendingSave();
    }

    if (activeIdRef.current !== null) {
      try {
        const updated = await updateNote(activeIdRef.current, {
          auto_save_note: nextValue,
          ...(nextValue
            ? {
                notes_header: latestDraftRef.current.header || null,
                notes_body: latestDraftRef.current.body || null,
              }
            : {}),
        });
        setNotes((prev) =>
          prev.map((n) => (n.notes_id === updated.notes_id ? updated : n)),
        );
        if (nextValue) {
          setSaveStatus("saved");
        }
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to update auto-save setting",
        );
      }
      return;
    }

    if (
      nextValue &&
      (latestDraftRef.current.header.trim() ||
        latestDraftRef.current.body.trim())
    ) {
      void persistDraft();
    }
  };

  const handleSelectNote = (note: Note) => {
    clearPendingSave();
    const nextHeader = note.notes_header ?? "";
    const nextBody = note.notes_body ?? "";
    activeIdRef.current = note.notes_id;
    autoSaveRef.current = note.auto_save_note;
    latestDraftRef.current = { header: nextHeader, body: nextBody };
    setActiveNoteId(note.notes_id);
    setHeader(nextHeader);
    setBody(nextBody);
    setAutoSaveEnabled(note.auto_save_note);
    setIsComposingNew(false);
    setSaveStatus("saved");
    setErrorMessage(null);
  };

  const handleNewNote = () => {
    clearPendingSave();
    activeIdRef.current = null;
    autoSaveRef.current = true;
    latestDraftRef.current = { header: "", body: "" };
    setActiveNoteId(null);
    setHeader("");
    setBody("");
    setAutoSaveEnabled(true);
    setIsComposingNew(true);
    setSaveStatus("idle");
    setErrorMessage(null);
  };

  const requestDeleteNote = (notesId: number) => {
    const target = notes.find((n) => n.notes_id === notesId) ?? null;
    if (target) {
      setNotePendingDelete(target);
    }
  };

  const handleConfirmDelete = async () => {
    if (!notePendingDelete) return;
    const notesId = notePendingDelete.notes_id;
    setIsDeleting(true);

    try {
      await deleteNote(notesId);
      const remaining = notes.filter((n) => n.notes_id !== notesId);
      setNotes(remaining);
      setNotePendingDelete(null);

      if (activeIdRef.current === notesId) {
        clearPendingSave();
        if (remaining.length > 0) {
          handleSelectNote(remaining[0]);
        } else {
          activeIdRef.current = null;
          autoSaveRef.current = true;
          latestDraftRef.current = { header: "", body: "" };
          setActiveNoteId(null);
          setHeader("");
          setBody("");
          setAutoSaveEnabled(true);
          setIsComposingNew(false);
          setSaveStatus("idle");
          setErrorMessage(null);
        }
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete note",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return notes;
    return notes.filter((note) => {
      const title = (note.notes_header ?? "").toLowerCase();
      const content = (note.notes_body ?? "").toLowerCase();
      return title.includes(query) || content.includes(query);
    });
  }, [notes, searchQuery]);

  const activeNote = useMemo(
    () => notes.find((n) => n.notes_id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  return (
    <div className="flex h-screen flex-col bg-stone-50 text-stone-900 md:flex-row">
      <div className="flex items-center justify-between border-b border-stone-200 bg-stone-50 px-4 py-2.5 md:hidden">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsSidebarOpen(true)}
            aria-label="Open notes sidebar"
            className="rounded-lg p-1.5 text-stone-700 transition hover:bg-stone-200/70"
          >
            <svg
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
              />
            </svg>
          </button>

          <div className="flex items-center gap-2">
            <img src={Logo} className="h-7 w-7 rounded-lg shadow-xs" alt="Logo" />
            <div>
              <h1 className="text-sm font-semibold leading-tight text-stone-900">
                Notes
              </h1>
              <p className="text-[11px] leading-tight text-stone-500">
                {notes.length} {notes.length === 1 ? "note" : "notes"}
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleNewNote}
          className="inline-flex items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-stone-800 active:scale-[0.98]"
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
          New
        </button>
      </div>

      <Sidebar
        notes={filteredNotes}
        activeNoteId={activeNoteId}
        searchQuery={searchQuery}
        loading={loading}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onSearchChange={setSearchQuery}
        onSelectNote={handleSelectNote}
        onNewNote={handleNewNote}
        onDeleteNote={requestDeleteNote}
      />

      {!loading && notes.length === 0 && !isComposingNew ? (
        <EmptyNotesLanding onCreateNew={handleNewNote} />
      ) : (
        <NoteEditor
          activeNoteId={activeNoteId}
          header={header}
          body={body}
          autoSaveEnabled={autoSaveEnabled}
          saveStatus={saveStatus}
          errorMessage={errorMessage}
          updatedAt={activeNote?.updated_at ?? null}
          onHeaderChange={handleHeaderChange}
          onBodyChange={handleBodyChange}
          onToggleAutoSave={() => void handleToggleAutoSave()}
          onManualSave={() => void persistDraft()}
          onDelete={() => {
            if (activeNoteId !== null) {
              requestDeleteNote(activeNoteId);
            }
          }}
          onRetrySave={() => void persistDraft()}
        />
      )}

      <DeleteConfirmModal
        note={notePendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setNotePendingDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

export default App;
