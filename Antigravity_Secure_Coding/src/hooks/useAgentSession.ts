import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "@/lib/auditLog";

export type AgentStatus = "RUNNING" | "PAUSED" | "BLOCKED" | "SAFE" | "IDLE";

export function useAgentSession(userId: string | undefined, projectId: string | undefined) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [status, setStatus] = useState<AgentStatus>("IDLE");
  const [riskScore, setRiskScore] = useState(0);

  const startSession = useCallback(async () => {
    if (!userId || !projectId) return null;
    const { data, error } = await supabase
      .from("agent_sessions")
      .insert({ user_id: userId, project_id: projectId, status: "RUNNING", risk_score: 0 })
      .select("id")
      .single();
    if (error || !data) return null;
    setSessionId(data.id);
    setStatus("RUNNING");
    setRiskScore(0);
    await logAudit({ userId, action: "agent_start", projectId, agentSessionId: data.id });
    return data.id;
  }, [userId, projectId]);

  const updateStatus = useCallback(async (newStatus: AgentStatus) => {
    if (!sessionId || !userId) return;
    const updates: Record<string, unknown> = { status: newStatus };
    if (newStatus === "SAFE" || newStatus === "IDLE") updates.terminated_at = new Date().toISOString();
    await supabase.from("agent_sessions").update(updates).eq("id", sessionId);
    setStatus(newStatus);

    const actionMap: Record<string, string> = {
      PAUSED: "agent_pause",
      RUNNING: "agent_resume",
      BLOCKED: "agent_blocked",
      SAFE: "agent_stop",
    };
    if (actionMap[newStatus]) {
      await logAudit({
        userId,
        action: actionMap[newStatus] as any,
        projectId,
        agentSessionId: sessionId,
        riskLevel: newStatus === "BLOCKED" ? "CRITICAL" : "LOW",
      });
    }
  }, [sessionId, userId, projectId]);

  const updateRiskScore = useCallback(async (score: number) => {
    setRiskScore(score);
    if (!sessionId) return;
    await supabase.from("agent_sessions").update({ risk_score: score }).eq("id", sessionId);
    if (score >= 81) {
      await updateStatus("BLOCKED");
    }
  }, [sessionId, updateStatus]);

  const endSession = useCallback(async () => {
    if (sessionId) {
      await updateStatus("SAFE");
    }
    setSessionId(null);
    setStatus("IDLE");
    setRiskScore(0);
  }, [sessionId, updateStatus]);

  return { sessionId, status, riskScore, startSession, updateStatus, updateRiskScore, endSession };
}
