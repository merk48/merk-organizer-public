/**
 * templateTasksApi — CRUD for the template_tasks table.
 * To switch backend: rewrite only this file.
 */
import { supabase } from '@/integrations/supabase/client';
import type { TemplateTaskDTO, CreateTemplateTaskRequest, UpdateTemplateTaskRequest, TemplateType, ApiResponse } from './types';

function rowToDTO(row: any): TemplateTaskDTO {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    type: row.type as TemplateType,
    dayOfWeek: row.day_of_week ?? undefined,
    order: row.order,
  };
}

export async function fetchTemplateTasks(userId: string): Promise<ApiResponse<TemplateTaskDTO[]>> {
  const { data, error } = await supabase.from('template_tasks').select('*').eq('user_id', userId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createTemplateTask(req: CreateTemplateTaskRequest, userId: string): Promise<ApiResponse<TemplateTaskDTO>> {
  const { data, error } = await supabase.from('template_tasks').insert({
    user_id: userId,
    title: req.title,
    type: req.type,
    day_of_week: req.dayOfWeek ?? null,
    order: req.order,
  }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function updateTemplateTask(id: string, req: UpdateTemplateTaskRequest): Promise<ApiResponse<TemplateTaskDTO>> {
  const row: any = {};
  if (req.title !== undefined) row.title = req.title;
  if (req.type !== undefined) row.type = req.type;
  if ('dayOfWeek' in req) row.day_of_week = req.dayOfWeek ?? null;
  if (req.order !== undefined) row.order = req.order;
  const { data, error } = await supabase.from('template_tasks').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteTemplateTask(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('template_tasks').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}
