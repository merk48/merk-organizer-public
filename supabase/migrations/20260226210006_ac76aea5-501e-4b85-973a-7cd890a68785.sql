
-- Tutor repos table
CREATE TABLE public.tutor_repos (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id text NOT NULL,
  repo_url text NOT NULL,
  owner text NOT NULL,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  languages jsonb NOT NULL DEFAULT '[]'::jsonb,
  frameworks jsonb NOT NULL DEFAULT '[]'::jsonb,
  file_tree jsonb NOT NULL DEFAULT '[]'::jsonb,
  architecture_summary text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tutor_repos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view tutor_repos" ON public.tutor_repos FOR SELECT USING (true);
CREATE POLICY "Anon can insert tutor_repos" ON public.tutor_repos FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update tutor_repos" ON public.tutor_repos FOR UPDATE USING (true);
CREATE POLICY "Anon can delete tutor_repos" ON public.tutor_repos FOR DELETE USING (true);

-- Tutor file summaries
CREATE TABLE public.tutor_file_summaries (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  repo_id uuid NOT NULL REFERENCES public.tutor_repos(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  file_path text NOT NULL,
  language text NOT NULL DEFAULT '',
  summary text NOT NULL DEFAULT '',
  content_preview text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tutor_file_summaries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view tutor_file_summaries" ON public.tutor_file_summaries FOR SELECT USING (true);
CREATE POLICY "Anon can insert tutor_file_summaries" ON public.tutor_file_summaries FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update tutor_file_summaries" ON public.tutor_file_summaries FOR UPDATE USING (true);
CREATE POLICY "Anon can delete tutor_file_summaries" ON public.tutor_file_summaries FOR DELETE USING (true);

-- Chat messages for repo Q&A
CREATE TABLE public.tutor_chat_messages (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  repo_id uuid NOT NULL REFERENCES public.tutor_repos(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  role text NOT NULL DEFAULT 'user',
  content text NOT NULL DEFAULT '',
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tutor_chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view tutor_chat_messages" ON public.tutor_chat_messages FOR SELECT USING (true);
CREATE POLICY "Anon can insert tutor_chat_messages" ON public.tutor_chat_messages FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can delete tutor_chat_messages" ON public.tutor_chat_messages FOR DELETE USING (true);

-- Learning roadmap
CREATE TABLE public.tutor_roadmaps (
  id uuid NOT NULL DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  repo_id uuid NOT NULL REFERENCES public.tutor_repos(id) ON DELETE CASCADE,
  user_id text NOT NULL,
  modules jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.tutor_roadmaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anon can view tutor_roadmaps" ON public.tutor_roadmaps FOR SELECT USING (true);
CREATE POLICY "Anon can insert tutor_roadmaps" ON public.tutor_roadmaps FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update tutor_roadmaps" ON public.tutor_roadmaps FOR UPDATE USING (true);
CREATE POLICY "Anon can delete tutor_roadmaps" ON public.tutor_roadmaps FOR DELETE USING (true);
