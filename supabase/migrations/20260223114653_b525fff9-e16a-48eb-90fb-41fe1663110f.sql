
-- Project templates
CREATE TABLE public.project_templates (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id text NOT NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT 'project',
  description text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);
ALTER TABLE public.project_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view project_templates" ON public.project_templates FOR SELECT USING (true);
CREATE POLICY "Anon can insert project_templates" ON public.project_templates FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update project_templates" ON public.project_templates FOR UPDATE USING (true);
CREATE POLICY "Anon can delete project_templates" ON public.project_templates FOR DELETE USING (true);

-- Template sections
CREATE TABLE public.project_template_sections (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  template_id uuid NOT NULL REFERENCES public.project_templates(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  title text NOT NULL,
  "order" integer NOT NULL DEFAULT 0
);
ALTER TABLE public.project_template_sections ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view project_template_sections" ON public.project_template_sections FOR SELECT USING (true);
CREATE POLICY "Anon can insert project_template_sections" ON public.project_template_sections FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update project_template_sections" ON public.project_template_sections FOR UPDATE USING (true);
CREATE POLICY "Anon can delete project_template_sections" ON public.project_template_sections FOR DELETE USING (true);

-- Template tasks
CREATE TABLE public.project_template_tasks (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  template_id uuid NOT NULL REFERENCES public.project_templates(id) ON DELETE CASCADE,
  section_id uuid REFERENCES public.project_template_sections(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  title text NOT NULL,
  task_type text NOT NULL DEFAULT 'text',
  url text,
  metadata jsonb,
  "order" integer NOT NULL DEFAULT 0
);
ALTER TABLE public.project_template_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view project_template_tasks" ON public.project_template_tasks FOR SELECT USING (true);
CREATE POLICY "Anon can insert project_template_tasks" ON public.project_template_tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update project_template_tasks" ON public.project_template_tasks FOR UPDATE USING (true);
CREATE POLICY "Anon can delete project_template_tasks" ON public.project_template_tasks FOR DELETE USING (true);
