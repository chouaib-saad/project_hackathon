import { ShieldCheck, ShieldAlert, GitBranch, Activity } from "lucide-react";
import type { AgentStatus } from "@/hooks/useAgentSession";
import { cn } from "@/lib/utils";

interface StatusBarProps {
  activeFileName?: string;
  activeLanguage?: string;
  findingsCount: number;
  isScanning: boolean;
  agentStatus?: AgentStatus;
  riskScore?: number;
}

export function StatusBar({ activeFileName, activeLanguage, findingsCount, isScanning, agentStatus, riskScore }: StatusBarProps) {
  return (
    <footer className="h-6 flex items-center justify-between px-3 border-t border-border/50 bg-card/30 text-[10px] text-muted-foreground">
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <GitBranch className="h-3 w-3" />
          <span>main</span>
        </div>
        {isScanning ? (
          <div className="flex items-center gap-1 text-primary">
            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Scanning...
          </div>
        ) : findingsCount > 0 ? (
          <div className="flex items-center gap-1 text-destructive">
            <ShieldAlert className="h-3 w-3" />
            {findingsCount} issue{findingsCount !== 1 ? "s" : ""}
          </div>
        ) : (
          <div className="flex items-center gap-1 text-primary">
            <ShieldCheck className="h-3 w-3" />
            Secure
          </div>
        )}
        {agentStatus && agentStatus !== "IDLE" && (
          <div className={cn(
            "flex items-center gap-1",
            agentStatus === "BLOCKED" ? "text-destructive" : "text-primary"
          )}>
            <Activity className="h-3 w-3" />
            Agent: {agentStatus}
          </div>
        )}
        {typeof riskScore === "number" && riskScore > 0 && (
          <span className={cn(
            riskScore >= 81 ? "text-destructive" :
            riskScore >= 31 ? "text-yellow-400" : "text-primary"
          )}>
            Risk: {riskScore}
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        {activeLanguage && <span>{activeLanguage}</span>}
        {activeFileName && <span>{activeFileName}</span>}
        <span>UTF-8</span>
      </div>
    </footer>
  );
}
