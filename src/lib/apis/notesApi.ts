/**
 * notesApi — CRUD for the notes table.
 * To switch backend: rewrite only this file.
 */
import { supabase } from '@/integrations/supabase/client';
import type { NoteDTO, CreateNoteRequest, UpdateNoteRequest, ApiResponse } from './types';

function rowToDTO(row: any): NoteDTO {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    content: row.content ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchNotes(userId: string): Promise<ApiResponse<NoteDTO[]>> {
  const { data, error } = await supabase.from('notes').select('*').eq('user_id', userId).order('updated_at', { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createNote(req: CreateNoteRequest, userId: string): Promise<ApiResponse<NoteDTO>> {
  const { data, error } = await supabase.from('notes').insert({
    user_id: userId,
    title: req.title,
    content: req.content,
  }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function updateNote(id: string, req: UpdateNoteRequest): Promise<ApiResponse<NoteDTO>> {
  const row: any = {};
  if (req.title !== undefined) row.title = req.title;
  if (req.content !== undefined) row.content = req.content;
  const { data, error } = await supabase.from('notes').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteNote(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('notes').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}
