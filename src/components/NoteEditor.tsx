import type { SaveStatus } from "../types/note";

interface NoteEditorProps {
  activeNoteId: number | null;
  header: string;
  body: string;
  autoSaveEnabled: boolean;
  saveStatus: SaveStatus;
  errorMessage: string | null;
  updatedAt: string | null;
  onHeaderChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onToggleAutoSave: () => void;
  onManualSave: () => void;
  onDelete: () => void;
  onRetrySave: () => void;
}

function StatusBadge({
  status,
  autoSaveEnabled,
  onRetry,
}: {
  status: SaveStatus;
  autoSaveEnabled: boolean;
  onRetry: () => void;
}) {
  if (status === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-500" />
        Saving...
      </span>
    );
  }

  if (status === "unsaved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
        <span className="h-1.5 w-1.5 rounded-full bg-stone-400" />
        {autoSaveEnabled ? "Typing..." : "Unsaved changes"}
      </span>
    );
  }

  if (status === "saved") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Saved
      </span>
    );
  }

  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 transition hover:bg-red-100"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
        Save failed — Retry
      </button>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-500">
      {autoSaveEnabled ? "Auto save enabled" : "Auto save off"}
    </span>
  );
}

export function NoteEditor({
  activeNoteId,
  header,
  body,
  autoSaveEnabled,
  saveStatus,
  errorMessage,
  updatedAt,
  onHeaderChange,
  onBodyChange,
  onToggleAutoSave,
  onManualSave,
  onDelete,
  onRetrySave,
}: NoteEditorProps) {
  const trimmedBody = body.trim();
  const wordCount = trimmedBody ? trimmedBody.split(/\s+/).length : 0;
  const charCount = body.length;

  return (
    <main className="flex flex-1 flex-col bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 bg-white/90 px-6 py-3.5 backdrop-blur-xs">
        <div className="flex items-center gap-3">
          <StatusBadge
            status={saveStatus}
            autoSaveEnabled={autoSaveEnabled}
            onRetry={onRetrySave}
          />
          {updatedAt && (
            <span className="hidden text-xs text-stone-400 sm:inline">
              Updated{" "}
              {new Date(updatedAt).toLocaleString(undefined, {
                year: "numeric",
                month: "numeric",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            role="switch"
            aria-checked={autoSaveEnabled}
            onClick={onToggleAutoSave}
            className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              autoSaveEnabled
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100"
                : "bg-stone-100 text-stone-600 ring-1 ring-stone-200 hover:bg-stone-200/70"
            }`}
          >
            <span
              className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                autoSaveEnabled ? "bg-emerald-500" : "bg-stone-300"
              }`}
            >
              <span
                className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition-transform ${
                  autoSaveEnabled ? "translate-x-3.5" : "translate-x-0.5"
                }`}
              />
            </span>
            {autoSaveEnabled ? "Auto save enabled" : "Auto save disabled"}
          </button>

          {!autoSaveEnabled && (
            <button
              type="button"
              onClick={onManualSave}
              disabled={saveStatus === "saving"}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-1.5 text-xs font-medium text-white shadow-xs transition hover:bg-stone-800 disabled:opacity-50"
            >
              Save
            </button>
          )}

          {activeNoteId !== null && (
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-1.5 text-xs font-medium text-stone-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <svg
                className="h-3.5 w-3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth={1.8}
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                />
              </svg>
              Delete
            </button>
          )}
        </div>
      </header>

      {errorMessage && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-2.5 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      <div className="flex w-full max-w-4xl flex-1 flex-col px-6 py-8 sm:px-12 sm:py-10">
        <input
          type="text"
          maxLength={255}
          value={header}
          onChange={(e) => onHeaderChange(e.target.value)}
          placeholder="Note header....."
          className="w-full border-b border-stone-100 bg-transparent pb-4 text-3xl font-bold tracking-tight text-stone-900 placeholder:text-stone-300 focus:border-stone-200 focus:outline-none sm:text-4xl"
        />

        <textarea
          value={body}
          onChange={(e) => onBodyChange(e.target.value)}
          placeholder={
            autoSaveEnabled
              ? "Start writing your note....."
              : "Start writing your note..... Click Save when ready."
          }
          className="mt-6 w-full flex-1 resize-none border-none bg-transparent text-lg leading-8 text-stone-700 placeholder:text-stone-300 focus:outline-none"
        />
      </div>

      <footer className="flex items-center justify-between border-t border-stone-100 px-6 py-2.5 text-xs text-stone-400">
        <span>
          {wordCount} {wordCount === 1 ? "word" : "words"} · {charCount}{" "}
          {charCount === 1 ? "character" : "characters"}
        </span>
      </footer>
    </main>
  );
}
