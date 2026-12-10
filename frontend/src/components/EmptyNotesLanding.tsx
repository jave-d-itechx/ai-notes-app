import Logo from "../assets/notes_logo.png";

interface EmptyNotesLandingProps {
  onCreateNew: () => void;
}

export function EmptyNotesLanding({ onCreateNew }: EmptyNotesLandingProps) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center bg-white px-6 py-12 text-center">
      <div className="max-w-md">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 p-2.5 ring-1 ring-amber-200/80 shadow-xs">
          <img
            src={Logo}
            alt="Notes Logo"
            className="h-full w-full rounded-xl object-cover"
          />
        </div>

        <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
          No notes yet
        </h2>
        <p className="mt-2.5 text-base text-stone-500">
          Start creating notes to capture your ideas, tasks, and thoughts.
        </p>

        <button
          type="button"
          onClick={onCreateNew}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-stone-900 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-stone-800 active:scale-[0.98]"
        >
          <svg
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.4}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 4.5v15m7.5-7.5h-15"
            />
          </svg>
          New Note
        </button>
      </div>
    </main>
  );
}
