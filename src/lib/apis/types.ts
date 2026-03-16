/**
 * Shared DTOs for all API modules.
 * Change only this file when migrating to a different backend.
 */

// ─── Domain types (mirror src/types/index.ts but snake_case ↔ camelCase mapped) ───

export type Category = 'course' | 'project' | 'other';
export type SourceType = 'playlist' | 'longVideo' | 'manual';
export type ProjectType = 'web-application' | 'mobile-application' | 'tutorial-application' | 'team-application';
export type TaskStatus = 'todo' | 'in-progress' | 'done';
export type TemplateType = 'daily' | 'weekly';

// ─── Items ───────────────────────────────────────────────────────────────────

export interface ItemDTO {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: Category;
  sourceType?: SourceType;
  sourceUrl?: string;
  projectType?: ProjectType;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export type CreateItemRequest = Omit<ItemDTO, 'id' | 'userId' | 'createdAt' | 'updatedAt'>;
export type UpdateItemRequest = Partial<CreateItemRequest>;

// ─── Sections ────────────────────────────────────────────────────────────────

export interface SectionDTO {
  id: string;
  userId: string;
  itemId: string;
  title: string;
  order: number;
}

export type CreateSectionRequest = Omit<SectionDTO, 'id' | 'userId'>;
export type UpdateSectionRequest = Partial<Pick<SectionDTO, 'title' | 'order'>>;

// ─── ChecklistItems ──────────────────────────────────────────────────────────

export interface ChecklistItemMetadata {
  videoId?: string;
  videoUrl?: string;
  timestamp?: string;
  duration?: string;
}

export interface ChecklistItemDTO {
  id: string;
  userId: string;
  parentItemId: string;
  parentSectionId?: string;
  title: string;
  description?: string;
  order: number;
  isDone: boolean;
  status: TaskStatus;
  todayDate?: string;
  metadata?: ChecklistItemMetadata;
  scheduledTime?: string;
  sprintId?: string;
}

export type CreateChecklistItemRequest = Omit<ChecklistItemDTO, 'id' | 'userId'>;
export type UpdateChecklistItemRequest = Partial<Omit<ChecklistItemDTO, 'id' | 'userId' | 'parentItemId'>>;

// ─── DailyTasks ──────────────────────────────────────────────────────────────

export interface DailyTaskDTO {
  id: string;
  userId: string;
  date: string;
  checklistItemId?: string;
  templateId?: string;
  title: string;
  isDone: boolean;
  order: number;
  category?: Category;
  parentTitle?: string;
  scheduledTime?: string;
}

export type CreateDailyTaskRequest = Omit<DailyTaskDTO, 'id' | 'userId'>;
export type UpdateDailyTaskRequest = Partial<Omit<DailyTaskDTO, 'id' | 'userId'>>;

// ─── TemplateTasks ───────────────────────────────────────────────────────────

export interface TemplateTaskDTO {
  id: string;
  userId: string;
  title: string;
  type: TemplateType;
  dayOfWeek?: number;
  order: number;
}

export type CreateTemplateTaskRequest = Omit<TemplateTaskDTO, 'id' | 'userId'>;
export type UpdateTemplateTaskRequest = Partial<CreateTemplateTaskRequest>;

// ─── Notes ───────────────────────────────────────────────────────────────────

export interface NoteDTO {
  id: string;
  userId: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type CreateNoteRequest = Pick<NoteDTO, 'title' | 'content'>;
export type UpdateNoteRequest = Partial<CreateNoteRequest>;

// ─── Generic response wrapper ─────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T | null;
  error: string | null;
}
