import { useState, useEffect, useCallback } from "react";
import { ShieldAlert, ShieldCheck, AlertTriangle, Scan, X, ChevronRight, Zap, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export interface PhishShieldAlert {
    id: string;
    type: "exposed_secret" | "injection" | "xss" | "phishing" | "data_leak";
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    title: string;
    description: string;
    line?: number;
    fileName?: string;
    codeSnippet?: string;
    fix?: string;
    timestamp: Date;
    dismissed: boolean;
}

interface PhishShieldPanelProps {
    isActive: boolean;
    alerts: PhishShieldAlert[];
    onDismissAlert: (id: string) => void;
    onFixAlert: (id: string) => void;
    isMonitoring: boolean;
    onToggleMonitoring: () => void;
}

const typeIcons: Record<string, typeof ShieldAlert> = {
    exposed_secret: Eye,
    injection: Zap,
    xss: AlertTriangle,
    phishing: ShieldAlert,
    data_leak: Eye,
};

const typeLabels: Record<string, string> = {
    exposed_secret: "Exposed Secret",
    injection: "Injection Risk",
    xss: "XSS Vulnerability",
    phishing: "Phishing Pattern",
    data_leak: "Data Leak",
};

const severityColors: Record<string, { bg: string; text: string; border: string; glow: string }> = {
    LOW: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/30", glow: "" },
    MEDIUM: { bg: "bg-yellow-500/10", text: "text-yellow-400", border: "border-yellow-500/30", glow: "" },
    HIGH: { bg: "bg-orange-500/10", text: "text-orange-400", border: "border-orange-500/30", glow: "shadow-orange-500/10" },
    CRITICAL: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/30", glow: "shadow-red-500/20 shadow-lg" },
};

export function PhishShieldPanel({
    isActive,
    alerts,
    onDismissAlert,
    onFixAlert,
    isMonitoring,
    onToggleMonitoring,
}: PhishShieldPanelProps) {
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const activeAlerts = alerts.filter((a) => !a.dismissed);
    const criticalCount = activeAlerts.filter((a) => a.severity === "CRITICAL").length;
    const highCount = activeAlerts.filter((a) => a.severity === "HIGH").length;

    if (!isActive) {
        return (
            <div className="h-full flex items-center justify-center bg-card/30">
                <div className="text-center space-y-2">
                    <div className="h-10 w-10 rounded-xl bg-secondary/50 flex items-center justify-center mx-auto">
                        <ShieldCheck className="h-5 w-5 text-muted-foreground/40" />
                    </div>
                    <p className="text-[10px] text-muted-foreground/50">PhishShield AI is not active</p>
                    <p className="text-[9px] text-muted-foreground/30">Install from Extensions to enable</p>
                </div>
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col bg-card/30">
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/50">
                <div className="flex items-center gap-2">
                    <div className="h-4 w-4 rounded overflow-hidden">
                        <img src="/Untitled-2.jpg" alt="PhishShield" className="h-4 w-4 object-cover" />
                    </div>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        PhishShield AI
                    </span>
                    {isMonitoring && (
                        <div className="flex items-center gap-1">
                            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                            <span className="text-[9px] text-primary">Live</span>
                        </div>
                    )}
                </div>
                <div className="flex items-center gap-1">
                    {activeAlerts.length > 0 && (
                        <Badge
                            variant="outline"
                            className={cn(
                                "text-[8px] h-4 px-1.5 gap-1",
                                criticalCount > 0
                                    ? "border-red-500/40 text-red-400"
                                    : highCount > 0
                                        ? "border-orange-500/40 text-orange-400"
                                        : "border-yellow-500/40 text-yellow-400"
                            )}
                        >
                            <AlertTriangle className="h-2.5 w-2.5" />
                            {activeAlerts.length} threat{activeAlerts.length !== 1 ? "s" : ""}
                        </Badge>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        className={cn(
                            "h-5 px-2 text-[9px] gap-1",
                            isMonitoring ? "text-primary" : "text-muted-foreground"
                        )}
                        onClick={onToggleMonitoring}
                    >
                        <Scan className="h-3 w-3" />
                        {isMonitoring ? "Monitoring" : "Start Scan"}
                    </Button>
                </div>
            </div>

            {/* Critical alert banner */}
            <AnimatePresence>
                {criticalCount > 0 && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="mx-2 mt-1.5 flex items-center gap-2 rounded-lg bg-red-500/10 border border-red-500/30 px-3 py-2 shadow-lg shadow-red-500/10">
                            <motion.div
                                animate={{ scale: [1, 1.2, 1] }}
                                transition={{ repeat: Infinity, duration: 2 }}
                            >
                                <ShieldAlert className="h-4 w-4 text-red-400 shrink-0" />
                            </motion.div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-semibold text-red-400">
                                    ⚠️ Critical Vulnerability Detected!
                                </p>
                                <p className="text-[9px] text-red-400/70">
                                    {criticalCount} critical threat{criticalCount > 1 ? "s" : ""} found — immediate action required
                                </p>
                            </div>
                            <motion.div
                                animate={{ opacity: [0.5, 1, 0.5] }}
                                transition={{ repeat: Infinity, duration: 1.5 }}
                                className="h-2 w-2 rounded-full bg-red-500 shrink-0"
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Alerts list */}
            <ScrollArea className="flex-1 scrollbar-thin">
                <div className="p-2 space-y-1">
                    <AnimatePresence>
                        {activeAlerts.map((alert, index) => {
                            const colors = severityColors[alert.severity];
                            const Icon = typeIcons[alert.type] || ShieldAlert;
                            const isExpanded = expandedId === alert.id;

                            return (
                                <motion.div
                                    key={alert.id}
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: 20, height: 0 }}
                                    transition={{ delay: index * 0.05 }}
                                    className={cn(
                                        "rounded-lg border text-xs transition-all",
                                        colors.border,
                                        colors.glow,
                                        isExpanded ? colors.bg : "hover:bg-accent/20"
                                    )}
                                >
                                    <button
                                        onClick={() => setExpandedId(isExpanded ? null : alert.id)}
                                        className="flex items-center gap-2 w-full px-2.5 py-2 text-left"
                                    >
                                        <Icon className={cn("h-3.5 w-3.5 shrink-0", colors.text)} />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <span className="text-foreground/90 font-medium truncate">{alert.title}</span>
                                                <Badge className={cn("text-[7px] h-3 px-1", colors.bg, colors.text, "border-0")}>
                                                    {alert.severity}
                                                </Badge>
                                            </div>
                                            {alert.fileName && (
                                                <span className="text-[9px] text-muted-foreground/50">
                                                    {alert.fileName}{alert.line ? `:${alert.line}` : ""}
                                                </span>
                                            )}
                                        </div>
                                        <ChevronRight className={cn(
                                            "h-3 w-3 text-muted-foreground/50 transition-transform",
                                            isExpanded && "rotate-90"
                                        )} />
                                    </button>

                                    <AnimatePresence>
                                        {isExpanded && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: "auto", opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="overflow-hidden"
                                            >
                                                <div className="px-2.5 pb-2.5 space-y-2 border-t border-border/20 pt-2">
                                                    <p className="text-muted-foreground/80 leading-relaxed">{alert.description}</p>

                                                    {alert.codeSnippet && (
                                                        <div className="bg-background/80 border border-border/20 rounded-md px-2.5 py-1.5 font-mono text-[10px] text-red-400/90 overflow-x-auto">
                                                            {alert.codeSnippet}
                                                        </div>
                                                    )}

                                                    {alert.fix && (
                                                        <div className="bg-primary/5 border border-primary/15 rounded-md px-2.5 py-1.5">
                                                            <span className="text-primary text-[9px] font-semibold">Suggested Fix: </span>
                                                            <span className="text-foreground/70 text-[9px]">{alert.fix}</span>
                                                        </div>
                                                    )}

                                                    <div className="flex items-center gap-2 pt-1">
                                                        <Button
                                                            size="sm"
                                                            className="h-5 px-2.5 text-[9px] gap-1 bg-primary/20 text-primary hover:bg-primary/30 border-0"
                                                            onClick={() => onFixAlert(alert.id)}
                                                        >
                                                            <Zap className="h-3 w-3" />
                                                            Auto-Fix
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-5 px-2 text-[9px] text-muted-foreground/60"
                                                            onClick={() => onDismissAlert(alert.id)}
                                                        >
                                                            <X className="h-3 w-3 mr-1" />
                                                            Dismiss
                                                        </Button>
                                                    </div>
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </motion.div>
                            );
                        })}
                    </AnimatePresence>

                    {activeAlerts.length === 0 && (
                        <div className="text-center py-6 space-y-2">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ type: "spring", stiffness: 260, damping: 20 }}
                            >
                                <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center mx-auto">
                                    <ShieldCheck className="h-5 w-5 text-primary" />
                                </div>
                            </motion.div>
                            <p className="text-[11px] text-primary font-medium">All Clear</p>
                            <p className="text-[9px] text-muted-foreground/50">No threats detected. PhishShield AI is monitoring.</p>
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
