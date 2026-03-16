/**
 * projectTemplatesApi — CRUD for project_templates, project_template_sections, project_template_tasks.
 */
import { supabase } from '@/integrations/supabase/client';
import type { ApiResponse } from './types';

// ─── DTOs ────────────────────────────────────────────────────────────────────

export interface TemplateDTO {
  id: string;
  userId: string;
  name: string;
  category: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateSectionDTO {
  id: string;
  templateId: string;
  userId: string;
  title: string;
  order: number;
}

export interface TemplateTaskDTO {
  id: string;
  templateId: string;
  sectionId?: string;
  userId: string;
  title: string;
  taskType: string; // text | link | youtube
  url?: string;
  metadata?: any;
  order: number;
}

// ─── Row mappers ─────────────────────────────────────────────────────────────

function rowToTemplate(r: any): TemplateDTO {
  return { id: r.id, userId: r.user_id, name: r.name, category: r.category, description: r.description ?? '', createdAt: r.created_at, updatedAt: r.updated_at };
}
function rowToSection(r: any): TemplateSectionDTO {
  return { id: r.id, templateId: r.template_id, userId: r.user_id, title: r.title, order: r.order };
}
function rowToTask(r: any): TemplateTaskDTO {
  return { id: r.id, templateId: r.template_id, sectionId: r.section_id ?? undefined, userId: r.user_id, title: r.title, taskType: r.task_type, url: r.url ?? undefined, metadata: r.metadata ?? undefined, order: r.order };
}

// ─── Templates ───────────────────────────────────────────────────────────────

export async function fetchTemplates(userId: string, category?: string): Promise<ApiResponse<TemplateDTO[]>> {
  let q = supabase.from('project_templates').select('*').eq('user_id', userId);
  if (category) q = q.eq('category', category);
  const { data, error } = await q.order('created_at', { ascending: false });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToTemplate), error: null };
}

export async function createTemplate(userId: string, name: string, category: string, description?: string): Promise<ApiResponse<TemplateDTO>> {
  const { data, error } = await supabase.from('project_templates').insert({ user_id: userId, name, category, description: description ?? '' }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToTemplate(data), error: null };
}

export async function updateTemplate(id: string, changes: { name?: string; description?: string }): Promise<ApiResponse<TemplateDTO>> {
  const row: any = { updated_at: new Date().toISOString() };
  if (changes.name !== undefined) row.name = changes.name;
  if (changes.description !== undefined) row.description = changes.description;
  const { data, error } = await supabase.from('project_templates').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToTemplate(data), error: null };
}

export async function deleteTemplate(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('project_templates').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

// ─── Template Sections ───────────────────────────────────────────────────────

export async function fetchTemplateSections(templateId: string): Promise<ApiResponse<TemplateSectionDTO[]>> {
  const { data, error } = await supabase.from('project_template_sections').select('*').eq('template_id', templateId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToSection), error: null };
}

export async function createTemplateSection(templateId: string, userId: string, title: string, order: number): Promise<ApiResponse<TemplateSectionDTO>> {
  const { data, error } = await supabase.from('project_template_sections').insert({ template_id: templateId, user_id: userId, title, order }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToSection(data), error: null };
}

export async function updateTemplateSection(id: string, changes: { title?: string; order?: number }): Promise<ApiResponse<TemplateSectionDTO>> {
  const row: any = {};
  if (changes.title !== undefined) row.title = changes.title;
  if (changes.order !== undefined) row.order = changes.order;
  const { data, error } = await supabase.from('project_template_sections').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToSection(data), error: null };
}

export async function deleteTemplateSection(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('project_template_sections').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

// ─── Template Tasks ──────────────────────────────────────────────────────────

export async function fetchTemplateTasks(templateId: string): Promise<ApiResponse<TemplateTaskDTO[]>> {
  const { data, error } = await supabase.from('project_template_tasks').select('*').eq('template_id', templateId).order('order', { ascending: true });
  if (error) return { data: null, error: error.message };
  return { data: (data ?? []).map(rowToTask), error: null };
}

export async function createTemplateTask(templateId: string, userId: string, task: { title: string; taskType: string; sectionId?: string; url?: string; metadata?: any; order: number }): Promise<ApiResponse<TemplateTaskDTO>> {
  const { data, error } = await supabase.from('project_template_tasks').insert({
    template_id: templateId, user_id: userId, title: task.title, task_type: task.taskType,
    section_id: task.sectionId ?? null, url: task.url ?? null, metadata: task.metadata ?? null, order: task.order,
  }).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToTask(data), error: null };
}

export async function updateTemplateTask(id: string, changes: { title?: string; taskType?: string; url?: string; sectionId?: string; metadata?: any; order?: number }): Promise<ApiResponse<TemplateTaskDTO>> {
  const row: any = {};
  if (changes.title !== undefined) row.title = changes.title;
  if (changes.taskType !== undefined) row.task_type = changes.taskType;
  if (changes.url !== undefined) row.url = changes.url;
  if ('sectionId' in changes) row.section_id = changes.sectionId ?? null;
  if (changes.metadata !== undefined) row.metadata = changes.metadata;
  if (changes.order !== undefined) row.order = changes.order;
  const { data, error } = await supabase.from('project_template_tasks').update(row).eq('id', id).select().single();
  if (error) return { data: null, error: error.message };
  return { data: rowToTask(data), error: null };
}

export async function deleteTemplateTask(id: string): Promise<ApiResponse<null>> {
  const { error } = await supabase.from('project_template_tasks').delete().eq('id', id);
  if (error) return { data: null, error: error.message };
  return { data: null, error: null };
}

// ─── Full template fetch (for import) ────────────────────────────────────────

export interface FullTemplate {
  template: TemplateDTO;
  sections: TemplateSectionDTO[];
  tasks: TemplateTaskDTO[];
}

export async function fetchFullTemplate(templateId: string): Promise<ApiResponse<FullTemplate>> {
  const [tRes, sRes, tkRes] = await Promise.all([
    supabase.from('project_templates').select('*').eq('id', templateId).single(),
    supabase.from('project_template_sections').select('*').eq('template_id', templateId).order('order', { ascending: true }),
    supabase.from('project_template_tasks').select('*').eq('template_id', templateId).order('order', { ascending: true }),
  ]);
  if (tRes.error) return { data: null, error: tRes.error.message };
  return {
    data: {
      template: rowToTemplate(tRes.data),
      sections: (sRes.data ?? []).map(rowToSection),
      tasks: (tkRes.data ?? []).map(rowToTask),
    },
    error: null,
  };
}
