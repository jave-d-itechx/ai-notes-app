import { useRef } from "react";
import type { AiAction, PendingAiPreview, SaveStatus } from "../types/note";

interface NoteEditorProps {
  activeNoteId: number | null;
  header: string;
  body: string;
  summary: string | null;
  tags: string | null;
  autoSaveEnabled: boolean;
  saveStatus: SaveStatus;
  errorMessage: string | null;
  aiAction: AiAction;
  aiError: string | null;
  aiSuggestion: string | null;
  pendingPreview: PendingAiPreview | null;
  updatedAt: string | null;
  onHeaderChange: (value: string) => void;
  onBodyChange: (value: string) => void;
  onToggleAutoSave: () => void;
  onManualSave: () => void;
  onDelete: () => void;
  onRetrySave: () => void;
  onSummarize: () => void;
  onSuggestTitle: () => void;
  onGenerateTags: () => void;
  onImproveWriting: () => void;
  onExpandNote: () => void;
  onSuggestText: () => void;
  onInsertSuggestion: () => void;
  onDismissSuggestion: () => void;
  onAcceptPreview: () => void;
  onRejectPreview: () => void;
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
  summary,
  tags,
  autoSaveEnabled,
  saveStatus,
  errorMessage,
  aiAction,
  aiError,
  aiSuggestion,
  pendingPreview,
  updatedAt,
  onHeaderChange,
  onBodyChange,
  onToggleAutoSave,
  onManualSave,
  onDelete,
  onRetrySave,
  onSummarize,
  onSuggestTitle,
  onGenerateTags,
  onImproveWriting,
  onExpandNote,
  onSuggestText,
  onInsertSuggestion,
  onDismissSuggestion,
  onAcceptPreview,
  onRejectPreview,
}: NoteEditorProps) {
  const mirrorRef = useRef<HTMLDivElement | null>(null);

  const trimmedBody = body.trim();
  const wordCount = trimmedBody ? trimmedBody.split(/\s+/).length : 0;
  const charCount = body.length;
  const parsedTags = tags
    ? tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];
  const isAiBusy = aiAction !== null;
  const canRunAi = Boolean(trimmedBody || header.trim());

  const suggestionSeparator =
    body && !body.endsWith(" ") && !body.endsWith("\n") ? " " : "";

  const handleTextareaScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (mirrorRef.current) {
      mirrorRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
  ) => {
    if (!aiSuggestion) return;

    if (e.key === "Tab") {
      e.preventDefault();
      onInsertSuggestion();
    } else if (e.key === "Escape") {
      e.preventDefault();
      onDismissSuggestion();
    }
  };

  return (
    <main className="flex flex-1 flex-col overflow-hidden bg-white">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200/80 bg-white/95 px-6 py-3.5 backdrop-blur-xs">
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

        <div className="flex flex-wrap items-center gap-2">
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

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-stone-50/70 px-6 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold tracking-wide text-stone-500 uppercase">
            <svg
              className="h-3.5 w-3.5 text-amber-500"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
            AI Tools
          </span>

          <button
            type="button"
            disabled={!trimmedBody || isAiBusy}
            onClick={onSummarize}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 shadow-2xs transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiAction === "summarize" ? "Summarizing..." : "Summarize"}
          </button>

          <button
            type="button"
            disabled={!trimmedBody || isAiBusy}
            onClick={onSuggestTitle}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition hover:border-stone-300 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiAction === "title" ? "Titling..." : "Suggest Title"}
          </button>

          <button
            type="button"
            disabled={!canRunAi || isAiBusy}
            onClick={onGenerateTags}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition hover:border-stone-300 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiAction === "tags" ? "Tagging..." : "Generate Tags"}
          </button>

          <button
            type="button"
            disabled={!trimmedBody || isAiBusy}
            onClick={onImproveWriting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition hover:border-stone-300 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiAction === "improve" ? "Improving..." : "Improve Writing"}
          </button>

          <button
            type="button"
            disabled={!trimmedBody || isAiBusy}
            onClick={onExpandNote}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition hover:border-stone-300 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiAction === "expand" ? "Expanding..." : "Expand Note"}
          </button>

          <button
            type="button"
            disabled={!canRunAi || isAiBusy}
            onClick={onSuggestText}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 shadow-2xs transition hover:border-stone-300 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {aiAction === "suggest" ? "Predicting..." : "Suggest Next"}
          </button>
        </div>

        {aiSuggestion && (
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span>
              Press{" "}
              <kbd className="rounded border border-stone-300 bg-white px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-700">
                Tab
              </kbd>{" "}
              to accept or keep typing to dismiss
            </span>
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="border-b border-red-200 bg-red-50 px-6 py-2.5 text-sm text-red-700">
          {errorMessage}
        </div>
      )}

      {aiError && (
        <div className="border-b border-amber-200 bg-amber-50 px-6 py-2.5 text-sm text-amber-800">
          {aiError}
        </div>
      )}

      <div className="flex flex-1 flex-col overflow-y-auto">
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-6 py-8 sm:px-12 sm:py-10">
          <input
            type="text"
            maxLength={255}
            value={header}
            onChange={(e) => onHeaderChange(e.target.value)}
            placeholder="Note header....."
            className="w-full border-b border-stone-100 bg-transparent pb-4 text-3xl font-bold tracking-tight text-stone-900 placeholder:text-stone-300 focus:border-stone-200 focus:outline-none sm:text-4xl"
          />

          {(parsedTags.length > 0 || summary || pendingPreview) && (
            <div className="mt-4 space-y-3">
              {pendingPreview && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-wider text-emerald-800 uppercase">
                      {pendingPreview.label} — Preview
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onAcceptPreview}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={onRejectPreview}
                        className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 transition hover:bg-stone-100"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed whitespace-pre-wrap text-stone-800">
                    {pendingPreview.value}
                  </p>
                </div>
              )}

              {parsedTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {parsedTags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 shadow-2xs"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              {summary && (
                <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 p-4 shadow-xs">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-amber-500 text-white">
                      <svg
                        className="h-3 w-3"
                        fill="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                      </svg>
                    </span>
                    <h3 className="text-xs font-bold tracking-wider text-amber-900 uppercase">
                      AI Summary
                    </h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-stone-700">
                    {summary}
                  </p>
                </div>
              )}
            </div>
          )}

          <div className="relative mt-6 min-h-64 flex-1">
            {aiSuggestion && (
              <div
                ref={mirrorRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden text-lg leading-8 break-words whitespace-pre-wrap"
              >
                <span className="text-transparent">{body}</span>
                <span className="text-stone-400">
                  {suggestionSeparator}
                  {aiSuggestion}
                </span>
                <span className="ml-2 inline-flex items-center rounded border border-stone-200 bg-stone-100 px-1.5 py-0.5 align-middle font-sans text-[11px] font-semibold text-stone-500">
                  Tab
                </span>
              </div>
            )}

            <textarea
              value={body}
              onChange={(e) => onBodyChange(e.target.value)}
              onScroll={handleTextareaScroll}
              onKeyDown={handleTextareaKeyDown}
              placeholder={
                autoSaveEnabled
                  ? "Start writing your note....."
                  : "Start writing your note..... Click Save when ready."
              }
              className="relative z-10 h-full min-h-64 w-full resize-none border-none bg-transparent text-lg leading-8 text-stone-700 caret-stone-900 placeholder:text-stone-300 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <footer className="flex items-center justify-between border-t border-stone-100 px-6 py-2.5 text-xs text-stone-400">
        <span>
          {wordCount} {wordCount === 1 ? "word" : "words"} · {charCount}{" "}
          {charCount === 1 ? "character" : "characters"}
        </span>
        {autoSaveEnabled && (
          <span className="hidden sm:inline">Auto-saving every 500ms</span>
        )}
      </footer>
    </main>
  );
}
