import { supabase } from "@/integrations/supabase/client";

type AuditAction =
  | "file_create"
  | "file_modify"
  | "file_delete"
  | "agent_start"
  | "agent_pause"
  | "agent_resume"
  | "agent_stop"
  | "agent_blocked"
  | "threat_detected";

type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export async function logAudit(params: {
  userId: string;
  action: AuditAction;
  projectId?: string;
  agentSessionId?: string;
  riskLevel?: RiskLevel;
  metadata?: Record<string, unknown>;
}) {
  const row = {
    user_id: params.userId,
    action: params.action,
    project_id: params.projectId ?? null,
    agent_session_id: params.agentSessionId ?? null,
    risk_level: params.riskLevel ?? "LOW",
    metadata: (params.metadata ?? {}) as import("@/integrations/supabase/types").Json,
  };
  const { error } = await supabase.from("audit_logs").insert([row]);
  if (error) console.error("Audit log failed:", error);
}
