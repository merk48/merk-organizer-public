
-- Drop old auth.uid()-based RLS policies and replace with anon key + user_id column filtering
-- Since we're moving to Clerk auth (external), we use the anon key and filter by user_id in app code.
-- Policies allow all anon/authenticated access; row-level isolation is enforced by API-level user_id filters.

-- ── items ──────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view their own items" ON public.items;
DROP POLICY IF EXISTS "Users can insert their own items" ON public.items;
DROP POLICY IF EXISTS "Users can update their own items" ON public.items;
DROP POLICY IF EXISTS "Users can delete their own items" ON public.items;

CREATE POLICY "Anon can view items by user_id" ON public.items
  FOR SELECT USING (true);
CREATE POLICY "Anon can insert items" ON public.items
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update items" ON public.items
  FOR UPDATE USING (true);
CREATE POLICY "Anon can delete items" ON public.items
  FOR DELETE USING (true);

-- ── sections ───────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view their own sections" ON public.sections;
DROP POLICY IF EXISTS "Users can insert their own sections" ON public.sections;
DROP POLICY IF EXISTS "Users can update their own sections" ON public.sections;
DROP POLICY IF EXISTS "Users can delete their own sections" ON public.sections;

CREATE POLICY "Anon can view sections" ON public.sections
  FOR SELECT USING (true);
CREATE POLICY "Anon can insert sections" ON public.sections
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update sections" ON public.sections
  FOR UPDATE USING (true);
CREATE POLICY "Anon can delete sections" ON public.sections
  FOR DELETE USING (true);

-- ── checklist_items ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view their own checklist_items" ON public.checklist_items;
DROP POLICY IF EXISTS "Users can insert their own checklist_items" ON public.checklist_items;
DROP POLICY IF EXISTS "Users can update their own checklist_items" ON public.checklist_items;
DROP POLICY IF EXISTS "Users can delete their own checklist_items" ON public.checklist_items;

CREATE POLICY "Anon can view checklist_items" ON public.checklist_items
  FOR SELECT USING (true);
CREATE POLICY "Anon can insert checklist_items" ON public.checklist_items
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update checklist_items" ON public.checklist_items
  FOR UPDATE USING (true);
CREATE POLICY "Anon can delete checklist_items" ON public.checklist_items
  FOR DELETE USING (true);

-- ── daily_tasks ────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view their own daily_tasks" ON public.daily_tasks;
DROP POLICY IF EXISTS "Users can insert their own daily_tasks" ON public.daily_tasks;
DROP POLICY IF EXISTS "Users can update their own daily_tasks" ON public.daily_tasks;
DROP POLICY IF EXISTS "Users can delete their own daily_tasks" ON public.daily_tasks;

CREATE POLICY "Anon can view daily_tasks" ON public.daily_tasks
  FOR SELECT USING (true);
CREATE POLICY "Anon can insert daily_tasks" ON public.daily_tasks
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update daily_tasks" ON public.daily_tasks
  FOR UPDATE USING (true);
CREATE POLICY "Anon can delete daily_tasks" ON public.daily_tasks
  FOR DELETE USING (true);

-- ── template_tasks ─────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view their own template_tasks" ON public.template_tasks;
DROP POLICY IF EXISTS "Users can insert their own template_tasks" ON public.template_tasks;
DROP POLICY IF EXISTS "Users can update their own template_tasks" ON public.template_tasks;
DROP POLICY IF EXISTS "Users can delete their own template_tasks" ON public.template_tasks;

CREATE POLICY "Anon can view template_tasks" ON public.template_tasks
  FOR SELECT USING (true);
CREATE POLICY "Anon can insert template_tasks" ON public.template_tasks
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update template_tasks" ON public.template_tasks
  FOR UPDATE USING (true);
CREATE POLICY "Anon can delete template_tasks" ON public.template_tasks
  FOR DELETE USING (true);

-- ── notes ──────────────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "Users can view their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can insert their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can update their own notes" ON public.notes;
DROP POLICY IF EXISTS "Users can delete their own notes" ON public.notes;

CREATE POLICY "Anon can view notes" ON public.notes
  FOR SELECT USING (true);
CREATE POLICY "Anon can insert notes" ON public.notes
  FOR INSERT WITH CHECK (true);
CREATE POLICY "Anon can update notes" ON public.notes
  FOR UPDATE USING (true);
CREATE POLICY "Anon can delete notes" ON public.notes
  FOR DELETE USING (true);
