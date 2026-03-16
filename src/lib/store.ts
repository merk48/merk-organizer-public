import { AppData, DEFAULT_DATA, Item, Section, ChecklistItem, Category, TaskStatus, DailyTask, TemplateTask, Note } from '@/types';
import { v4 as uuid } from 'uuid';

const STORAGE_KEY = 'simple-organizer-data';

export function migrateChecklistItem(c: any): ChecklistItem {
  // Migrate old items without status field
  if (!c.status) {
    return { ...c, status: c.isDone ? 'done' : 'todo' };
  }
  return c;
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DATA };
    const parsed = JSON.parse(raw) as AppData;
    // Migrate old data
    parsed.checklistItems = parsed.checklistItems.map(migrateChecklistItem);
    if (!parsed.dailyTasks) parsed.dailyTasks = [];
    if (!parsed.templateTasks) parsed.templateTasks = [];
    if (!parsed.notes) parsed.notes = [];
    return parsed;
  } catch {
    return { ...DEFAULT_DATA };
  }
}

export function saveData(data: AppData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function createItem(data: AppData, item: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>): { data: AppData; item: Item } {
  const now = new Date().toISOString();
  const newItem: Item = { ...item, id: uuid(), createdAt: now, updatedAt: now };
  const updated = { ...data, items: [...data.items, newItem] };
  saveData(updated);
  return { data: updated, item: newItem };
}

export function updateItem(data: AppData, id: string, changes: Partial<Item>): AppData {
  const updated = {
    ...data,
    items: data.items.map(i => i.id === id ? { ...i, ...changes, updatedAt: new Date().toISOString() } : i),
  };
  saveData(updated);
  return updated;
}

export function deleteItem(data: AppData, id: string): AppData {
  const updated = {
    ...data,
    items: data.items.filter(i => i.id !== id),
    sections: data.sections.filter(s => s.itemId !== id),
    checklistItems: data.checklistItems.filter(c => c.parentItemId !== id),
  };
  saveData(updated);
  return updated;
}

export function createSection(data: AppData, section: Omit<Section, 'id'>): { data: AppData; section: Section } {
  const newSection: Section = { ...section, id: uuid() };
  const updated = { ...data, sections: [...data.sections, newSection] };
  saveData(updated);
  return { data: updated, section: newSection };
}

export function updateSection(data: AppData, id: string, changes: Partial<Section>): AppData {
  const updated = { ...data, sections: data.sections.map(s => s.id === id ? { ...s, ...changes } : s) };
  saveData(updated);
  return updated;
}

export function deleteSection(data: AppData, id: string): AppData {
  const updated = {
    ...data,
    sections: data.sections.filter(s => s.id !== id),
    checklistItems: data.checklistItems.filter(c => c.parentSectionId !== id),
  };
  saveData(updated);
  return updated;
}

export function createChecklistItem(data: AppData, item: Omit<ChecklistItem, 'id'>): AppData {
  const newItem: ChecklistItem = { ...item, id: uuid() };
  const updated = { ...data, checklistItems: [...data.checklistItems, newItem] };
  saveData(updated);
  return updated;
}

export function updateChecklistItem(data: AppData, id: string, changes: Partial<ChecklistItem>): AppData {
  const updated = {
    ...data,
    checklistItems: data.checklistItems.map(c => c.id === id ? { ...c, ...changes } : c),
  };
  saveData(updated);
  return updated;
}

export function toggleChecklistItem(data: AppData, id: string): AppData {
  const updated = {
    ...data,
    checklistItems: data.checklistItems.map(c => {
      if (c.id !== id) return c;
      const newIsDone = !c.isDone;
      return { ...c, isDone: newIsDone, status: newIsDone ? 'done' as TaskStatus : 'todo' as TaskStatus };
    }),
  };
  saveData(updated);
  return updated;
}

export function setChecklistItemStatus(data: AppData, id: string, status: TaskStatus): AppData {
  const updated = {
    ...data,
    checklistItems: data.checklistItems.map(c =>
      c.id === id ? { ...c, status, isDone: status === 'done' } : c
    ),
  };
  saveData(updated);
  return updated;
}

export function deleteChecklistItem(data: AppData, id: string): AppData {
  const updated = { ...data, checklistItems: data.checklistItems.filter(c => c.id !== id) };
  saveData(updated);
  return updated;
}

export function getItemProgress(data: AppData, itemId: string): { done: number; total: number; percent: number; inProgress: number } {
  const items = data.checklistItems.filter(c => c.parentItemId === itemId);
  const done = items.filter(c => c.status === 'done').length;
  const inProgress = items.filter(c => c.status === 'in-progress').length;
  const total = items.length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100), inProgress };
}

export function getItemsByCategory(data: AppData, category: Category): Item[] {
  return data.items.filter(i => i.category === category);
}

export function searchItems(data: AppData, query: string): { items: Item[]; checklistItems: ChecklistItem[] } {
  const q = query.toLowerCase();
  return {
    items: data.items.filter(i => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q)),
    checklistItems: data.checklistItems.filter(c => c.title.toLowerCase().includes(q)),
  };
}

export function exportData(data: AppData): string {
  // Include user profile in export
  const userProfile = localStorage.getItem('simple-organizer-user-profile');
  const exportPayload = {
    ...data,
    _userProfile: userProfile ? JSON.parse(userProfile) : null,
  };
  return JSON.stringify(exportPayload, null, 2);
}

export function reorderChecklistItems(data: AppData, orderedIds: string[]): AppData {
  const updated = {
    ...data,
    checklistItems: data.checklistItems.map(c => {
      const idx = orderedIds.indexOf(c.id);
      return idx !== -1 ? { ...c, order: idx } : c;
    }),
  };
  saveData(updated);
  return updated;
}

export function reorderSections(data: AppData, orderedIds: string[]): AppData {
  const updated = {
    ...data,
    sections: data.sections.map(s => {
      const idx = orderedIds.indexOf(s.id);
      return idx !== -1 ? { ...s, order: idx } : s;
    }),
  };
  saveData(updated);
  return updated;
}

// Daily Tasks
export function getDailyTasks(data: AppData, date: string): DailyTask[] {
  return (data.dailyTasks || []).filter(t => t.date === date).sort((a, b) => a.order - b.order);
}

export function createDailyTask(data: AppData, task: Omit<DailyTask, 'id'>): AppData {
  const newTask: DailyTask = { ...task, id: uuid() };
  const updated = { ...data, dailyTasks: [...(data.dailyTasks || []), newTask] };
  saveData(updated);
  return updated;
}

export function updateDailyTask(data: AppData, id: string, changes: Partial<DailyTask>): AppData {
  const updated = {
    ...data,
    dailyTasks: (data.dailyTasks || []).map(t => t.id === id ? { ...t, ...changes } : t),
  };
  saveData(updated);
  return updated;
}

export function deleteDailyTask(data: AppData, id: string): AppData {
  const updated = { ...data, dailyTasks: (data.dailyTasks || []).filter(t => t.id !== id) };
  saveData(updated);
  return updated;
}

export function reorderDailyTasks(data: AppData, orderedIds: string[]): AppData {
  const updated = {
    ...data,
    dailyTasks: (data.dailyTasks || []).map(t => {
      const idx = orderedIds.indexOf(t.id);
      return idx !== -1 ? { ...t, order: idx } : t;
    }),
  };
  saveData(updated);
  return updated;
}

export function importData(json: string): AppData | null {
  try {
    const parsed = JSON.parse(json);
    if (parsed.items && parsed.sections && parsed.checklistItems) {
      if (!parsed.dailyTasks) parsed.dailyTasks = [];
      if (!parsed.templateTasks) parsed.templateTasks = [];
      if (!parsed.notes) parsed.notes = [];
      // Restore user profile if present
      if (parsed._userProfile) {
        localStorage.setItem('simple-organizer-user-profile', JSON.stringify(parsed._userProfile));
      }
      // Remove meta keys before saving app data
      const { _userProfile, ...appData } = parsed;
      saveData(appData);
      return appData;
    }
    return null;
  } catch {
    return null;
  }
}

// Template Tasks
export function getTemplateTasks(data: AppData): TemplateTask[] {
  return (data.templateTasks || []).sort((a, b) => a.order - b.order);
}

export function createTemplateTask(data: AppData, task: Omit<TemplateTask, 'id'>): AppData {
  const newTask: TemplateTask = { ...task, id: uuid() };
  const updated = { ...data, templateTasks: [...(data.templateTasks || []), newTask] };
  saveData(updated);
  return updated;
}

export function updateTemplateTask(data: AppData, id: string, changes: Partial<TemplateTask>): AppData {
  const updated = {
    ...data,
    templateTasks: (data.templateTasks || []).map(t => t.id === id ? { ...t, ...changes } : t),
  };
  saveData(updated);
  return updated;
}

export function deleteTemplateTask(data: AppData, id: string): AppData {
  const updated = { ...data, templateTasks: (data.templateTasks || []).filter(t => t.id !== id) };
  saveData(updated);
  return updated;
}

export function applyTemplatesForDate(data: AppData, date: string): AppData {
  const dayOfWeek = new Date(date + 'T00:00:00').getDay();
  const templates = (data.templateTasks || []);
  const existingDailyTasks = (data.dailyTasks || []).filter(t => t.date === date);
  const existingTemplateIds = new Set(existingDailyTasks.filter(t => t.templateId).map(t => t.templateId));
  
  // Find templates that apply to this date and haven't been created yet
  const applicableTemplates = templates.filter(t => {
    if (existingTemplateIds.has(t.id)) return false;
    if (t.type === 'daily') return true;
    if (t.type === 'weekly' && t.dayOfWeek === dayOfWeek) return true;
    return false;
  });

  if (applicableTemplates.length === 0) return data;

  const maxOrder = existingDailyTasks.length > 0 ? Math.max(...existingDailyTasks.map(t => t.order)) + 1 : 0;
  
  const newTasks: DailyTask[] = applicableTemplates.map((t, i) => ({
    id: uuid(),
    date,
    templateId: t.id,
    title: t.title,
    isDone: false,
    order: maxOrder + i,
  }));

  const updated = { ...data, dailyTasks: [...(data.dailyTasks || []), ...newTasks] };
  saveData(updated);
  return updated;
}

// Notes
export function createNote(data: AppData, note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>): AppData {
  const now = new Date().toISOString();
  const newNote: Note = { ...note, id: uuid(), createdAt: now, updatedAt: now };
  const updated = { ...data, notes: [...(data.notes || []), newNote] };
  saveData(updated);
  return updated;
}

export function updateNote(data: AppData, id: string, changes: Partial<Note>): AppData {
  const updated = {
    ...data,
    notes: (data.notes || []).map(n => n.id === id ? { ...n, ...changes, updatedAt: new Date().toISOString() } : n),
  };
  saveData(updated);
  return updated;
}

export function deleteNote(data: AppData, id: string): AppData {
  const updated = { ...data, notes: (data.notes || []).filter(n => n.id !== id) };
  saveData(updated);
  return updated;
}
