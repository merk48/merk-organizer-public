/**
 * plansApi — CRUD for plans, milestones, and milestone items.
 */
import { supabase } from '@/integrations/supabase/client';
import type { ApiResponse } from './types';

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface PlanDTO {
  id: string;
  userId: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface MilestoneDTO {
  id: string;
  planId: string;
  userId: string;
  title: string;
  description: string;
  order: number;
  createdAt: string;
}

export interface MilestoneItemDTO {
  id: string;
  milestoneId: string;
  userId: string;
  itemId?: string;
  title: string;
  itemType: string; // text | youtube | link | course | project | other
  url?: string;
  order: number;
  metadata?: any;
}

// ─── Row mappers ─────────────────────────────────────────────────────────────

function rowToPlan(r: any): PlanDTO {
  return { id: r.id, userId: r.user_id, title: r.title, description: r.description ?? '', createdAt: r.created_at, updatedAt: r.updated_at };
}
function rowToMilestone(r: any): MilestoneDTO {
  return { id: r.id, planId: r.plan_id, userId: r.user_id, title: r.title, description: r.description ?? '', order: r.order, createdAt: r.created_at };
}
function rowToMilestoneItem(r: any): MilestoneItemDTO {
  return { id: r.id, milestoneId: r.milestone_id, userId: r.user_id, itemId: r.item_id ?? undefined, title: r.title, itemType: r.item_type, url: r.url ?? undefined, order: r.order, metadata: r.metadata ?? undefined };
}

// ─── Plans ───────────────────────────────────────────────────────────────────

export async function fetchPlans(userId: string): Promise<ApiResponse<PlanDTO[]>> {
  const { data, error } = await supabase.from('plans').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToPlan), error: null };
}

export async function createPlan(title: string, description: string, userId: string): Promise<ApiResponse<PlanDTO>> {
  const { data, error } = await supabase.from('plans').insert({ user_id: userId, title, description }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToPlan(data), error: null };
}

export async function updatePlan(id: string, changes: { title?: string; description?: string }): Promise<ApiResponse<PlanDTO>> {
  const row: any = { updated_at: new Date().toISOString() };
  if (changes.title !== undefined) row.title = changes.title;
  if (changes.description !== undefined) row.description = changes.description;
  const { data, error } = await supabase.from('plans').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToPlan(data), error: null };
}

export async function deletePlan(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('plans').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

// ─── Milestones ──────────────────────────────────────────────────────────────

export async function fetchMilestones(planId: string): Promise<ApiResponse<MilestoneDTO[]>> {
  const { data, error } = await supabase.from('plan_milestones').select('*').eq('plan_id', planId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToMilestone), error: null };
}

export async function createMilestone(planId: string, title: string, order: number, userId: string, description?: string): Promise<ApiResponse<MilestoneDTO>> {
  const { data, error } = await supabase.from('plan_milestones').insert({ plan_id: planId, user_id: userId, title, description: description ?? '', order }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToMilestone(data), error: null };
}

export async function updateMilestone(id: string, changes: { title?: string; description?: string; order?: number }): Promise<ApiResponse<MilestoneDTO>> {
  const row: any = {};
  if (changes.title !== undefined) row.title = changes.title;
  if (changes.description !== undefined) row.description = changes.description;
  if (changes.order !== undefined) row.order = changes.order;
  const { data, error } = await supabase.from('plan_milestones').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToMilestone(data), error: null };
}

export async function deleteMilestone(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('plan_milestones').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function reorderMilestones(orderedIds: string[]): Promise<ApiResponse<null>> {
  const updates = orderedIds.map((id, i) => supabase.from('plan_milestones').update({ order: i }).eq('id', id));
  await Promise.all(updates);
  return { data: null, error: null };
}

// ─── Milestone items ─────────────────────────────────────────────────────────

export async function fetchMilestoneItems(milestoneIds: string[]): Promise<ApiResponse<MilestoneItemDTO[]>> {
  if (milestoneIds.length === 0) return { data: [], error: null };
  const { data, error } = await supabase.from('plan_milestone_items').select('*').in('milestone_id', milestoneIds).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToMilestoneItem), error: null };
}

export async function createMilestoneItem(
  milestoneId: string, userId: string,
  item: { title: string; itemType: string; url?: string; itemId?: string; order: number; metadata?: any }
): Promise<ApiResponse<MilestoneItemDTO>> {
  const { data, error } = await supabase.from('plan_milestone_items').insert({
    milestone_id: milestoneId, user_id: userId,
    title: item.title, item_type: item.itemType, url: item.url ?? null,
    item_id: item.itemId ?? null, order: item.order, metadata: item.metadata ?? null,
  }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToMilestoneItem(data), error: null };
}

export async function updateMilestoneItem(id: string, changes: { title?: string; url?: string; itemType?: string; milestoneId?: string; order?: number; metadata?: any }): Promise<ApiResponse<MilestoneItemDTO>> {
  const row: any = {};
  if (changes.title !== undefined) row.title = changes.title;
  if (changes.url !== undefined) row.url = changes.url;
  if (changes.itemType !== undefined) row.item_type = changes.itemType;
  if (changes.milestoneId !== undefined) row.milestone_id = changes.milestoneId;
  if (changes.order !== undefined) row.order = changes.order;
  if (changes.metadata !== undefined) row.metadata = changes.metadata;
  const { data, error } = await supabase.from('plan_milestone_items').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToMilestoneItem(data), error: null };
}

export async function deleteMilestoneItem(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('plan_milestone_items').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

export async function reorderMilestoneItems(orderedIds: string[]): Promise<ApiResponse<null>> {
  const updates = orderedIds.map((id, i) => supabase.from('plan_milestone_items').update({ order: i }).eq('id', id));
  await Promise.all(updates);
  return { data: null, error: null };
}
