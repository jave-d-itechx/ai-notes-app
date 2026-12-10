import type { Note, NotePayload } from '../types/note';

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.replace(/\/+$/, '') || 'http://127.0.0.1:8000';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = (await response.json()) as { detail?: string };
      if (data.detail) {
        message = data.detail;
      }
    } catch {
      // Keep default status message when body is not JSON.
    }
    throw new Error(message);
  }

  return (await response.json()) as T;
}

export function fetchNotes(): Promise<Note[]> {
  return request<Note[]>('/notes/');
}

export function createNote(payload: NotePayload): Promise<Note> {
  return request<Note>('/notes/', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateNote(notesId: number, payload: NotePayload): Promise<Note> {
  return request<Note>(`/notes/${notesId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteNote(notesId: number): Promise<{ detail: string; notes_id: number }> {
  return request<{ detail: string; notes_id: number }>(`/notes/${notesId}`, {
    method: 'DELETE',
  });
}
