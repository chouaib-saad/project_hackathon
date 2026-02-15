import { Settings, LogOut, ChevronDown, ChevronLeft, AlertTriangle, BarChart3 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { AgentStatus } from "@/hooks/useAgentSession";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";
import { useSettings } from "@/lib/settings";
import { SettingsDialog } from "@/components/settings/SettingsDialog";

interface TopBarProps {
  projectName: string;
  agentStatus: AgentStatus;
  riskScore: number;
  onBackToProjects: () => void;
}

export function TopBar({ projectName, agentStatus, riskScore, onBackToProjects }: TopBarProps) {
  const { user, signOut } = useAuth();
  const { t, dir } = useI18n();
  const { setIsOpen } = useSettings();

  const statusConfig: Record<AgentStatus, { labelKey: string; color: string; pulse: boolean }> = {
    IDLE: { labelKey: "topbar.idle", color: "bg-muted-foreground", pulse: false },
    RUNNING: { labelKey: "topbar.running", color: "bg-primary", pulse: true },
    PAUSED: { labelKey: "topbar.paused", color: "bg-yellow-400", pulse: false },
    BLOCKED: { labelKey: "topbar.blocked", color: "bg-destructive", pulse: true },
    SAFE: { labelKey: "topbar.safe", color: "bg-primary", pulse: false },
  };

  const config = statusConfig[agentStatus];
  const isRTL = dir === "rtl";

  return (
    <header className="h-11 flex items-center justify-between px-3 border-b border-border/50 bg-card/50 backdrop-blur-xl z-50">
      <div className="flex items-center gap-2.5">
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onBackToProjects}>
          <ChevronLeft className={cn("h-3.5 w-3.5", isRTL && "rotate-180")} />
        </Button>
        <div className="flex items-center gap-2">
          <img src="/Google_Antigravity_icon.png" alt="Antigravity" className="h-6 w-6 object-contain" />
          <span className="font-bold text-sm text-gradient">Antigravity</span>
        </div>
        <span className="text-border mx-0.5">/</span>
        <span className="text-sm text-foreground/80 font-medium">{projectName}</span>
      </div>

      <div className="flex items-center gap-2">
        {/* Agent status badge */}
        <div className={cn(
          "flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium",
          agentStatus === "BLOCKED" ? "bg-destructive/20 text-destructive" : "bg-primary/10 text-primary"
        )}>
          <div className={cn("h-1.5 w-1.5 rounded-full", config.color, config.pulse && "animate-pulse")} />
          {t(config.labelKey)}
        </div>

        {/* Risk score */}
        {riskScore > 0 && (
          <Badge variant="outline" className={cn(
            "text-[10px] gap-1",
            riskScore >= 81 ? "border-destructive/50 text-destructive" :
              riskScore >= 31 ? "border-yellow-500/50 text-yellow-400" :
                "border-primary/50 text-primary"
          )}>
            <AlertTriangle className="h-2.5 w-2.5" />
            {t("topbar.risk")}: {riskScore}
          </Badge>
        )}

        {/* Language Switcher */}
        <LanguageSwitcher variant="compact" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5 text-xs h-7">
              <div className="h-5 w-5 rounded-full bg-gradient-to-br from-primary/30 to-secondary flex items-center justify-center text-[10px] font-bold text-foreground/80">
                {user?.email?.[0]?.toUpperCase() || "U"}
              </div>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 mt-2 dark border-border/20 bg-black/80 backdrop-blur-xl shadow-2xl rounded-xl">
            <div className="px-2 py-1.5 border-b border-white/10 mb-1">
              <span className="text-xs font-medium text-white/90 block">{user?.email}</span>
              <span className="text-[10px] text-white/50 block">Free Plan</span>
            </div>
            <DropdownMenuItem asChild className="text-white/70 focus:text-white focus:bg-white/10 cursor-pointer">
              <Link to="/dashboard"><BarChart3 className="me-2 h-4 w-4" /> {t("topbar.securityDashboard")}</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setIsOpen(true)} className="text-white/70 focus:text-white focus:bg-white/10 cursor-pointer">
              <Settings className="me-2 h-4 w-4" /> {t("topbar.settings")}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={signOut} className="text-red-400 focus:text-red-300 focus:bg-red-500/10 cursor-pointer mt-1">
              <LogOut className="me-2 h-4 w-4" /> {t("topbar.signOut")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <SettingsDialog />
    </header>
  );
}
