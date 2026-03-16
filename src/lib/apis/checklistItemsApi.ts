/**
 * checklistItemsApi — CRUD for the checklist_items table.
 * To switch backend: rewrite only this file.
 */
import { supabase } from '@/integrations/supabase/client';
import type { ChecklistItemDTO, CreateChecklistItemRequest, UpdateChecklistItemRequest, TaskStatus, ApiResponse } from './types';

function rowToDTO(row: any): ChecklistItemDTO {
  return {
    id: row.id,
    userId: row.user_id,
    parentItemId: row.parent_item_id,
    parentSectionId: row.parent_section_id ?? undefined,
    title: row.title,
    description: row.description ?? undefined,
    order: row.order,
    isDone: row.is_done,
    status: row.status as TaskStatus,
    todayDate: row.today_date ?? undefined,
    metadata: row.metadata ?? undefined,
    scheduledTime: row.scheduled_time ?? undefined,
    sprintId: row.sprint_id ?? undefined,
  };
}

function requestToRow(req: CreateChecklistItemRequest | UpdateChecklistItemRequest) {
  const row: any = {};
  if ('parentItemId' in req && req.parentItemId !== undefined) row.parent_item_id = req.parentItemId;
  if ('parentSectionId' in req) row.parent_section_id = req.parentSectionId ?? null;
  if (req.title !== undefined) row.title = req.title;
  if ('description' in req) row.description = req.description ?? null;
  if (req.order !== undefined) row.order = req.order;
  if ('isDone' in req) row.is_done = req.isDone;
  if (req.status !== undefined) row.status = req.status;
  if ('todayDate' in req) row.today_date = req.todayDate ?? null;
  if ('metadata' in req) row.metadata = req.metadata ?? null;
  if ('scheduledTime' in req) row.scheduled_time = (req as any).scheduledTime ?? null;
  if ('sprintId' in req) row.sprint_id = (req as any).sprintId ?? null;
  return row;
}

export async function fetchChecklistItemsByParent(userId: string, parentItemId: string): Promise<ApiResponse<ChecklistItemDTO[]>> {
  const { data, error } = await supabase.from('checklist_items').select('*').eq('user_id', userId).eq('parent_item_id', parentItemId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function fetchAllChecklistItems(userId: string): Promise<ApiResponse<ChecklistItemDTO[]>> {
  const { data, error } = await supabase.from('checklist_items').select('*').eq('user_id', userId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function fetchChecklistItemsByDate(userId: string, date: string): Promise<ApiResponse<ChecklistItemDTO[]>> {
  const { data, error } = await supabase.from('checklist_items').select('*').eq('user_id', userId).eq('today_date', date).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createChecklistItem(req: CreateChecklistItemRequest, userId: string): Promise<ApiResponse<ChecklistItemDTO>> {
  const { data, error } = await supabase.from('checklist_items').insert({ user_id: userId, ...requestToRow(req) }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function createChecklistItemsBatch(reqs: CreateChecklistItemRequest[], userId: string): Promise<ApiResponse<ChecklistItemDTO[]>> {
  const rows = reqs.map(req => ({ user_id: userId, ...requestToRow(req) }));
  const { data, error } = await supabase.from('checklist_items').insert(rows).select();
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function updateChecklistItem(id: string, req: UpdateChecklistItemRequest): Promise<ApiResponse<ChecklistItemDTO>> {
  const { data, error } = await supabase.from('checklist_items').update(requestToRow(req)).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteChecklistItem(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('checklist_items').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function reorderChecklistItems(orderedIds: string[]): Promise<ApiResponse<null>> {
  const updates = orderedIds.map((id, idx) =>
    supabase.from('checklist_items').update({ order: idx }).eq('id', id)
  );
  await Promise.all(updates);
  return { data: null, error: null };
}
