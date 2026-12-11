export interface Note {
  id: number;
  title: string;
  content: string;
  summary: string | null;
  tags: string | null;
  auto_save_note: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotePayload {
  title?: string;
  content?: string;
  auto_save_note?: boolean;
}

export type SaveStatus = 'idle' | 'unsaved' | 'saving' | 'saved' | 'error';

export type AiAction = 'summarize' | 'tags' | 'suggest' | null;
