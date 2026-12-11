import type { Note } from "../types/note";
import Logo from "../assets/notes_logo.png";

interface SidebarProps {
  notes: Note[];
  activeNoteId: number | null;
  searchQuery: string;
  loading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onSearchChange: (query: string) => void;
  onSelectNote: (note: Note) => void;
  onNewNote: () => void;
  onDeleteNote: (notesId: number) => void;
  onOpenAskNotes: () => void;
}

function formatDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function Sidebar({
  notes,
  activeNoteId,
  searchQuery,
  loading,
  isOpen,
  onClose,
  onSearchChange,
  onSelectNote,
  onNewNote,
  onDeleteNote,
  onOpenAskNotes,
}: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-950/40 backdrop-blur-[1px] md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-full w-80 max-w-[85vw] flex-col border-r border-stone-200 bg-stone-50 transition-transform duration-200 ease-out md:static md:z-auto md:translate-x-0 md:shrink-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl shadow-xs">
              <img src={Logo} className="h-9 w-9 rounded-xl object-cover shadow-xs" alt="Logo" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-stone-900">Notes</h1>
              <p className="text-xs text-stone-500">
                {notes.length} {notes.length === 1 ? "note" : "notes"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                onNewNote();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-medium text-white shadow-xs transition hover:bg-stone-800 active:scale-[0.98]"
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

            <button
              type="button"
              onClick={onClose}
              aria-label="Close sidebar"
              className="rounded-lg p-1.5 text-stone-500 transition hover:bg-stone-200/70 hover:text-stone-800 md:hidden"
            >
              <svg
                className="h-4 w-4"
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
        </div>

      <div className="space-y-2 border-b border-stone-200 px-3 py-3">
        <div className="relative">
          <svg
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 105.25 5.25a7.5 7.5 0 0011.4 11.4z"
            />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes..."
            className="w-full rounded-xl border border-stone-200 bg-white py-2 pr-8 pl-9 text-sm text-stone-800 placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/15 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenAskNotes();
            onClose();
          }}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
        >
          <svg
            className="h-3.5 w-3.5 text-amber-600"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
          </svg>
          Ask Your Notes
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {loading ? (
          <div className="space-y-2 p-2">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-18 animate-pulse rounded-lg bg-stone-200/70"
              />
            ))}
          </div>
        ) : notes.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-sm font-medium text-stone-600">
              {searchQuery ? "No matching notes" : "No notes yet"}
            </p>
            <p className="mt-1 text-xs text-stone-400">
              {searchQuery
                ? "Try a different search term."
                : "Start typing on the right to auto-create your first note."}
            </p>
          </div>
        ) : (
          <ul className="space-y-1">
            {notes.map((note) => {
              const isActive = note.id === activeNoteId;
              const title = note.title?.trim() || "Untitled Note";
              const preview = note.content?.trim() || "No additional text";

              return (
                <li key={note.id}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onSelectNote(note);
                      onClose();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectNote(note);
                        onClose();
                      }
                    }}
                    className={`group flex cursor-pointer items-start justify-between gap-2 rounded-xl px-3.5 py-3 transition ${
                      isActive
                        ? "bg-amber-50/90 shadow-xs ring-1 ring-amber-300"
                        : "hover:bg-stone-200/60"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[15px] font-semibold ${
                          isActive ? "text-stone-900" : "text-stone-800"
                        }`}
                      >
                        {title}
                      </p>
                      <p className="mt-1 line-clamp-2 text-sm leading-snug text-stone-500">
                        {preview}
                      </p>
                      <p className="mt-1.5 text-xs text-stone-400">
                        {formatDate(note.updated_at)}
                      </p>
                    </div>

                    <button
                      type="button"
                      title="Delete note"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteNote(note.id);
                      }}
                      className="rounded p-1 text-stone-400 opacity-0 transition group-hover:opacity-100 hover:bg-red-50 hover:text-red-600 focus:opacity-100"
                    >
                      <svg
                        className="h-4 w-4"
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
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      </aside>
    </>
  );
}
