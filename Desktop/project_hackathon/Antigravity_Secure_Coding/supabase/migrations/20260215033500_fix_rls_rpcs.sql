-- RPC to get project files (bypassing table RLS if needed, but checking ownership)
CREATE OR REPLACE FUNCTION public.get_project_files(p_project_id UUID)
RETURNS SETOF public.project_files
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Explicitly check if the user owns the project
  IF EXISTS (SELECT 1 FROM public.projects WHERE id = p_project_id AND user_id = auth.uid()) THEN
    RETURN QUERY SELECT * FROM public.project_files WHERE project_id = p_project_id;
  ELSE
    RETURN;
  END IF;
END;
$$;

-- RPC to get chat messages
CREATE OR REPLACE FUNCTION public.get_project_chat_messages(p_project_id UUID)
RETURNS SETOF public.chat_messages
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.projects WHERE id = p_project_id AND user_id = auth.uid()) THEN
    RETURN QUERY SELECT * FROM public.chat_messages WHERE project_id = p_project_id ORDER BY created_at ASC;
  ELSE
    RETURN;
  END IF;
END;
$$;
