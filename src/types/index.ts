export type Category = 'course' | 'project' | 'other';
export type SourceType = 'playlist' | 'longVideo' | 'manual';
export type ProjectType = 'web-application' | 'mobile-application' | 'tutorial-application' | 'team-application';
export type TaskStatus = 'todo' | 'in-progress' | 'done';

export interface ChecklistItem {
  id: string;
  parentSectionId?: string;
  parentItemId: string;
  title: string;
  description?: string;
  order: number;
  isDone: boolean; // kept for backward compat
  status: TaskStatus;
  todayDate?: string; // YYYY-MM-DD — flagged for this day's planner
  scheduledTime?: string; // HH:mm — optional time for today's planner
  sprintId?: string; // assigned sprint
  metadata?: {
    videoId?: string;
    videoUrl?: string;
    timestamp?: string;
    duration?: string;
  };
}

export interface Section {
  id: string;
  itemId: string;
  title: string;
  order: number;
}

export interface Item {
  id: string;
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

export interface DailyTask {
  id: string;
  date: string; // YYYY-MM-DD
  checklistItemId?: string; // reference to existing checklist item
  templateId?: string; // reference to source template task
  title: string;
  isDone: boolean;
  order: number;
  category?: Category; // cached from parent for display
  parentTitle?: string; // cached parent item title
  scheduledTime?: string; // HH:mm — optional time
}

export interface TemplateTask {
  id: string;
  title: string;
  type: 'daily' | 'weekly'; // daily = every day, weekly = specific day of week
  dayOfWeek?: number; // 0=Sunday, 1=Monday, ..., 6=Saturday (only for weekly)
  order: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type SprintStatus = 'planning' | 'active' | 'completed';

export interface Sprint {
  id: string;
  title: string;
  goal: string;
  startDate?: string;
  endDate?: string;
  status: SprintStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AppData {
  items: Item[];
  sections: Section[];
  checklistItems: ChecklistItem[];
  dailyTasks: DailyTask[];
  templateTasks: TemplateTask[];
  notes: Note[];
  sprints: Sprint[];
}

export const DEFAULT_DATA: AppData = {
  items: [],
  sections: [],
  checklistItems: [],
  dailyTasks: [],
  templateTasks: [],
  notes: [],
  sprints: [],
};