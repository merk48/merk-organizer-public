
-- Change user_id columns from uuid to text to support Clerk user IDs (e.g. "user_2abc...")
-- Drop old auth.uid() restrictive policies first

-- ── items ──────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users manage own items" ON public.items;
ALTER TABLE public.items ALTER COLUMN user_id TYPE text USING user_id::text;

-- ── sections ───────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users manage own sections" ON public.sections;
ALTER TABLE public.sections ALTER COLUMN user_id TYPE text USING user_id::text;

-- ── checklist_items ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users manage own checklist items" ON public.checklist_items;
ALTER TABLE public.checklist_items ALTER COLUMN user_id TYPE text USING user_id::text;

-- ── daily_tasks ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users manage own daily tasks" ON public.daily_tasks;
ALTER TABLE public.daily_tasks ALTER COLUMN user_id TYPE text USING user_id::text;

-- ── template_tasks ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users manage own template tasks" ON public.template_tasks;
ALTER TABLE public.template_tasks ALTER COLUMN user_id TYPE text USING user_id::text;

-- ── notes ──────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users manage own notes" ON public.notes;
ALTER TABLE public.notes ALTER COLUMN user_id TYPE text USING user_id::text;
