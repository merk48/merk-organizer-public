/**
 * sprintsApi — CRUD for the sprints table.
 */
import { supabase } from '@/integrations/supabase/client';
import type { ApiResponse } from './types';

export type SprintStatus = 'planning' | 'active' | 'completed';

export interface SprintDTO {
  id: string;
  userId: string;
  title: string;
  goal: string;
  startDate?: string;
  endDate?: string;
  status: SprintStatus;
  createdAt: string;
  updatedAt: string;
}

export type CreateSprintRequest = {
  title: string;
  goal?: string;
  startDate?: string;
  endDate?: string;
};

export type UpdateSprintRequest = Partial<CreateSprintRequest & { status: SprintStatus }>;

function rowToDTO(row: any): SprintDTO {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    goal: row.goal ?? '',
    startDate: row.start_date ?? undefined,
    endDate: row.end_date ?? undefined,
    status: row.status as SprintStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function requestToRow(req: CreateSprintRequest | UpdateSprintRequest) {
  const row: any = {};
  if (req.title !== undefined) row.title = req.title;
  if ('goal' in req) row.goal = req.goal ?? '';
  if ('startDate' in req) row.start_date = req.startDate ?? null;
  if ('endDate' in req) row.end_date = req.endDate ?? null;
  if ('status' in req) row.status = req.status;
  return row;
}

export async function fetchSprints(userId: string): Promise<ApiResponse<SprintDTO[]>> {
  const { data, error } = await supabase.from('sprints').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToDTO), error: null };
}

export async function createSprint(req: CreateSprintRequest, userId: string): Promise<ApiResponse<SprintDTO>> {
  const { data, error } = await supabase.from('sprints').insert({ user_id: userId, ...requestToRow(req) }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function updateSprint(id: string, req: UpdateSprintRequest): Promise<ApiResponse<SprintDTO>> {
  const { data, error } = await supabase.from('sprints').update({ ...requestToRow(req), updated_at: new Date().toISOString() }).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToDTO(data), error: null };
}

export async function deleteSprint(id: string): Promise<ApiResponse<null>> {
  // First unassign all tasks from this sprint
  await supabase.from('checklist_items').update({ sprint_id: null }).eq('sprint_id', id);
  const { error } = await supabase.from('sprints').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function assignTasksToSprint(taskIds: string[], sprintId: string | null): Promise<ApiResponse<null>> {
  const updates = taskIds.map(id =>
    supabase.from('checklist_items').update({ sprint_id: sprintId }).eq('id', id)
  );
  await Promise.all(updates);
  return { data: null, error: null };
}
