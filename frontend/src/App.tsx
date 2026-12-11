import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  askNotes,
  createNote,
  deleteNote,
  expandNoteContent,
  fetchNotes,
  generateNoteTags,
  improveNoteWriting,
  suggestNoteText,
  suggestNoteTitle,
  summarizeNote,
  updateNote,
} from "./api/notes";
import Logo from "./assets/notes_logo.png";
import { AskNotesModal } from "./components/AskNotesModal";
import { DeleteConfirmModal } from "./components/DeleteConfirmModal";
import { EmptyNotesLanding } from "./components/EmptyNotesLanding";
import { NoteEditor } from "./components/NoteEditor";
import { Sidebar } from "./components/Sidebar";
import type {
  AiAction,
  Note,
  PendingAiPreview,
  SaveStatus,
} from "./types/note";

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
  const [aiAction, setAiAction] = useState<AiAction>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [pendingPreview, setPendingPreview] = useState<PendingAiPreview | null>(
    null,
  );
  const [isAskModalOpen, setIsAskModalOpen] = useState(false);
  const [askAnswer, setAskAnswer] = useState<string | null>(null);
  const [askError, setAskError] = useState<string | null>(null);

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
          activeIdRef.current = first.id;
          autoSaveRef.current = first.auto_save_note;
          latestDraftRef.current = {
            header: first.title ?? "",
            body: first.content ?? "",
          };
          setActiveNoteId(first.id);
          setHeader(first.title ?? "");
          setBody(first.content ?? "");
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
          title: draft.header,
          content: draft.body,
          auto_save_note: autoSaveFlag,
        });

        setNotes((prev) => [created, ...prev]);

        if (activeIdRef.current === null) {
          activeIdRef.current = created.id;
          setActiveNoteId(created.id);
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
        title: draft.header,
        content: draft.body,
        auto_save_note: autoSaveFlag,
      });

      setNotes((prev) => {
        const remaining = prev.filter((n) => n.id !== updated.id);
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
    if (aiSuggestion) {
      setAiSuggestion(null);
    }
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
                title: latestDraftRef.current.header,
                content: latestDraftRef.current.body,
              }
            : {}),
        });
        setNotes((prev) =>
          prev.map((n) => (n.id === updated.id ? updated : n)),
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
    const nextHeader = note.title ?? "";
    const nextBody = note.content ?? "";
    activeIdRef.current = note.id;
    autoSaveRef.current = note.auto_save_note;
    latestDraftRef.current = { header: nextHeader, body: nextBody };
    setActiveNoteId(note.id);
    setHeader(nextHeader);
    setBody(nextBody);
    setAutoSaveEnabled(note.auto_save_note);
    setIsComposingNew(false);
    setSaveStatus("saved");
    setErrorMessage(null);
    setAiError(null);
    setAiSuggestion(null);
    setPendingPreview(null);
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
    setAiError(null);
    setAiSuggestion(null);
    setPendingPreview(null);
  };

  const requestDeleteNote = (notesId: number) => {
    const target = notes.find((n) => n.id === notesId) ?? null;
    if (target) {
      setNotePendingDelete(target);
    }
  };

  const handleConfirmDelete = async () => {
    if (!notePendingDelete) return;
    const notesId = notePendingDelete.id;
    setIsDeleting(true);

    try {
      await deleteNote(notesId);
      const remaining = notes.filter((n) => n.id !== notesId);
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
          setAiError(null);
          setAiSuggestion(null);
          setPendingPreview(null);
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

  const ensureNoteSavedForAi = async (): Promise<number | null> => {
    clearPendingSave();
    if (activeIdRef.current === null || saveStatus === "unsaved") {
      await persistDraft();
    }
    return activeIdRef.current;
  };

  const handleSummarize = async () => {
    setAiAction("summarize");
    setAiError(null);
    try {
      const id = await ensureNoteSavedForAi();
      if (id === null) return;
      const updated = await summarizeNote(id);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const handleGenerateTags = async () => {
    setAiAction("tags");
    setAiError(null);
    try {
      const id = await ensureNoteSavedForAi();
      if (id === null) return;
      const updated = await generateNoteTags(id);
      setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const handleSuggestText = async () => {
    setAiAction("suggest");
    setAiError(null);
    try {
      const id = await ensureNoteSavedForAi();
      if (id === null) return;
      const res = await suggestNoteText(id, latestDraftRef.current.body);
      setAiSuggestion(res.suggestion);
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const handleInsertSuggestion = () => {
    if (!aiSuggestion) return;
    const separator =
      body && !body.endsWith(" ") && !body.endsWith("\n") ? " " : "";
    const nextBody = `${body}${separator}${aiSuggestion}`;
    setBody(nextBody);
    setAiSuggestion(null);
    scheduleAutoSave(header, nextBody);
  };

  const handleSuggestTitle = async () => {
    setAiAction("title");
    setAiError(null);
    try {
      const id = await ensureNoteSavedForAi();
      if (id === null) return;
      const res = await suggestNoteTitle(id);
      setPendingPreview({
        kind: "title",
        label: "Suggested Title",
        value: res.title,
      });
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const handleImproveWriting = async () => {
    setAiAction("improve");
    setAiError(null);
    try {
      const id = await ensureNoteSavedForAi();
      if (id === null) return;
      const res = await improveNoteWriting(id);
      setPendingPreview({
        kind: "improve",
        label: "Improved Writing",
        value: res.content,
      });
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const handleExpandNote = async () => {
    setAiAction("expand");
    setAiError(null);
    try {
      const id = await ensureNoteSavedForAi();
      if (id === null) return;
      const res = await expandNoteContent(id);
      setPendingPreview({
        kind: "expand",
        label: "Expanded Note",
        value: res.content,
      });
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const handleAcceptPreview = async () => {
    if (!pendingPreview) return;

    if (pendingPreview.kind === "title") {
      const nextTitle = pendingPreview.value;
      setHeader(nextTitle);
      latestDraftRef.current = { ...latestDraftRef.current, header: nextTitle };
    } else {
      const nextBody = pendingPreview.value;
      setBody(nextBody);
      latestDraftRef.current = { ...latestDraftRef.current, body: nextBody };
    }

    setPendingPreview(null);
    await persistDraft();
  };

  const handleAskNotes = async (question: string) => {
    setAiAction("ask");
    setAskError(null);
    try {
      const res = await askNotes(question);
      setAskAnswer(res.answer);
    } catch (err) {
      setAskError(
        err instanceof Error ? err.message : "AI is currently unavailable",
      );
    } finally {
      setAiAction(null);
    }
  };

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return notes;
    return notes.filter((note) => {
      const title = (note.title ?? "").toLowerCase();
      const content = (note.content ?? "").toLowerCase();
      return title.includes(query) || content.includes(query);
    });
  }, [notes, searchQuery]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeNoteId) ?? null,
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
            <img
              src={Logo}
              className="h-7 w-7 rounded-lg shadow-xs"
              alt="Logo"
            />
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
        onOpenAskNotes={() => {
          setAskError(null);
          setIsAskModalOpen(true);
        }}
      />

      {!loading && notes.length === 0 && !isComposingNew ? (
        <EmptyNotesLanding onCreateNew={handleNewNote} />
      ) : (
        <NoteEditor
          activeNoteId={activeNoteId}
          header={header}
          body={body}
          summary={activeNote?.summary ?? null}
          tags={activeNote?.tags ?? null}
          autoSaveEnabled={autoSaveEnabled}
          saveStatus={saveStatus}
          errorMessage={errorMessage}
          aiAction={aiAction}
          aiError={aiError}
          aiSuggestion={aiSuggestion}
          pendingPreview={pendingPreview}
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
          onSummarize={() => void handleSummarize()}
          onSuggestTitle={() => void handleSuggestTitle()}
          onGenerateTags={() => void handleGenerateTags()}
          onImproveWriting={() => void handleImproveWriting()}
          onExpandNote={() => void handleExpandNote()}
          onSuggestText={() => void handleSuggestText()}
          onInsertSuggestion={handleInsertSuggestion}
          onDismissSuggestion={() => setAiSuggestion(null)}
          onAcceptPreview={() => void handleAcceptPreview()}
          onRejectPreview={() => setPendingPreview(null)}
        />
      )}

      {isAskModalOpen && (
        <AskNotesModal
          isOpen={isAskModalOpen}
          isLoading={aiAction === "ask"}
          answer={askAnswer}
          error={askError}
          onClose={() => {
            setIsAskModalOpen(false);
            setAskAnswer(null);
            setAskError(null);
          }}
          onAsk={(q) => void handleAskNotes(q)}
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
