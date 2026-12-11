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
  return request<Note[]>('/api/notes');
}

export function createNote(payload: NotePayload): Promise<Note> {
  return request<Note>('/api/notes', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateNote(id: number, payload: NotePayload): Promise<Note> {
  return request<Note>(`/api/notes/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteNote(id: number): Promise<{ detail: string; id: number }> {
  return request<{ detail: string; id: number }>(`/api/notes/${id}`, {
    method: 'DELETE',
  });
}

export function summarizeNote(id: number): Promise<Note> {
  return request<Note>(`/api/notes/${id}/summarize`, {
    method: 'POST',
  });
}

export function generateNoteTags(id: number): Promise<Note> {
  return request<Note>(`/api/notes/${id}/tags`, {
    method: 'POST',
  });
}

export function suggestNoteText(
  id: number,
  content?: string,
): Promise<{ id: number; suggestion: string }> {
  return request<{ id: number; suggestion: string }>(`/api/notes/${id}/suggest`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export function suggestNoteTitle(id: number): Promise<{ id: number; title: string }> {
  return request<{ id: number; title: string }>(`/api/notes/${id}/title`, {
    method: 'POST',
  });
}

export function improveNoteWriting(id: number): Promise<{ id: number; content: string }> {
  return request<{ id: number; content: string }>(`/api/notes/${id}/improve`, {
    method: 'POST',
  });
}

export function expandNoteContent(id: number): Promise<{ id: number; content: string }> {
  return request<{ id: number; content: string }>(`/api/notes/${id}/expand`, {
    method: 'POST',
  });
}

export function askNotes(
  question: string,
): Promise<{ question: string; answer: string }> {
  return request<{ question: string; answer: string }>('/api/notes/ask', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}
