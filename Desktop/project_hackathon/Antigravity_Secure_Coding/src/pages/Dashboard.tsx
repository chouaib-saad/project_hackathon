import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { streamChat } from "@/lib/streamChat";
import { useI18n, LanguageSwitcher } from "@/lib/i18n";
import {
    ChevronLeft, Download, Activity, AlertTriangle, ShieldCheck, ShieldAlert,
    Clock, Filter, Loader2, BarChart3, FileText, X, Send, ChevronDown, Check,
    Info, Zap, TrendingUp, Eye, Shield, Bug, History, Lock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, BarChart, Bar, Legend, ReferenceLine, ReferenceArea
} from "recharts";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

/* ─── Types ─── */
type Project = { id: string; name: string };
type AuditEntry = { id: string; action: string; risk_level: string; created_at: string; metadata: any; project_id: string | null };
type Finding = {
    id: string; issue_type: string; severity: string; description: string;
    recommended_fix: string | null; resolved: boolean; created_at: string;
    file_id?: string; line_number?: number;
};

const SEVERITY_WEIGHT: Record<string, number> = { CRITICAL: 25, HIGH: 10, MEDIUM: 5, LOW: 2 };
const PIE_COLORS = ["#ef4444", "#f97316", "#eab308", "#6366f1"];

/* ═══════════════════════════════════════
   SEED DATA — always-visible chart
   ═══════════════════════════════════════ */
function generateSeedZoneData(): { hour: string; fullTime: string; threat: number }[] {
    const now = new Date();
    const data: { hour: string; fullTime: string; threat: number }[] = [];
    // Generate hourly data from 00:00 today to current hour
    for (let h = 0; h <= now.getHours(); h++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, 0);
        const hourStr = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });
        const fullTime = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
        // Simulate realistic threat pattern: low at night, spikes during work hours
        let base = 15;
        if (h >= 8 && h <= 11) base = 25 + Math.random() * 20;
        else if (h >= 12 && h <= 14) base = 40 + Math.random() * 25;
        else if (h >= 15 && h <= 18) base = 20 + Math.random() * 30;
        else if (h >= 19) base = 10 + Math.random() * 15;
        else base = 5 + Math.random() * 10;
        data.push({ hour: hourStr, fullTime, threat: Math.round(Math.min(base, 100)) });
    }
    return data;
}

/* ═══════════════════════════════════════
   PREMIUM UI COMPONENTS
   ═══════════════════════════════════════ */

const GeneratingLoader = () => {
    const { t } = useI18n();
    return (
        <div className="flex flex-col items-center justify-center py-24">
            <div className="loader-wrapper" style={{ scale: "1.5" }}>
                <span className="loader-letter">G</span><span className="loader-letter">e</span>
                <span className="loader-letter">n</span><span className="loader-letter">e</span>
                <span className="loader-letter">r</span><span className="loader-letter">a</span>
                <span className="loader-letter">t</span><span className="loader-letter">i</span>
                <span className="loader-letter">n</span><span className="loader-letter">g</span>
                <div className="loader"></div>
            </div>
            <p className="text-[10px] text-muted-foreground mt-6 animate-pulse tracking-widest uppercase">{t("dashboard.analyzing")}</p>
        </div>
    );
};

const AskAIButton = ({ onClick }: { onClick: () => void }) => (
    <div className="btn-wrapper" onClick={(e) => { e.stopPropagation(); onClick(); }}>
        <button className="btn h-7 text-[10px] px-2 py-0.5">
            <svg className="btn-svg h-3 w-3 mr-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round"
                    d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z" />
            </svg>
            <div className="txt-wrapper">
                <div className="txt-1">
                    <span className="btn-letter">A</span><span className="btn-letter">s</span>
                    <span className="btn-letter">k</span><span className="btn-letter"> </span>
                    <span className="btn-letter">A</span><span className="btn-letter">I</span>
                </div>
                <div className="txt-2">
                    <span className="btn-letter">A</span><span className="btn-letter">n</span>
                    <span className="btn-letter">a</span><span className="btn-letter">l</span>
                    <span className="btn-letter">y</span><span className="btn-letter">z</span>
                    <span className="btn-letter">i</span><span className="btn-letter">n</span>
                    <span className="btn-letter">g</span>
                </div>
            </div>
        </button>
    </div>
);

/* ─── Custom Zone Tooltip ─── */
const ZoneTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    const score = payload[0]?.value ?? 0;
    const point = payload[0]?.payload;
    const zone = score >= 66 ? "Dangerous" : score >= 31 ? "Medium" : "Safe";
    const zoneColor = score >= 66 ? "#ef4444" : score >= 31 ? "#f97316" : "#22c55e";
    return (
        <div className="bg-[hsl(225,20%,7%)] border border-border/40 rounded-xl px-4 py-2.5 shadow-2xl backdrop-blur-xl">
            <p className="text-[10px] text-muted-foreground mb-0.5">{point?.fullTime || label}</p>
            <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full" style={{ backgroundColor: zoneColor }} />
                <p className="text-sm font-bold" style={{ color: zoneColor }}>{score.toFixed(0)}% — {zone}</p>
            </div>
        </div>
    );
};

/* ─── Severity Badge ─── */
const SevBadge = ({ s }: { s: string }) => (
    <Badge className={cn("text-[8px] h-4 px-1.5 font-bold shrink-0 border", {
        "bg-red-500/20 text-red-400 border-red-500/30": s === "CRITICAL",
        "bg-orange-500/20 text-orange-400 border-orange-500/30": s === "HIGH",
        "bg-yellow-500/20 text-yellow-400 border-yellow-500/30": s === "MEDIUM",
        "bg-indigo-500/20 text-indigo-400 border-indigo-500/30": s === "LOW",
    })}>{s}</Badge>
);

/* ═══════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════ */

function buildZoneChartFromFindings(findings: Finding[]): { hour: string; fullTime: string; threat: number }[] {
    if (findings.length === 0) return [];

    const buckets: Record<string, { findings: Finding[]; ts: number }> = {};
    findings.forEach(f => {
        const d = new Date(f.created_at);
        const hourStr = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", hour12: false });
        if (!buckets[hourStr]) buckets[hourStr] = { findings: [], ts: d.getTime() };
        buckets[hourStr].findings.push(f);
    });

    return Object.entries(buckets)
        .sort((a, b) => a[1].ts - b[1].ts)
        .map(([hour, { findings: fs, ts }]) => {
            const rawScore = fs.reduce((acc, f) => acc + (SEVERITY_WEIGHT[f.severity] ?? 2), 0);
            return {
                hour,
                fullTime: new Date(ts).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }),
                threat: Math.min(rawScore, 100),
            };
        });
}

/* ═══════════════════════════════════════
   MAIN DASHBOARD
   ═══════════════════════════════════════ */
export default function Dashboard() {
    const { user, loading: authLoading } = useAuth();
    const { t, dir } = useI18n();
    const [projects, setProjects] = useState<Project[]>([]);
    const [selectedProject, setSelectedProject] = useState<string>("all");
    const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
    const [findings, setFindings] = useState<Finding[]>([]);
    const [loading, setLoading] = useState(true);
    const [expandedFinding, setExpandedFinding] = useState<string | null>(null);

    // AI Chat
    const [chatOpen, setChatOpen] = useState(false);
    const [chatFinding, setChatFinding] = useState<Finding | null>(null);
    const [chatMessages, setChatMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
    const [chatInput, setChatInput] = useState("");
    const [chatLoading, setChatLoading] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    // Policies (translated dynamically)
    const policiesConfig = [
        { id: "p1", nameKey: "policy.blockCritical", descKey: "policy.blockCriticalDesc", icon: ShieldAlert, defaultEnabled: true },
        { id: "p2", nameKey: "policy.noEval", descKey: "policy.noEvalDesc", icon: Bug, defaultEnabled: true },
        { id: "p3", nameKey: "policy.secretScan", descKey: "policy.secretScanDesc", icon: Lock, defaultEnabled: true },
        { id: "p4", nameKey: "policy.depAudit", descKey: "policy.depAuditDesc", icon: Activity, defaultEnabled: false },
        { id: "p5", nameKey: "policy.xssPrev", descKey: "policy.xssPrevDesc", icon: Zap, defaultEnabled: true },
        { id: "p6", nameKey: "policy.sqlGuard", descKey: "policy.sqlGuardDesc", icon: Shield, defaultEnabled: true },
    ];
    const [policyStates, setPolicyStates] = useState<Record<string, boolean>>(() =>
        Object.fromEntries(policiesConfig.map(p => [p.id, p.defaultEnabled]))
    );
    const togglePolicy = (id: string) => setPolicyStates(prev => ({ ...prev, [id]: !prev[id] }));

    // ─── Load Projects ───
    useEffect(() => {
        if (!user) return;
        supabase.from("projects").select("id, name").eq("user_id", user.id).then(({ data }) => setProjects(data ?? []));
    }, [user]);

    // ─── Load All Data ───
    useEffect(() => {
        if (!user) return;
        setLoading(true);
        const load = async () => {
            let auditQ = supabase.from("audit_logs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200);
            if (selectedProject !== "all") auditQ = auditQ.eq("project_id", selectedProject);
            const { data: logs } = await auditQ;
            setAuditLogs((logs ?? []) as AuditEntry[]);

            if (selectedProject !== "all") {
                const { data: f } = await supabase.from("security_findings").select("*").eq("project_id", selectedProject).order("created_at", { ascending: false }).limit(500);
                setFindings((f ?? []) as Finding[]);
            } else {
                const pids = projects.map(p => p.id);
                if (pids.length > 0) {
                    const { data: f } = await supabase.from("security_findings").select("*").in("project_id", pids).order("created_at", { ascending: false }).limit(500);
                    setFindings((f ?? []) as Finding[]);
                } else {
                    setFindings([]);
                }
            }
            setLoading(false);
        };
        load();
    }, [user, selectedProject, projects]);

    useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chatMessages]);

    // ─── AI ───
    const handleAskAI = useCallback((finding: Finding) => {
        setChatFinding(finding);
        setChatOpen(true);
        const prompt = `I found a ${finding.severity} severity "${finding.issue_type}" vulnerability.\n\nDescription: ${finding.description}\n${finding.recommended_fix ? `Recommended Fix: ${finding.recommended_fix}` : ""}\n${finding.line_number ? `Line: ${finding.line_number}` : ""}\n\nHow should I fix this? Provide a step-by-step remediation plan with code examples.`;
        setChatMessages([{ role: "user", content: prompt }]);
        setChatLoading(true);
        let result = "";
        const upsert = (c: string) => {
            result += c;
            setChatMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: result } : m);
                return [...prev, { role: "assistant", content: result }];
            });
        };
        streamChat({
            messages: [{ role: "user", content: `You are a senior cybersecurity expert working on the Antigravity platform. Help fix this vulnerability with clear, actionable steps and code examples.\n\n${prompt}` }],
            onDelta: upsert, onDone: () => setChatLoading(false), onError: () => setChatLoading(false),
        });
    }, []);

    const handleSendChat = useCallback(async () => {
        if (!chatInput.trim() || chatLoading) return;
        const msg = { role: "user" as const, content: chatInput };
        setChatMessages(prev => [...prev, msg]);
        setChatInput("");
        setChatLoading(true);
        let result = "";
        const upsert = (c: string) => {
            result += c;
            setChatMessages(prev => {
                const last = prev[prev.length - 1];
                if (last?.role === "assistant") return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: result } : m);
                return [...prev, { role: "assistant", content: result }];
            });
        };
        const ctx = chatFinding ? `Context: ${chatFinding.severity} "${chatFinding.issue_type}" — ${chatFinding.description}\n\n` : "";
        await streamChat({
            messages: [...chatMessages.map(m => ({ role: m.role, content: m.content })), { role: "user", content: `You are a senior cybersecurity expert. ${ctx}${chatInput}` }],
            onDelta: upsert, onDone: () => setChatLoading(false), onError: () => setChatLoading(false),
        });
    }, [chatInput, chatLoading, chatMessages, chatFinding]);

    // ─── Auth Guard ───
    if (authLoading) return <div className="dark flex h-screen items-center justify-center bg-background"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;
    if (!user) return <Navigate to="/auth" replace />;

    // ═══ COMPUTED ═══
    const activeFindings = findings.filter(f => !f.resolved);
    const resolvedFindings = findings.filter(f => f.resolved);
    const criticalCount = activeFindings.filter(f => f.severity === "CRITICAL").length;
    const highCount = activeFindings.filter(f => f.severity === "HIGH").length;
    const mediumCount = activeFindings.filter(f => f.severity === "MEDIUM").length;
    const lowCount = activeFindings.filter(f => f.severity === "LOW").length;
    const totalActive = activeFindings.length;
    const totalResolved = resolvedFindings.length;

    const riskScore = Math.max(0, Math.min(100, 100 - (criticalCount * 25 + highCount * 10 + mediumCount * 5 + lowCount * 2)));
    const riskZone = riskScore >= 70 ? t("dashboard.safe") : riskScore >= 40 ? t("dashboard.medium") : t("dashboard.dangerous");
    const riskColor = riskScore >= 70 ? "text-emerald-400" : riskScore >= 40 ? "text-orange-400" : "text-red-400";
    const riskBg = riskScore >= 70 ? "border-emerald-500/20 shadow-emerald-500/10" : riskScore >= 40 ? "border-orange-500/20 shadow-orange-500/10" : "border-red-500/20 shadow-red-500/10";
    const riskBadgeCls = riskScore >= 70 ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30" : riskScore >= 40 ? "bg-orange-500/20 text-orange-400 border-orange-500/30" : "bg-red-500/20 text-red-400 border-red-500/30";

    const pieData = [
        { name: t("dashboard.critical"), value: criticalCount },
        { name: t("dashboard.high"), value: highCount },
        { name: t("dashboard.medium"), value: mediumCount },
        { name: t("dashboard.low"), value: lowCount },
    ].filter(d => d.value > 0);

    // Zone chart: real data from findings OR seed data
    const realZoneData = buildZoneChartFromFindings(findings);
    const zoneData = realZoneData.length > 0 ? realZoneData : generateSeedZoneData();

    // Threat type breakdown
    const typeCounts: Record<string, number> = {};
    activeFindings.forEach(f => { typeCounts[f.issue_type] = (typeCounts[f.issue_type] ?? 0) + 1; });
    const typeData = Object.entries(typeCounts).map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count);

    // Audit bar
    const actionCounts: Record<string, number> = {};
    auditLogs.forEach(l => { actionCounts[l.action] = (actionCounts[l.action] ?? 0) + 1; });
    const barData = Object.entries(actionCounts).map(([action, count]) => ({ action: action.replace(/_/g, " "), count }));

    // CSV Export
    const handleExportCSV = () => {
        const rows = [
            ["ID", "Type", "Severity", "Status", "Description", "Recommended Fix", "Line", "Created At"],
            ...findings.map(f => [
                f.id, f.issue_type, f.severity, f.resolved ? "RESOLVED" : "ACTIVE",
                `"${f.description.replace(/"/g, '""')}"`,
                `"${(f.recommended_fix || "").replace(/"/g, '""')}"`,
                String(f.line_number ?? ""),
                new Date(f.created_at).toISOString(),
            ]),
        ];
        const csv = rows.map(r => r.join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url; a.download = `security_report_${selectedProject === "all" ? "all_projects" : selectedProject}_${new Date().toISOString().split("T")[0]}.csv`;
        a.click(); URL.revokeObjectURL(url);
    };

    const isRTL = dir === "rtl";
    const chatSideClass = isRTL ? "left-0 border-r" : "right-0 border-l";
    const chatSlideFrom = isRTL ? -420 : 420;
    const mainMarginClass = chatOpen ? (isRTL ? "ml-[420px]" : "mr-[420px]") : "";

    return (
        <div className="dark min-h-screen bg-background flex" dir={dir}>
            <div className={cn("flex-1 flex flex-col transition-all duration-300", mainMarginClass)}>

                {/* ═══════ HEADER ═══════ */}
                <header className="h-14 flex items-center justify-between px-6 border-b border-border/40 glass-strong sticky top-0 z-40">
                    <div className="flex items-center gap-3">
                        <Link to="/">
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-white hover:text-white">
                                <ChevronLeft className={cn("h-4 w-4", isRTL && "rotate-180")} />
                            </Button>
                        </Link>
                        <img src="/Google_Antigravity_icon.png" alt="Antigravity" className="h-8 w-8 object-contain" />
                        <div>
                            <span className="font-bold text-sm text-gradient">{t("dashboard.title")}</span>
                            <p className="text-[10px] text-muted-foreground -mt-0.5">{t("dashboard.subtitle")}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <LanguageSwitcher />
                        <Select value={selectedProject} onValueChange={setSelectedProject}>
                            <SelectTrigger className="w-[180px] h-8 text-xs bg-secondary/50 text-white border-border/40">
                                <Filter className="h-3 w-3 me-1.5" />
                                <SelectValue placeholder={t("dashboard.allProjects")} />
                            </SelectTrigger>
                            <SelectContent className="glass-strong">
                                <SelectItem value="all" className="text-xs">{t("dashboard.allProjects")}</SelectItem>
                                {projects.map(p => <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>)}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5 text-xs h-8 text-white hover:text-white border-border/40 hover:bg-white/10">
                            <Download className="h-3 w-3" /> {t("dashboard.exportCsv")}
                        </Button>
                    </div>
                </header>

                {/* ═══════ MAIN ═══════ */}
                <main className="p-6 space-y-6 max-w-[1440px] mx-auto w-full">
                    {loading ? <GeneratingLoader /> : (
                        <>
                            {/* ── Hero Stats Row ── */}
                            <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                                    <Card className={cn("glass-strong border h-full shadow-lg", riskBg)}>
                                        <CardContent className="py-4 px-4 flex flex-col items-center justify-center h-full">
                                            <p className="text-[9px] text-muted-foreground uppercase tracking-widest mb-1">{t("dashboard.riskScore")}</p>
                                            <p className={cn("text-4xl font-black tabular-nums", riskColor)}>{riskScore}</p>
                                            <Badge className={cn("mt-1.5 text-[9px]", riskBadgeCls)}>{riskZone}</Badge>
                                        </CardContent>
                                    </Card>
                                </motion.div>
                                {[
                                    { label: t("dashboard.critical"), value: criticalCount, icon: ShieldAlert, color: "text-red-400", bg: "bg-red-500/10 border-red-500/15" },
                                    { label: t("dashboard.high"), value: highCount, icon: AlertTriangle, color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/15" },
                                    { label: t("dashboard.medium"), value: mediumCount, icon: Zap, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/15" },
                                    { label: t("dashboard.low"), value: lowCount, icon: Activity, color: "text-indigo-400", bg: "bg-indigo-500/10 border-indigo-500/15" },
                                    { label: t("dashboard.resolved"), value: totalResolved, icon: ShieldCheck, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/15" },
                                ].map((s, i) => (
                                    <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.04 * (i + 1) }}>
                                        <Card className={cn("glass-strong border", s.bg)}>
                                            <CardContent className="py-3.5 px-4">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="text-[9px] text-muted-foreground uppercase tracking-widest">{s.label}</p>
                                                        <p className={cn("text-2xl font-bold mt-0.5 tabular-nums", s.color)}>{s.value}</p>
                                                    </div>
                                                    <s.icon className={cn("h-5 w-5 opacity-30", s.color)} />
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </motion.div>
                                ))}
                            </div>

                            {/* ══════ THREAT PROBABILITY ZONE CHART ══════ */}
                            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                                <Card className="glass-strong border-border/30 overflow-hidden">
                                    <CardHeader className="py-3 px-5 flex-row items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <TrendingUp className="h-4 w-4 text-primary" />
                                            <CardTitle className="text-xs text-foreground">{t("dashboard.threatMonitor")}</CardTitle>
                                        </div>
                                        <div className="flex items-center gap-5 text-[9px]">
                                            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-red-500" /> {t("dashboard.dangerous")} (66–100%)</span>
                                            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-orange-500" /> {t("dashboard.medium")} (31–65%)</span>
                                            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> {t("dashboard.safe")} (0–30%)</span>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="pb-4 px-3">
                                        <ResponsiveContainer width="100%" height={260}>
                                            <AreaChart data={zoneData} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                                                <defs>
                                                    <linearGradient id="threatGradient" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#ef4444" stopOpacity={0.25} />
                                                        <stop offset="35%" stopColor="#f97316" stopOpacity={0.15} />
                                                        <stop offset="70%" stopColor="#22c55e" stopOpacity={0.08} />
                                                        <stop offset="100%" stopColor="#22c55e" stopOpacity={0.02} />
                                                    </linearGradient>
                                                </defs>
                                                {/* Zone backgrounds */}
                                                <ReferenceArea y1={66} y2={100} fill="#ef4444" fillOpacity={0.06} />
                                                <ReferenceArea y1={31} y2={66} fill="#f97316" fillOpacity={0.05} />
                                                <ReferenceArea y1={0} y2={31} fill="#22c55e" fillOpacity={0.04} />
                                                {/* Zone lines */}
                                                <ReferenceLine y={66} stroke="#ef4444" strokeDasharray="6 4" strokeOpacity={0.5} />
                                                <ReferenceLine y={31} stroke="#f97316" strokeDasharray="6 4" strokeOpacity={0.5} />
                                                <CartesianGrid strokeDasharray="3 3" stroke="hsl(225,15%,14%)" vertical={false} />
                                                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: "hsl(215,15%,50%)" }} axisLine={false} tickLine={false} />
                                                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "hsl(215,15%,50%)" }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
                                                <Tooltip content={<ZoneTooltip />} />
                                                <Area type="monotone" dataKey="threat" stroke="#a78bfa" strokeWidth={2.5}
                                                    fill="url(#threatGradient)"
                                                    dot={{ r: 4, fill: "#a78bfa", strokeWidth: 0 }}
                                                    activeDot={{ r: 6, fill: "#c4b5fd", stroke: "#a78bfa", strokeWidth: 2.5 }} />
                                            </AreaChart>
                                        </ResponsiveContainer>
                                    </CardContent>
                                </Card>
                            </motion.div>

                            {/* ═══════ TABS ═══════ */}
                            <Tabs defaultValue="findings" className="space-y-4">
                                <TabsList className="glass-strong gap-1">
                                    <TabsTrigger value="findings" className="text-xs gap-1.5"><ShieldAlert className="h-3 w-3" /> {t("dashboard.threats")} ({totalActive})</TabsTrigger>
                                    <TabsTrigger value="history" className="text-xs gap-1.5"><History className="h-3 w-3" /> {t("dashboard.history")} ({totalResolved})</TabsTrigger>
                                    <TabsTrigger value="analytics" className="text-xs gap-1.5"><BarChart3 className="h-3 w-3" /> {t("dashboard.analytics")}</TabsTrigger>
                                    <TabsTrigger value="policies" className="text-xs gap-1.5"><Shield className="h-3 w-3" /> {t("dashboard.policies")}</TabsTrigger>
                                    <TabsTrigger value="audit" className="text-xs gap-1.5"><FileText className="h-3 w-3" /> {t("dashboard.audit")}</TabsTrigger>
                                </TabsList>

                                {/* ── FINDINGS TAB ── */}
                                <TabsContent value="findings">
                                    <Card className="glass-strong border-border/30">
                                        <CardHeader className="py-3 px-4 flex-row items-center justify-between">
                                            <CardTitle className="text-xs text-muted-foreground flex items-center gap-2"><Eye className="h-3.5 w-3.5" /> {t("dashboard.activeThreats")}</CardTitle>
                                            <div className="flex items-center gap-2">
                                                <Badge variant="outline" className="text-[9px] h-4 border-red-500/30 text-red-400">{criticalCount} {t("dashboard.critical").toLowerCase()}</Badge>
                                                <Badge variant="outline" className="text-[9px] h-4">{totalActive} {t("dashboard.total")}</Badge>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-0">
                                            <ScrollArea className="h-[500px]">
                                                <div className="space-y-1.5 p-3">
                                                    <AnimatePresence>
                                                        {activeFindings.map(f => {
                                                            const isExp = expandedFinding === f.id;
                                                            return (
                                                                <motion.div key={f.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
                                                                    className={cn("rounded-lg border overflow-hidden transition-all", isExp ? "border-primary/30 ring-1 ring-primary/20 bg-card/60" : "border-border/20 bg-card/10 hover:border-border/40")}>
                                                                    <div onClick={() => setExpandedFinding(isExp ? null : f.id)} className="flex items-center gap-3 p-3 cursor-pointer hover:bg-white/[0.02] transition-colors">
                                                                        <SevBadge s={f.severity} />
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="text-[11px] font-semibold text-foreground/85 truncate">{f.issue_type}</p>
                                                                            <p className="text-[9px] text-muted-foreground/50 truncate mt-0.5">{f.description}</p>
                                                                        </div>
                                                                        {f.line_number && <Badge variant="outline" className="text-[8px] h-4 px-1 shrink-0 text-muted-foreground/50">L{f.line_number}</Badge>}
                                                                        <span className="text-[8px] text-muted-foreground/40 shrink-0">{new Date(f.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                                                                        <ChevronDown className={cn("h-3 w-3 text-muted-foreground/40 transition-transform duration-200", isExp && "rotate-180")} />
                                                                    </div>
                                                                    <AnimatePresence>
                                                                        {isExp && (
                                                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                                                                                <div className="px-3 pb-3 text-[10px] space-y-3 bg-black/20">
                                                                                    <div className="p-3 rounded-lg bg-secondary/30 border border-white/5">
                                                                                        <p className="text-foreground/80 leading-relaxed">{f.description}</p>
                                                                                    </div>
                                                                                    {f.recommended_fix && (
                                                                                        <div className="space-y-1.5">
                                                                                            <span className="text-primary/70 font-bold uppercase tracking-widest text-[9px]">{t("dashboard.recommendedFix")}</span>
                                                                                            <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 font-mono text-primary/80 leading-relaxed whitespace-pre-wrap">{f.recommended_fix}</div>
                                                                                        </div>
                                                                                    )}
                                                                                    <div className="flex items-center gap-3 pt-1">
                                                                                        <AskAIButton onClick={() => handleAskAI(f)} />
                                                                                        <div className="ms-auto flex items-center gap-2 text-[9px] text-muted-foreground/40">
                                                                                            {f.line_number && <span>{t("dashboard.line")} {f.line_number}</span>}
                                                                                            <span>{new Date(f.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            </motion.div>
                                                                        )}
                                                                    </AnimatePresence>
                                                                </motion.div>
                                                            );
                                                        })}
                                                    </AnimatePresence>
                                                    {totalActive === 0 && (
                                                        <div className="text-center py-20 text-muted-foreground/30">
                                                            <ShieldCheck className="h-12 w-12 mx-auto mb-3 text-emerald-400/20" />
                                                            <p className="text-sm font-medium text-emerald-400/60">{t("dashboard.allClear")}</p>
                                                            <p className="text-[10px] mt-1">{t("dashboard.noActiveThreats")}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </ScrollArea>
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                {/* ── HISTORY TAB ── */}
                                <TabsContent value="history">
                                    <Card className="glass-strong border-border/30">
                                        <CardHeader className="py-3 px-4 flex-row items-center justify-between">
                                            <CardTitle className="text-xs text-muted-foreground flex items-center gap-2"><History className="h-3.5 w-3.5" /> {t("dashboard.resolvedThreats")}</CardTitle>
                                            <Badge variant="outline" className="text-[9px] h-4 text-emerald-400 border-emerald-500/30">{totalResolved} {t("dashboard.resolved").toLowerCase()}</Badge>
                                        </CardHeader>
                                        <CardContent className="p-0">
                                            <ScrollArea className="h-[500px]">
                                                <div className="space-y-1 p-3">
                                                    {resolvedFindings.map(f => (
                                                        <motion.div key={f.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                                            className="flex items-center gap-3 p-3 rounded-lg border border-border/15 bg-card/5 hover:bg-card/15 transition-all group">
                                                            <div className="h-6 w-6 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
                                                                <Check className="h-3 w-3 text-emerald-500" />
                                                            </div>
                                                            <SevBadge s={f.severity} />
                                                            <div className="flex-1 min-w-0">
                                                                <p className="text-[11px] font-medium text-foreground/50 line-through decoration-muted-foreground/30">{f.issue_type}</p>
                                                                <p className="text-[9px] text-muted-foreground/30 truncate mt-0.5">{f.description}</p>
                                                            </div>
                                                            <div className="flex flex-col items-end gap-0.5">
                                                                <Badge variant="outline" className="text-[8px] h-3.5 px-1 text-emerald-400 border-emerald-500/20">{t("dashboard.resolved").toUpperCase()}</Badge>
                                                                <span className="text-[8px] text-muted-foreground/30">{new Date(f.created_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</span>
                                                            </div>
                                                        </motion.div>
                                                    ))}
                                                    {totalResolved === 0 && (
                                                        <div className="text-center py-20 text-muted-foreground/25">
                                                            <Clock className="h-10 w-10 mx-auto mb-3" />
                                                            <p className="text-xs font-medium">{t("dashboard.noResolvedThreats")}</p>
                                                            <p className="text-[10px] mt-1">{t("dashboard.fixAndResolve")}</p>
                                                        </div>
                                                    )}
                                                </div>
                                            </ScrollArea>
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                {/* ── ANALYTICS TAB ── */}
                                <TabsContent value="analytics">
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <Card className="glass-strong border-border/30">
                                            <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground">{t("dashboard.severityDist")}</CardTitle></CardHeader>
                                            <CardContent className="pb-3 flex items-center justify-center">
                                                {pieData.length > 0 ? (
                                                    <ResponsiveContainer width="100%" height={260}>
                                                        <PieChart>
                                                            <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={3}
                                                                label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                                                                {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                                                            </Pie>
                                                            <Tooltip contentStyle={{ background: "hsl(225,20%,7%)", border: "1px solid hsl(225,15%,16%)", borderRadius: 10, fontSize: 11 }} />
                                                            <Legend iconSize={8} wrapperStyle={{ fontSize: 10 }} />
                                                        </PieChart>
                                                    </ResponsiveContainer>
                                                ) : <div className="flex items-center justify-center h-[260px] text-[10px] text-muted-foreground/30">{t("dashboard.noFindings")}</div>}
                                            </CardContent>
                                        </Card>

                                        <Card className="glass-strong border-border/30">
                                            <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground">{t("dashboard.threatCategory")}</CardTitle></CardHeader>
                                            <CardContent className="pb-3 px-2">
                                                {typeData.length > 0 ? (
                                                    <ResponsiveContainer width="100%" height={260}>
                                                        <BarChart data={typeData} layout="vertical">
                                                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(225,15%,14%)" horizontal={false} />
                                                            <XAxis type="number" tick={{ fontSize: 9, fill: "hsl(215,15%,50%)" }} axisLine={false} tickLine={false} />
                                                            <YAxis dataKey="type" type="category" tick={{ fontSize: 9, fill: "hsl(215,15%,50%)" }} width={130} axisLine={false} tickLine={false} />
                                                            <Tooltip contentStyle={{ background: "hsl(225,20%,7%)", border: "1px solid hsl(225,15%,16%)", borderRadius: 10, fontSize: 11 }} />
                                                            <Bar dataKey="count" fill="#a78bfa" radius={[0, 6, 6, 0]} />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                ) : <div className="flex items-center justify-center h-[260px] text-[10px] text-muted-foreground/30">{t("dashboard.noData")}</div>}
                                            </CardContent>
                                        </Card>

                                        {barData.length > 0 && (
                                            <Card className="glass-strong border-border/30 md:col-span-2">
                                                <CardHeader className="py-3 px-4"><CardTitle className="text-xs text-muted-foreground">{t("dashboard.auditActivity")}</CardTitle></CardHeader>
                                                <CardContent className="pb-3 px-2">
                                                    <ResponsiveContainer width="100%" height={180}>
                                                        <BarChart data={barData}>
                                                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(225,15%,14%)" vertical={false} />
                                                            <XAxis dataKey="action" tick={{ fontSize: 9, fill: "hsl(215,15%,50%)" }} axisLine={false} tickLine={false} />
                                                            <YAxis tick={{ fontSize: 9, fill: "hsl(215,15%,50%)" }} axisLine={false} tickLine={false} />
                                                            <Tooltip contentStyle={{ background: "hsl(225,20%,7%)", border: "1px solid hsl(225,15%,16%)", borderRadius: 10, fontSize: 11 }} />
                                                            <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                                        </BarChart>
                                                    </ResponsiveContainer>
                                                </CardContent>
                                            </Card>
                                        )}
                                    </div>
                                </TabsContent>

                                {/* ── POLICIES TAB ── */}
                                <TabsContent value="policies">
                                    <Card className="glass-strong border-border/30">
                                        <CardHeader className="py-3 px-4 flex-row items-center gap-2">
                                            <ShieldCheck className="h-4 w-4 text-primary" />
                                            <CardTitle className="text-xs text-muted-foreground">{t("dashboard.policyEngine")}</CardTitle>
                                            <Badge variant="outline" className="ms-auto text-[9px] h-4 text-emerald-400 border-emerald-500/30">
                                                {Object.values(policyStates).filter(Boolean).length}/{policiesConfig.length} {t("dashboard.active")}
                                            </Badge>
                                        </CardHeader>
                                        <CardContent className="space-y-2.5 p-4">
                                            {policiesConfig.map(p => {
                                                const enabled = policyStates[p.id];
                                                return (
                                                    <div key={p.id} className={cn("flex items-center justify-between p-4 rounded-xl border transition-all", enabled ? "border-primary/20 bg-primary/[0.03]" : "border-border/15 bg-card/5 opacity-50")}>
                                                        <div className="flex items-start gap-3">
                                                            <div className={cn("h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5", enabled ? "bg-primary/10" : "bg-muted/10")}>
                                                                <p.icon className={cn("h-4 w-4", enabled ? "text-primary" : "text-muted-foreground")} />
                                                            </div>
                                                            <div className="space-y-0.5">
                                                                <label htmlFor={p.id} className="text-sm font-medium cursor-pointer flex items-center gap-2">
                                                                    {enabled && <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                                                                    {t(p.nameKey)}
                                                                </label>
                                                                <p className="text-[10px] text-muted-foreground/60 max-w-md">{t(p.descKey)}</p>
                                                            </div>
                                                        </div>
                                                        <Switch id={p.id} checked={enabled} onCheckedChange={() => togglePolicy(p.id)} />
                                                    </div>
                                                );
                                            })}
                                            <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400 mt-4 flex items-center gap-2">
                                                <Info className="h-3.5 w-3.5 shrink-0" />
                                                {t("dashboard.policyInfo")}
                                            </div>
                                        </CardContent>
                                    </Card>
                                </TabsContent>

                                {/* ── AUDIT TAB ── */}
                                <TabsContent value="audit">
                                    <Card className="glass-strong border-border/30">
                                        <CardHeader className="py-3 px-4 flex-row items-center justify-between">
                                            <CardTitle className="text-xs text-muted-foreground flex items-center gap-2"><FileText className="h-3.5 w-3.5" /> {t("dashboard.auditTrail")}</CardTitle>
                                            <Badge variant="outline" className="text-[9px] h-4">{auditLogs.length} {t("dashboard.entries")}</Badge>
                                        </CardHeader>
                                        <CardContent className="p-0">
                                            <ScrollArea className="h-[500px]">
                                                <div className="space-y-0.5 p-2">
                                                    {auditLogs.map(log => (
                                                        <div key={log.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent/20 transition-colors">
                                                            <div className={cn("h-2 w-2 rounded-full shrink-0", {
                                                                "bg-red-400": log.risk_level === "CRITICAL",
                                                                "bg-orange-400": log.risk_level === "HIGH",
                                                                "bg-yellow-400": log.risk_level === "MEDIUM",
                                                                "bg-indigo-400": log.risk_level === "LOW",
                                                            })} />
                                                            <span className="text-[10px] font-medium text-foreground/75 flex-1">{log.action.replace(/_/g, " ")}</span>
                                                            <Badge variant="outline" className="text-[8px] h-3.5 px-1 shrink-0">{log.risk_level}</Badge>
                                                            <span className="text-[9px] text-muted-foreground/35 shrink-0 tabular-nums">
                                                                {new Date(log.created_at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {auditLogs.length === 0 && <div className="text-center py-16 text-[10px] text-muted-foreground/25">{t("dashboard.noAudit")}</div>}
                                                </div>
                                            </ScrollArea>
                                        </CardContent>
                                    </Card>
                                </TabsContent>
                            </Tabs>
                        </>
                    )}
                </main>
            </div>

            {/* ═══════ AI CHAT SIDEBAR ═══════ */}
            <AnimatePresence>
                {chatOpen && (
                    <motion.div initial={{ x: chatSlideFrom, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: chatSlideFrom, opacity: 0 }}
                        transition={{ type: "spring", damping: 25, stiffness: 300 }}
                        className={cn("fixed top-0 h-screen w-[420px] z-50 bg-background border-border/40 flex flex-col shadow-2xl", chatSideClass)}>
                        <div className="h-14 flex items-center justify-between px-4 border-b border-border/40 glass-strong shrink-0">
                            <div className="flex items-center gap-2.5">
                                <div className="h-7 w-7 rounded-lg overflow-hidden bg-white/5 flex items-center justify-center">
                                    <img src="/Google_Antigravity_icon.png" alt="" className="h-6 w-6 object-contain" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold">{t("ai.advisor")}</p>
                                    <p className="text-[9px] text-muted-foreground">{chatFinding ? `${chatFinding.severity} — ${chatFinding.issue_type}` : t("ai.poweredBy")}</p>
                                </div>
                            </div>
                            <Button variant="ghost" size="icon" className="h-7 w-7 hover:bg-red-500/10 hover:text-red-400" onClick={() => { setChatOpen(false); setChatMessages([]); setChatFinding(null); }}>
                                <X className="h-4 w-4" />
                            </Button>
                        </div>
                        <ScrollArea className="flex-1 p-4">
                            <div className="space-y-3">
                                {chatMessages.map((m, i) => (
                                    <motion.div key={i} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                                        className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                                        <div className={cn("max-w-[85%] rounded-xl px-3.5 py-2.5 text-[11px] leading-relaxed",
                                            m.role === "user" ? "bg-primary/20 text-foreground border border-primary/20" : "bg-secondary/40 text-foreground/90 border border-border/20")}>
                                            <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                                        </div>
                                    </motion.div>
                                ))}
                                {chatLoading && (
                                    <div className="flex justify-start">
                                        <div className="bg-secondary/40 rounded-xl px-4 py-3 border border-border/20 flex gap-1.5">
                                            <div className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                                            <div className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                                            <div className="h-1.5 w-1.5 bg-primary rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                                        </div>
                                    </div>
                                )}
                                <div ref={chatEndRef} />
                            </div>
                        </ScrollArea>
                        <div className="p-3 border-t border-border/40 shrink-0">
                            <div className="flex gap-2">
                                <Input value={chatInput} onChange={e => setChatInput(e.target.value)}
                                    onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSendChat()}
                                    placeholder={t("ai.followUp")} className="text-xs bg-secondary/40 h-8 rounded-lg" disabled={chatLoading} />
                                <Button size="sm" className="h-8 px-3 text-white rounded-lg" onClick={handleSendChat} disabled={chatLoading || !chatInput.trim()}>
                                    <Send className="h-3 w-3" />
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
