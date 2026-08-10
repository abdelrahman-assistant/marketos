-- 0056: Phase 04 — Tasks module
-- Workspace-scoped tasks: assignee = workspace member, status workflow,
-- due dates. Employees can update only tasks assigned to them; managers
-- manage all tasks. RLS reuses user_has_workspace_access().

-- =============================================
-- 1. tasks table
-- =============================================
CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id UUID NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(btrim(title)) > 0),
  description TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  due_date TIMESTAMPTZ,
  assignee_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS tasks_board_idx ON public.tasks (workspace_id, deleted_at, status);
CREATE INDEX IF NOT EXISTS tasks_assignee_idx ON public.tasks (workspace_id, assignee_id, deleted_at);
CREATE INDEX IF NOT EXISTS tasks_due_date_idx ON public.tasks (workspace_id, due_date) WHERE deleted_at IS NULL;

-- =============================================
-- 2. updated_at trigger
-- =============================================
CREATE OR REPLACE FUNCTION public.set_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tasks_set_updated_at ON public.tasks;
CREATE TRIGGER tasks_set_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.set_tasks_updated_at();

-- =============================================
-- 3. RLS: members view; managers manage;
--    employees can update tasks assigned to them
-- =============================================
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Members can view tasks" ON public.tasks;
CREATE POLICY "Members can view tasks" ON public.tasks
  FOR SELECT
  USING (public.user_has_workspace_access(workspace_id, 'viewer'));

DROP POLICY IF EXISTS "Managers can create tasks" ON public.tasks;
CREATE POLICY "Managers can create tasks" ON public.tasks
  FOR INSERT
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'manager'));

DROP POLICY IF EXISTS "Managers can update tasks" ON public.tasks;
CREATE POLICY "Managers can update tasks" ON public.tasks
  FOR UPDATE
  USING (public.user_has_workspace_access(workspace_id, 'manager'))
  WITH CHECK (public.user_has_workspace_access(workspace_id, 'manager'));

DROP POLICY IF EXISTS "Assignees can update their tasks" ON public.tasks;
CREATE POLICY "Assignees can update their tasks" ON public.tasks
  FOR UPDATE
  USING (assignee_id = auth.uid())
  WITH CHECK (assignee_id = auth.uid());

DROP POLICY IF EXISTS "Managers can delete tasks" ON public.tasks;
CREATE POLICY "Managers can delete tasks" ON public.tasks
  FOR DELETE
  USING (public.user_has_workspace_access(workspace_id, 'manager'));
