
-- File versions table (for VFS versioning)
CREATE TABLE public.file_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  file_id uuid NOT NULL REFERENCES public.project_files(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '',
  version_number integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.file_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own file versions"
ON public.file_versions FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.project_files pf
    JOIN public.projects p ON p.id = pf.project_id
    WHERE pf.id = file_versions.file_id
    AND p.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.project_files pf
    JOIN public.projects p ON p.id = pf.project_id
    WHERE pf.id = file_versions.file_id
    AND p.user_id = auth.uid()
  )
);

CREATE INDEX idx_file_versions_file ON public.file_versions(file_id);

-- Project secrets table
CREATE TABLE public.project_secrets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  key text NOT NULL,
  encrypted_value text NOT NULL DEFAULT '',
  description text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(project_id, key)
);

ALTER TABLE public.project_secrets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own project secrets"
ON public.project_secrets FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.projects WHERE projects.id = project_secrets.project_id AND projects.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects WHERE projects.id = project_secrets.project_id AND projects.user_id = auth.uid())
);

-- Agent permissions table
CREATE TABLE public.agent_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL UNIQUE REFERENCES public.projects(id) ON DELETE CASCADE,
  permissions jsonb NOT NULL DEFAULT '{
    "can_create_files": true,
    "can_modify_files": true,
    "can_delete_files": false,
    "can_execute_code": false,
    "can_access_network": false,
    "can_read_secrets": false,
    "can_modify_secrets": false,
    "max_file_size_bytes": 500000,
    "allowed_languages": ["typescript","javascript","python","html","css","json","markdown","sql","yaml"],
    "blocked_file_extensions": ["exe","sh","bat","cmd","ps1","dll","so","bin"]
  }',
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.agent_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own agent permissions"
ON public.agent_permissions FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.projects WHERE projects.id = agent_permissions.project_id AND projects.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects WHERE projects.id = agent_permissions.project_id AND projects.user_id = auth.uid())
);

-- Security policy findings history (for dashboard charts over time)
CREATE TABLE public.security_scan_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  critical_count integer NOT NULL DEFAULT 0,
  high_count integer NOT NULL DEFAULT 0,
  medium_count integer NOT NULL DEFAULT 0,
  low_count integer NOT NULL DEFAULT 0,
  total_risk_score integer NOT NULL DEFAULT 0,
  scanned_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.security_scan_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can CRUD own scan history"
ON public.security_scan_history FOR ALL
USING (
  EXISTS (SELECT 1 FROM public.projects WHERE projects.id = security_scan_history.project_id AND projects.user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.projects WHERE projects.id = security_scan_history.project_id AND projects.user_id = auth.uid())
);

CREATE INDEX idx_scan_history_project ON public.security_scan_history(project_id);
CREATE INDEX idx_project_secrets_project ON public.project_secrets(project_id);

-- Updated_at triggers for new tables
CREATE TRIGGER update_project_secrets_updated_at BEFORE UPDATE ON public.project_secrets FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_agent_permissions_updated_at BEFORE UPDATE ON public.agent_permissions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
