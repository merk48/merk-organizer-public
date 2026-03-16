/**
 * itemsApi — CRUD for the items table (courses / projects / other).
 * All DB column ↔ DTO field mappings live here.
 * To switch backend: rewrite only this file.
 */
import { supabase } from '@/integrations/supabase/client';
import type { ItemDTO, CreateItemRequest, UpdateItemRequest, ApiResponse } from './types';

// ─── DB row → DTO ────────────────────────────────────────────────────────────
function rowToDTO(row: any): ItemDTO {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    description: row.description ?? '',
    category: row.category,
    sourceType: row.source_type ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    projectType: row.project_type ?? undefined,
    tags: row.tags ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// ─── DTO → DB insert/update shape ────────────────────────────────────────────
function requestToRow(req: CreateItemRequest | UpdateItemRequest, userId?: string) {
  const row: any = {};
  if (userId) row.user_id = userId;
  if (req.title !== undefined) row.title = req.title;
  if (req.description !== undefined) row.description = req.description;
  if (req.category !== undefined) row.category = req.category;
  if ('sourceType' in req) row.source_type = req.sourceType ?? null;
  if ('sourceUrl' in req) row.source_url = req.sourceUrl ?? null;
  if ('projectType' in req) row.project_type = req.projectType ?? null;
  if (req.tags !== undefined) row.tags = req.tags;
  return row;
}

// ─── API functions ────────────────────────────────────────────────────────────

export async function fetchItems(userId: string): Promise<ApiResponse<ItemDTO[]>> {
  const { data, error } = await supabase.from('items').select('*').eq('user_id', userId).order('created_at', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function fetchItemsByCategory(userId: string, category: string): Promise<ApiResponse<ItemDTO[]>> {
  const { data, error } = await supabase.from('items').select('*').eq('user_id', userId).eq('category', category).order('created_at', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createItem(req: CreateItemRequest, userId: string): Promise<ApiResponse<ItemDTO>> {
  const { data, error } = await supabase.from('items').insert(requestToRow(req, userId)).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function updateItem(id: string, req: UpdateItemRequest): Promise<ApiResponse<ItemDTO>> {
  const { data, error } = await supabase.from('items').update(requestToRow(req)).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteItem(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('items').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}
