import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { AppData, Item, Section, ChecklistItem, TaskStatus, DailyTask, TemplateTask, Note, Sprint, SprintStatus, DEFAULT_DATA } from '@/types';
import { itemsApi, sectionsApi, checklistItemsApi, dailyTasksApi, templateTasksApi, notesApi, sprintsApi } from '@/lib/apis';
import { supabase } from '@/integrations/supabase/client';
import { useUser } from '@clerk/clerk-react';
import { v4 as uuid } from 'uuid';

// ─── helpers: map API DTOs → domain types ────────────────────────────────────

function dtoToItem(d: any): Item {
  return {
    id: d.id, title: d.title, description: d.description ?? '',
    category: d.category, sourceType: d.sourceType, sourceUrl: d.sourceUrl,
    projectType: d.projectType, tags: d.tags ?? [],
    createdAt: d.createdAt, updatedAt: d.updatedAt,
  };
}
function dtoToSection(d: any): Section {
  return { id: d.id, itemId: d.itemId, title: d.title, order: d.order };
}
function dtoToChecklist(d: any): ChecklistItem {
  return {
    id: d.id, parentItemId: d.parentItemId, parentSectionId: d.parentSectionId,
    title: d.title, description: d.description, order: d.order,
    isDone: d.isDone, status: d.status, todayDate: d.todayDate, metadata: d.metadata,
    scheduledTime: d.scheduledTime, sprintId: d.sprintId,
  };
}
function dtoToDaily(d: any): DailyTask {
  return {
    id: d.id, date: d.date, checklistItemId: d.checklistItemId,
    templateId: d.templateId, title: d.title, isDone: d.isDone,
    order: d.order, category: d.category, parentTitle: d.parentTitle,
    scheduledTime: d.scheduledTime,
  };
}
function dtoToTemplate(d: any): TemplateTask {
  return { id: d.id, title: d.title, type: d.type, dayOfWeek: d.dayOfWeek, order: d.order };
}
function dtoToNote(d: any): Note {
  return { id: d.id, title: d.title, content: d.content, createdAt: d.createdAt, updatedAt: d.updatedAt };
}

// ─── Context interface ────────────────────────────────────────────────────────

interface AppContextType {
  data: AppData;
  loading: boolean;
  createItem: (item: Omit<Item, 'id' | 'createdAt' | 'updatedAt'>) => Item;
  updateItem: (id: string, changes: Partial<Item>) => void;
  deleteItem: (id: string) => void;
  createSection: (section: Omit<Section, 'id'>) => Section;
  updateSection: (id: string, changes: Partial<Section>) => void;
  deleteSection: (id: string) => void;
  createChecklistItem: (item: Omit<ChecklistItem, 'id'>) => void;
  createChecklistItems: (items: Omit<ChecklistItem, 'id'>[]) => void;
  updateChecklistItem: (id: string, changes: Partial<ChecklistItem>) => void;
  toggleChecklistItem: (id: string) => void;
  deleteChecklistItem: (id: string) => void;
  setChecklistItemStatus: (id: string, status: TaskStatus) => void;
  reorderChecklistItems: (orderedIds: string[]) => void;
  reorderSections: (orderedIds: string[]) => void;
  getDailyTasks: (date: string) => DailyTask[];
  createDailyTask: (task: Omit<DailyTask, 'id'>) => void;
  updateDailyTask: (id: string, changes: Partial<DailyTask>) => void;
  deleteDailyTask: (id: string) => void;
  reorderDailyTasks: (orderedIds: string[]) => void;
  createTemplateTask: (task: Omit<TemplateTask, 'id'>) => void;
  updateTemplateTask: (id: string, changes: Partial<TemplateTask>) => void;
  deleteTemplateTask: (id: string) => void;
  applyTemplatesForDate: (date: string) => void;
  createNote: (note: Omit<Note, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateNote: (id: string, changes: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  getProgress: (itemId: string) => { done: number; total: number; percent: number; inProgress: number };
  createSprint: (sprint: Omit<Sprint, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateSprint: (id: string, changes: Partial<Sprint>) => void;
  deleteSprint: (id: string) => void;
  assignTasksToSprint: (taskIds: string[], sprintId: string | null) => void;
  importData: (json: string) => boolean;
  exportData: () => string;
  refresh: () => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(DEFAULT_DATA);
  const [loading, setLoading] = useState(true);
  const { user } = useUser();
  const userId = user?.id ?? null;
  const userIdRef = useRef<string | null>(userId);
  userIdRef.current = userId;

  // ── Load all data from DB ──────────────────────────────────────────────────
  const refresh = useCallback(async () => {
    const uid = userIdRef.current;
    if (!uid) { setLoading(false); return; }

    const [items, sections, checklistItems, dailyTasks, templateTasks, notes, sprints] = await Promise.all([
      itemsApi.fetchItems(uid),
      sectionsApi.fetchAllSections(uid),
      checklistItemsApi.fetchAllChecklistItems(uid),
      dailyTasksApi.fetchAllDailyTasks(uid),
      templateTasksApi.fetchTemplateTasks(uid),
      notesApi.fetchNotes(uid),
      sprintsApi.fetchSprints(uid),
    ]);

    setData({
      items: (items.data ?? []).map(dtoToItem),
      sections: (sections.data ?? []).map(dtoToSection),
      checklistItems: (checklistItems.data ?? []).map(dtoToChecklist),
      dailyTasks: (dailyTasks.data ?? []).map(dtoToDaily),
      templateTasks: (templateTasks.data ?? []).map(dtoToTemplate),
      notes: (notes.data ?? []).map(dtoToNote),
      sprints: (sprints.data ?? []).map((d: any): Sprint => ({
        id: d.id, title: d.title, goal: d.goal, startDate: d.startDate,
        endDate: d.endDate, status: d.status, createdAt: d.createdAt, updatedAt: d.updatedAt,
      })),
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    if (userId) {
      refresh();
    } else {
      setData(DEFAULT_DATA);
      setLoading(false);
    }
  }, [userId, refresh]);

  // ── Optimistic helper ──────────────────────────────────────────────────────
  function optimistic<T>(updater: (prev: AppData) => AppData, dbCall: () => Promise<any>) {
    setData(updater);
    dbCall().catch(() => refresh());
  }

  const ctx: AppContextType = {
    data,
    loading,

    // ── Items ──────────────────────────────────────────────────────────────
    createItem: (itemData) => {
      const now = new Date().toISOString();
      const tempId = uuid();
      const newItem: Item = { ...itemData, id: tempId, createdAt: now, updatedAt: now };
      setData(prev => ({ ...prev, items: [...prev.items, newItem] }));
      itemsApi.createItem(itemData, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            items: prev.items.map(i => i.id === tempId ? dtoToItem(res.data!) : i),
          }));
        }
      });
      return newItem;
    },
    updateItem: (id, changes) => {
      optimistic(
        prev => ({ ...prev, items: prev.items.map(i => i.id === id ? { ...i, ...changes, updatedAt: new Date().toISOString() } : i) }),
        () => itemsApi.updateItem(id, changes as any),
      );
    },
    deleteItem: (id) => {
      optimistic(
        prev => ({
          ...prev,
          items: prev.items.filter(i => i.id !== id),
          sections: prev.sections.filter(s => s.itemId !== id),
          checklistItems: prev.checklistItems.filter(c => c.parentItemId !== id),
        }),
        () => itemsApi.deleteItem(id),
      );
    },

    // ── Sections ───────────────────────────────────────────────────────────
    createSection: (section) => {
      const tempId = uuid();
      const newSection: Section = { ...section, id: tempId };
      setData(prev => ({ ...prev, sections: [...prev.sections, newSection] }));
      sectionsApi.createSection(section, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            sections: prev.sections.map(s => s.id === tempId ? dtoToSection(res.data!) : s),
            checklistItems: prev.checklistItems.map(c =>
              c.parentSectionId === tempId ? { ...c, parentSectionId: res.data!.id } : c
            ),
          }));
        }
      });
      return newSection;
    },
    updateSection: (id, changes) => {
      optimistic(
        prev => ({ ...prev, sections: prev.sections.map(s => s.id === id ? { ...s, ...changes } : s) }),
        () => sectionsApi.updateSection(id, changes),
      );
    },
    deleteSection: (id) => {
      optimistic(
        prev => ({
          ...prev,
          sections: prev.sections.filter(s => s.id !== id),
          checklistItems: prev.checklistItems.filter(c => c.parentSectionId !== id),
        }),
        () => sectionsApi.deleteSection(id),
      );
    },
    reorderSections: (orderedIds) => {
      optimistic(
        prev => ({ ...prev, sections: prev.sections.map(s => { const idx = orderedIds.indexOf(s.id); return idx !== -1 ? { ...s, order: idx } : s; }) }),
        () => sectionsApi.reorderSections(orderedIds),
      );
    },

    // ── Checklist items ────────────────────────────────────────────────────
    createChecklistItem: (item) => {
      const tempId = uuid();
      const newItem: ChecklistItem = { ...item, id: tempId };
      setData(prev => ({ ...prev, checklistItems: [...prev.checklistItems, newItem] }));
      checklistItemsApi.createChecklistItem(item as any, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            checklistItems: prev.checklistItems.map(c => c.id === tempId ? dtoToChecklist(res.data!) : c),
          }));
        }
      });
    },
    createChecklistItems: (items) => {
      const tempItems = items.map(item => ({ ...item, id: uuid() }) as ChecklistItem);
      setData(prev => ({ ...prev, checklistItems: [...prev.checklistItems, ...tempItems] }));
      checklistItemsApi.createChecklistItemsBatch(items as any, userId!).then(res => {
        if (res.data) {
          setData(prev => {
            const tempIds = tempItems.map(t => t.id);
            let realIdx = 0;
            return {
              ...prev,
              checklistItems: prev.checklistItems.map(c => {
                const tIdx = tempIds.indexOf(c.id);
                if (tIdx !== -1 && res.data![realIdx]) {
                  return dtoToChecklist(res.data![realIdx++]);
                }
                return c;
              }),
            };
          });
        }
      });
    },
    updateChecklistItem: (id, changes) => {
      optimistic(
        prev => ({ ...prev, checklistItems: prev.checklistItems.map(c => c.id === id ? { ...c, ...changes } : c) }),
        () => checklistItemsApi.updateChecklistItem(id, changes as any),
      );
    },
    toggleChecklistItem: (id) => {
      setData(prev => {
        const item = prev.checklistItems.find(c => c.id === id);
        if (!item) return prev;
        const newIsDone = !item.isDone;
        const newStatus: TaskStatus = newIsDone ? 'done' : 'todo';
        const changes = { isDone: newIsDone, status: newStatus };
        checklistItemsApi.updateChecklistItem(id, changes).catch(() => refresh());
        return { ...prev, checklistItems: prev.checklistItems.map(c => c.id === id ? { ...c, ...changes } : c) };
      });
    },
    deleteChecklistItem: (id) => {
      optimistic(
        prev => ({ ...prev, checklistItems: prev.checklistItems.filter(c => c.id !== id) }),
        () => checklistItemsApi.deleteChecklistItem(id),
      );
    },
    setChecklistItemStatus: (id, status) => {
      optimistic(
        prev => ({ ...prev, checklistItems: prev.checklistItems.map(c => c.id === id ? { ...c, status, isDone: status === 'done' } : c) }),
        () => checklistItemsApi.updateChecklistItem(id, { status, isDone: status === 'done' }),
      );
    },
    reorderChecklistItems: (orderedIds) => {
      optimistic(
        prev => ({ ...prev, checklistItems: prev.checklistItems.map(c => { const idx = orderedIds.indexOf(c.id); return idx !== -1 ? { ...c, order: idx } : c; }) }),
        () => checklistItemsApi.reorderChecklistItems(orderedIds),
      );
    },

    // ── Daily tasks ────────────────────────────────────────────────────────
    getDailyTasks: (date) => data.dailyTasks.filter(t => t.date === date).sort((a, b) => a.order - b.order),
    createDailyTask: (task) => {
      const tempId = uuid();
      const newTask: DailyTask = { ...task, id: tempId };
      setData(prev => ({ ...prev, dailyTasks: [...prev.dailyTasks, newTask] }));
      dailyTasksApi.createDailyTask(task as any, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            dailyTasks: prev.dailyTasks.map(t => t.id === tempId ? dtoToDaily(res.data!) : t),
          }));
        }
      });
    },
    updateDailyTask: (id, changes) => {
      optimistic(
        prev => ({ ...prev, dailyTasks: prev.dailyTasks.map(t => t.id === id ? { ...t, ...changes } : t) }),
        () => dailyTasksApi.updateDailyTask(id, changes as any),
      );
    },
    deleteDailyTask: (id) => {
      optimistic(
        prev => ({ ...prev, dailyTasks: prev.dailyTasks.filter(t => t.id !== id) }),
        () => dailyTasksApi.deleteDailyTask(id),
      );
    },
    reorderDailyTasks: (orderedIds) => {
      optimistic(
        prev => ({ ...prev, dailyTasks: prev.dailyTasks.map(t => { const idx = orderedIds.indexOf(t.id); return idx !== -1 ? { ...t, order: idx } : t; }) }),
        () => dailyTasksApi.reorderDailyTasks(orderedIds),
      );
    },

    // ── Template tasks ─────────────────────────────────────────────────────
    createTemplateTask: (task) => {
      const tempId = uuid();
      const newTask: TemplateTask = { ...task, id: tempId };
      setData(prev => ({ ...prev, templateTasks: [...prev.templateTasks, newTask] }));
      templateTasksApi.createTemplateTask(task as any, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            templateTasks: prev.templateTasks.map(t => t.id === tempId ? dtoToTemplate(res.data!) : t),
          }));
        }
      });
    },
    updateTemplateTask: (id, changes) => {
      optimistic(
        prev => ({ ...prev, templateTasks: prev.templateTasks.map(t => t.id === id ? { ...t, ...changes } : t) }),
        () => templateTasksApi.updateTemplateTask(id, changes as any),
      );
    },
    deleteTemplateTask: (id) => {
      optimistic(
        prev => ({ ...prev, templateTasks: prev.templateTasks.filter(t => t.id !== id) }),
        () => templateTasksApi.deleteTemplateTask(id),
      );
    },
    applyTemplatesForDate: (date) => {
      const dayOfWeek = new Date(date + 'T00:00:00').getDay();
      const templates = data.templateTasks;
      const existingDailyTasks = data.dailyTasks.filter(t => t.date === date);
      const existingTemplateIds = new Set(existingDailyTasks.filter(t => t.templateId).map(t => t.templateId));
      const applicable = templates.filter(t => {
        if (existingTemplateIds.has(t.id)) return false;
        if (t.type === 'daily') return true;
        if (t.type === 'weekly' && t.dayOfWeek === dayOfWeek) return true;
        return false;
      });
      if (applicable.length === 0) return;
      const maxOrder = existingDailyTasks.length > 0 ? Math.max(...existingDailyTasks.map(t => t.order)) + 1 : 0;
      const newTasks: Omit<DailyTask, 'id'>[] = applicable.map((t, i) => ({
        date, templateId: t.id, title: t.title, isDone: false, order: maxOrder + i,
      }));
      const tempTasks: DailyTask[] = newTasks.map(t => ({ ...t, id: uuid() }));
      setData(prev => ({ ...prev, dailyTasks: [...prev.dailyTasks, ...tempTasks] }));
      dailyTasksApi.createDailyTasksBatch(newTasks as any, userId!).then(() => refresh());
    },

    // ── Notes ──────────────────────────────────────────────────────────────
    createNote: (note) => {
      const now = new Date().toISOString();
      const tempId = uuid();
      const newNote: Note = { ...note, id: tempId, createdAt: now, updatedAt: now };
      setData(prev => ({ ...prev, notes: [newNote, ...prev.notes] }));
      notesApi.createNote(note, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            notes: prev.notes.map(n => n.id === tempId ? dtoToNote(res.data!) : n),
          }));
        }
      });
    },
    updateNote: (id, changes) => {
      optimistic(
        prev => ({
          ...prev,
          notes: prev.notes.map(n => n.id === id ? { ...n, ...changes, updatedAt: new Date().toISOString() } : n),
        }),
        () => notesApi.updateNote(id, changes),
      );
    },
    deleteNote: (id) => {
      optimistic(
        prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== id) }),
        () => notesApi.deleteNote(id),
      );
    },

    // ── Utilities ──────────────────────────────────────────────────────────
    getProgress: (itemId) => {
      const items = data.checklistItems.filter(c => c.parentItemId === itemId);
      const done = items.filter(c => c.status === 'done').length;
      const inProgress = items.filter(c => c.status === 'in-progress').length;
      const total = items.length;
      return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100), inProgress };
    },

    // ── Sprints ────────────────────────────────────────────────────────────
    createSprint: (sprintData) => {
      const now = new Date().toISOString();
      const tempId = uuid();
      const newSprint: Sprint = { ...sprintData, id: tempId, createdAt: now, updatedAt: now };
      setData(prev => ({ ...prev, sprints: [newSprint, ...prev.sprints] }));
      sprintsApi.createSprint({ title: sprintData.title, goal: sprintData.goal, startDate: sprintData.startDate, endDate: sprintData.endDate }, userId!).then(res => {
        if (res.data) {
          setData(prev => ({
            ...prev,
            sprints: prev.sprints.map(s => s.id === tempId ? {
              id: res.data!.id, title: res.data!.title, goal: res.data!.goal,
              startDate: res.data!.startDate, endDate: res.data!.endDate,
              status: res.data!.status as SprintStatus, createdAt: res.data!.createdAt, updatedAt: res.data!.updatedAt,
            } : s),
          }));
        }
      });
    },
    updateSprint: (id, changes) => {
      optimistic(
        prev => ({ ...prev, sprints: prev.sprints.map(s => s.id === id ? { ...s, ...changes, updatedAt: new Date().toISOString() } : s) }),
        () => sprintsApi.updateSprint(id, changes as any),
      );
    },
    deleteSprint: (id) => {
      optimistic(
        prev => ({
          ...prev,
          sprints: prev.sprints.filter(s => s.id !== id),
          checklistItems: prev.checklistItems.map(c => c.sprintId === id ? { ...c, sprintId: undefined } : c),
        }),
        () => sprintsApi.deleteSprint(id),
      );
    },
    assignTasksToSprint: (taskIds, sprintId) => {
      optimistic(
        prev => ({
          ...prev,
          checklistItems: prev.checklistItems.map(c =>
            taskIds.includes(c.id) ? { ...c, sprintId: sprintId ?? undefined } : c
          ),
        }),
        () => sprintsApi.assignTasksToSprint(taskIds, sprintId),
      );
    },

    importData: (json) => {
      try {
        const parsed = JSON.parse(json);
        if (parsed.items && parsed.sections && parsed.checklistItems) {
           setData({
            items: (parsed.items || []),
            sections: (parsed.sections || []),
            checklistItems: (parsed.checklistItems || []),
            dailyTasks: (parsed.dailyTasks || []),
            templateTasks: (parsed.templateTasks || []),
            notes: (parsed.notes || []),
            sprints: (parsed.sprints || []),
          });
          return true;
        }
        return false;
      } catch { return false; }
    },
    exportData: () => {
      const userProfile = localStorage.getItem('simple-organizer-user-profile');
      return JSON.stringify({
        ...data,
        _userProfile: userProfile ? JSON.parse(userProfile) : null,
        _exportedAt: new Date().toISOString(),
      }, null, 2);
    },
    refresh,
  };

  return <AppContext.Provider value={ctx}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
