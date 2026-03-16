/**
 * sectionsApi — CRUD for the sections table.
 * To switch backend: rewrite only this file.
 */
import { supabase } from '@/integrations/supabase/client';
import type { SectionDTO, CreateSectionRequest, UpdateSectionRequest, ApiResponse } from './types';

function rowToDTO(row: any): SectionDTO {
  return {
    id: row.id,
    userId: row.user_id,
    itemId: row.item_id,
    title: row.title,
    order: row.order,
  };
}

export async function fetchSectionsByItem(userId: string, itemId: string): Promise<ApiResponse<SectionDTO[]>> {
  const { data, error } = await supabase.from('sections').select('*').eq('user_id', userId).eq('item_id', itemId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function fetchAllSections(userId: string): Promise<ApiResponse<SectionDTO[]>> {
  const { data, error } = await supabase.from('sections').select('*').eq('user_id', userId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createSection(req: CreateSectionRequest, userId: string): Promise<ApiResponse<SectionDTO>> {
  const { data, error } = await supabase.from('sections').insert({
    user_id: userId,
    item_id: req.itemId,
    title: req.title,
    order: req.order,
  }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function updateSection(id: string, req: UpdateSectionRequest): Promise<ApiResponse<SectionDTO>> {
  const row: any = {};
  if (req.title !== undefined) row.title = req.title;
  if (req.order !== undefined) row.order = req.order;
  const { data, error } = await supabase.from('sections').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteSection(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('sections').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function reorderSections(orderedIds: string[]): Promise<ApiResponse<null>> {
  const updates = orderedIds.map((id, idx) =>
    supabase.from('sections').update({ order: idx }).eq('id', id)
  );
  await Promise.all(updates);
  return { data: null, error: null };
}
