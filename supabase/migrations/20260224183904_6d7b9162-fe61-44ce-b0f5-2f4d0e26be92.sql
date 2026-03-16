
-- Table to store focus sessions (timer/stopwatch)
CREATE TABLE public.focus_sessions (
  id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id TEXT NOT NULL,
  session_date TEXT NOT NULL, -- the logical date (supports Merk-Type where day extends past midnight)
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  session_type TEXT NOT NULL DEFAULT 'timer', -- 'timer' or 'stopwatch'
  tree_type TEXT NOT NULL DEFAULT 'pine', -- 'pine' or 'sakura'
  tag TEXT NOT NULL DEFAULT 'Study',
  completed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view focus_sessions" ON public.focus_sessions FOR SELECT USING (true);
CREATE POLICY "Anon can insert focus_sessions" ON public.focus_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update focus_sessions" ON public.focus_sessions FOR UPDATE USING (true);
CREATE POLICY "Anon can delete focus_sessions" ON public.focus_sessions FOR DELETE USING (true);

-- Table to track the user's current day state (for Merk-Type)
CREATE TABLE public.forest_day_state (
  id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id TEXT NOT NULL UNIQUE,
  current_date_label TEXT NOT NULL,
  day_mode TEXT NOT NULL DEFAULT 'normal', -- 'normal' or 'merk'
  day_ended BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.forest_day_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view forest_day_state" ON public.forest_day_state FOR SELECT USING (true);
CREATE POLICY "Anon can insert forest_day_state" ON public.forest_day_state FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update forest_day_state" ON public.forest_day_state FOR UPDATE USING (true);
CREATE POLICY "Anon can delete forest_day_state" ON public.forest_day_state FOR DELETE USING (true);
