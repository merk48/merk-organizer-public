
-- Plans table
CREATE TABLE public.plans (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view plans" ON public.plans FOR SELECT USING (true);
CREATE POLICY "Anon can insert plans" ON public.plans FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update plans" ON public.plans FOR UPDATE USING (true);
CREATE POLICY "Anon can delete plans" ON public.plans FOR DELETE USING (true);

-- Plan milestones (the "big elements" in the roadmap)
CREATE TABLE public.plan_milestones (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  "order" integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.plan_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view plan_milestones" ON public.plan_milestones FOR SELECT USING (true);
CREATE POLICY "Anon can insert plan_milestones" ON public.plan_milestones FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update plan_milestones" ON public.plan_milestones FOR UPDATE USING (true);
CREATE POLICY "Anon can delete plan_milestones" ON public.plan_milestones FOR DELETE USING (true);

-- Plan milestone items (courses/projects/others/links/youtube under a milestone)
CREATE TABLE public.plan_milestone_items (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  milestone_id uuid NOT NULL REFERENCES public.plan_milestones(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  item_id uuid REFERENCES public.items(id) ON DELETE SET NULL,
  title text NOT NULL,
  item_type text NOT NULL DEFAULT 'text',
  url text,
  "order" integer NOT NULL DEFAULT 0,
  metadata jsonb
);

ALTER TABLE public.plan_milestone_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anon can view plan_milestone_items" ON public.plan_milestone_items FOR SELECT USING (true);
CREATE POLICY "Anon can insert plan_milestone_items" ON public.plan_milestone_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update plan_milestone_items" ON public.plan_milestone_items FOR UPDATE USING (true);
CREATE POLICY "Anon can delete plan_milestone_items" ON public.plan_milestone_items FOR DELETE USING (true);
