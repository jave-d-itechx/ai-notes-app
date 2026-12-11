import { useEffect, useState } from "react";

interface AskNotesModalProps {
  isOpen: boolean;
  isLoading: boolean;
  answer: string | null;
  error: string | null;
  onClose: () => void;
  onAsk: (question: string) => void;
}

export function AskNotesModal({
  isOpen,
  isLoading,
  answer,
  error,
  onClose,
  onAsk,
}: AskNotesModalProps) {
  const [question, setQuestion] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setQuestion("");
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;
    onAsk(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-notes-title"
      onClick={() => {
        if (!isLoading) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
              </svg>
            </span>
            <div>
              <h2
                id="ask-notes-title"
                className="text-base font-semibold text-stone-900"
              >
                Ask Your Notes
              </h2>
              <p className="text-xs text-stone-500">
                Ask a question and the AI answers using your saved notes.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            aria-label="Close Ask Your Notes"
            className="rounded-lg p-1 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"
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
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="e.g., What do I need to do today?"
            className="flex-1 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:bg-white focus:ring-2 focus:ring-amber-500/15 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!question.trim() || isLoading}
            className="rounded-xl bg-stone-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Thinking..." : "Ask"}
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        )}

        {answer && (
          <div className="mt-4 max-h-64 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50/80 p-4">
            <h3 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
              Answer
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-stone-800">
              {answer}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
