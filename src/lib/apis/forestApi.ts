import { supabase } from '@/integrations/supabase/client';

export interface FocusSessionDTO {
  id: string;
  userId: string;
  sessionDate: string;
  durationSeconds: number;
  sessionType: 'timer' | 'stopwatch';
  treeType: 'pine' | 'sakura';
  tag: string;
  completed: boolean;
  createdAt: string;
}

export interface DayStateDTO {
  id: string;
  userId: string;
  currentDateLabel: string;
  dayMode: 'normal' | 'merk';
  dayEnded: boolean;
  updatedAt: string;
}

function mapSession(row: any): FocusSessionDTO {
  return {
    id: row.id,
    userId: row.user_id,
    sessionDate: row.session_date,
    durationSeconds: row.duration_seconds,
    sessionType: row.session_type,
    treeType: row.tree_type,
    tag: row.tag,
    completed: row.completed,
    createdAt: row.created_at,
  };
}

function mapDayState(row: any): DayStateDTO {
  return {
    id: row.id,
    userId: row.user_id,
    currentDateLabel: row.current_date_label,
    dayMode: row.day_mode,
    dayEnded: row.day_ended,
    updatedAt: row.updated_at,
  };
}

// Sessions
export async function fetchSessionsByDate(userId: string, date: string): Promise<FocusSessionDTO[]> {
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .eq('session_date', date)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map(mapSession);
}

export async function fetchSessionsInRange(userId: string, startDate: string, endDate: string): Promise<FocusSessionDTO[]> {
  const { data, error } = await supabase
    .from('focus_sessions')
    .select('*')
    .eq('user_id', userId)
    .gte('session_date', startDate)
    .lte('session_date', endDate)
    .order('session_date', { ascending: true });
  if (error) throw error;
  return (data || []).map(mapSession);
}

export async function createSession(session: Omit<FocusSessionDTO, 'id' | 'createdAt'>): Promise<FocusSessionDTO> {
  const { data, error } = await supabase
    .from('focus_sessions')
    .insert({
      user_id: session.userId,
      session_date: session.sessionDate,
      duration_seconds: session.durationSeconds,
      session_type: session.sessionType,
      tree_type: session.treeType,
      tag: session.tag,
      completed: session.completed,
    })
    .select()
    .single();
  if (error) throw error;
  return mapSession(data);
}

export async function deleteSession(id: string): Promise<void> {
  const { error } = await supabase.from('focus_sessions').delete().eq('id', id);
  if (error) throw error;
}

// Day State
export async function fetchDayState(userId: string): Promise<DayStateDTO | null> {
  const { data, error } = await supabase
    .from('forest_day_state')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data ? mapDayState(data) : null;
}

export async function upsertDayState(state: Omit<DayStateDTO, 'id' | 'updatedAt'>): Promise<DayStateDTO> {
  const { data, error } = await supabase
    .from('forest_day_state')
    .upsert(
      {
        user_id: state.userId,
        current_date_label: state.currentDateLabel,
        day_mode: state.dayMode,
        day_ended: state.dayEnded,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select()
    .single();
  if (error) throw error;
  return mapDayState(data);
}
