/**
 * dailyTasksApi — CRUD for the daily_tasks table.
 * To switch backend: rewrite only this file.
 */
import { supabase } from '@/integrations/supabase/client';
import type { DailyTaskDTO, CreateDailyTaskRequest, UpdateDailyTaskRequest, Category, ApiResponse } from './types';

function rowToDTO(row: any): DailyTaskDTO {
  return {
    id: row.id,
    userId: row.user_id,
    date: row.date,
    checklistItemId: row.checklist_item_id ?? undefined,
    templateId: row.template_id ?? undefined,
    title: row.title,
    isDone: row.is_done,
    order: row.order,
    category: row.category as Category | undefined,
    parentTitle: row.parent_title ?? undefined,
    scheduledTime: row.scheduled_time ?? undefined,
  };
}

function requestToRow(req: CreateDailyTaskRequest | UpdateDailyTaskRequest) {
  const row: any = {};
  if ('date' in req && req.date !== undefined) row.date = req.date;
  if ('checklistItemId' in req) row.checklist_item_id = req.checklistItemId ?? null;
  if ('templateId' in req) row.template_id = req.templateId ?? null;
  if (req.title !== undefined) row.title = req.title;
  if ('isDone' in req) row.is_done = req.isDone;
  if (req.order !== undefined) row.order = req.order;
  if ('category' in req) row.category = req.category ?? null;
  if ('parentTitle' in req) row.parent_title = req.parentTitle ?? null;
  if ('scheduledTime' in req) row.scheduled_time = req.scheduledTime ?? null;
  return row;
}

export async function fetchDailyTasksByDate(userId: string, date: string): Promise<ApiResponse<DailyTaskDTO[]>> {
  const { data, error } = await supabase.from('daily_tasks').select('*').eq('user_id', userId).eq('date', date).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function fetchAllDailyTasks(userId: string): Promise<ApiResponse<DailyTaskDTO[]>> {
  const { data, error } = await supabase.from('daily_tasks').select('*').eq('user_id', userId).order('date').order('order');
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createDailyTask(req: CreateDailyTaskRequest, userId: string): Promise<ApiResponse<DailyTaskDTO>> {
  const { data, error } = await supabase.from('daily_tasks').insert({ user_id: userId, ...requestToRow(req) }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function createDailyTasksBatch(reqs: CreateDailyTaskRequest[], userId: string): Promise<ApiResponse<DailyTaskDTO[]>> {
  const rows = reqs.map(req => ({ user_id: userId, ...requestToRow(req) }));
  const { data, error } = await supabase.from('daily_tasks').insert(rows).select();
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function updateDailyTask(id: string, req: UpdateDailyTaskRequest): Promise<ApiResponse<DailyTaskDTO>> {
  const { data, error } = await supabase.from('daily_tasks').update(requestToRow(req)).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteDailyTask(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('daily_tasks').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function reorderDailyTasks(orderedIds: string[]): Promise<ApiResponse<null>> {
  const updates = orderedIds.map((id, idx) =>
    supabase.from('daily_tasks').update({ order: idx }).eq('id', id)
  );
  await Promise.all(updates);
  return { data: null, error: null };
}
