
-- Create sprints table
CREATE TABLE public.sprints (
  id UUID NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  goal TEXT NOT NULL DEFAULT '',
  start_date TEXT,
  end_date TEXT,
  status TEXT NOT NULL DEFAULT 'planning',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add sprint_id to checklist_items
ALTER TABLE public.checklist_items ADD COLUMN sprint_id UUID REFERENCES public.sprints(id) ON DELETE SET NULL;

-- RLS for sprints
ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view sprints" ON public.sprints FOR SELECT USING (true);
CREATE POLICY "Anon can insert sprints" ON public.sprints FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update sprints" ON public.sprints FOR UPDATE USING (true);
CREATE POLICY "Anon can delete sprints" ON public.sprints FOR DELETE USING (true);
