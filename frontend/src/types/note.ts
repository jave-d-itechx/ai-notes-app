export interface Note {
  notes_id: number;
  notes_header: string | null;
  notes_body: string | null;
  auto_save_note: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotePayload {
  notes_header?: string | null;
  notes_body?: string | null;
  auto_save_note?: boolean;
}

export type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';
