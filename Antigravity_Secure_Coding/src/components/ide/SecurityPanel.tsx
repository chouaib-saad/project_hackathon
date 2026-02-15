import { ShieldAlert, ShieldCheck, AlertTriangle, Info, ChevronDown, Check, History, Brain, Download, PieChart as PieChartIcon, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

export interface SecurityFinding {
  id: string;
  issueType: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  recommendedFix?: string;
  lineNumber?: number;
  fileName?: string;
  resolved?: boolean;
}

interface SecurityPanelProps {
  findings: SecurityFinding[];
  resolvedFindings?: SecurityFinding[];
  isScanning: boolean;
  onResolve?: (findingId: string) => void;
  onAskAI?: (finding: SecurityFinding) => void;
}

const severityConfig = {
  LOW: { color: "bg-blue-500/10 text-blue-400 border-blue-500/20", icon: Info },
  MEDIUM: { color: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20", icon: AlertTriangle },
  HIGH: { color: "bg-orange-500/10 text-orange-400 border-orange-500/20", icon: ShieldAlert },
  CRITICAL: { color: "bg-red-500/10 text-red-500 border-red-500/20", icon: ShieldAlert },
};

export function SecurityPanel({ findings, resolvedFindings = [], isScanning, onResolve, onAskAI }: SecurityPanelProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Policy State ( Mock for UI Demo )
  const [policies, setPolicies] = useState([
    { id: "p1", name: "Block Critical Threats", enabled: true, description: "Automatically block agent actions if CRITICAL threats are found." },
    { id: "p2", name: "No `eval()` Usage", enabled: true, description: "Strictly forbid usage of eval() in any codebase." },
    { id: "p3", name: "Secret Scanning", enabled: true, description: "Scan for hardcoded API keys and credentials." },
    { id: "p4", name: "Dependency Check", enabled: false, description: "Check for vulnerable NPM packages (Beta)." },
  ]);

  const togglePolicy = (id: string) => {
    setPolicies(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p));
  };

  // Analytics Data
  const analyticsData = useMemo(() => {
    const all = [...findings, ...resolvedFindings];
    const total = all.length;
    const resolved = resolvedFindings.length;
    const active = findings.length;

    const severityCount = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 };
    all.forEach(f => { severityCount[f.severity]++; });

    const riskScore = Math.max(0, 100 - (findings.reduce((acc, f) => {
      if (f.severity === "CRITICAL") return acc + 20;
      if (f.severity === "HIGH") return acc + 10;
      if (f.severity === "MEDIUM") return acc + 5;
      return acc + 1;
    }, 0)));

    return { total, resolved, active, severityCount, riskScore };
  }, [findings, resolvedFindings]);

  const pieData = [
    { name: 'Active', value: analyticsData.active, color: '#ef4444' },
    { name: 'Resolved', value: analyticsData.resolved, color: '#22c55e' },
  ];

  const barData = [
    { name: 'Low', count: analyticsData.severityCount.LOW },
    { name: 'Med', count: analyticsData.severityCount.MEDIUM },
    { name: 'High', count: analyticsData.severityCount.HIGH },
    { name: 'Crit', count: analyticsData.severityCount.CRITICAL },
  ];

  const GeneratingLoader = () => (
    <div className="flex justify-center items-center py-4 bg-black/40 rounded-lg mb-2">
      <div className="loader-wrapper scale-[0.6] m-0 h-[60px]">
        <span className="loader-letter">G</span>
        <span className="loader-letter">e</span>
        <span className="loader-letter">n</span>
        <span className="loader-letter">e</span>
        <span className="loader-letter">r</span>
        <span className="loader-letter">a</span>
        <span className="loader-letter">t</span>
        <span className="loader-letter">i</span>
        <span className="loader-letter">n</span>
        <span className="loader-letter">g</span>
        <div className="loader"></div>
      </div>
    </div>
  );

  const handleExportCSV = () => {
    const allFindings = [...findings, ...resolvedFindings];
    if (allFindings.length === 0) return;

    const headers = ["ID", "Type", "Severity", "File", "Line", "Description", "Fix", "Resolved"];
    const csvContent = [
      headers.join(","),
      ...allFindings.map(f =>
        [f.id, f.issueType, f.severity, f.fileName || "", f.lineNumber || "", `"${f.description.replace(/"/g, '""')}"`, `"${(f.recommendedFix || "").replace(/"/g, '""')}"`, f.resolved ? "Yes" : "No"].join(",")
      )
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", `security_report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const AskAIButton = ({ onClick }: { onClick: () => void }) => (
    <div className="btn-wrapper" onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <button className="btn h-7 text-[10px] px-2 py-0.5">
        <svg className="btn-svg h-3 w-3 mr-1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
          ></path>
        </svg>
        <div className="txt-wrapper">
          <div className="txt-1">
            <span className="btn-letter">A</span>
            <span className="btn-letter">s</span>
            <span className="btn-letter">k</span>
            <span className="btn-letter"> </span>
            <span className="btn-letter">A</span>
            <span className="btn-letter">I</span>
          </div>
          <div className="txt-2">
            <span className="btn-letter">A</span>
            <span className="btn-letter">n</span>
            <span className="btn-letter">a</span>
            <span className="btn-letter">l</span>
            <span className="btn-letter">y</span>
            <span className="btn-letter">z</span>
            <span className="btn-letter">i</span>
            <span className="btn-letter">n</span>
            <span className="btn-letter">g</span>
          </div>
        </div>
      </button>
    </div>
  );

  return (
    <div className="h-full flex flex-col bg-card/50 backdrop-blur-sm">
      <div className="px-3 py-2 border-b border-border/50 flex items-center justify-between bg-background/50">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold tracking-wide">Threat Dashboard</span>
        </div>
        <div className="flex items-center gap-2">
          {isScanning && <span className="text-[10px] text-primary animate-pulse font-mono">SCANNING_ACTIVE</span>}
          <Button
            variant="ghost"
            size="sm"
            onClick={handleExportCSV}
            className="h-6 text-[10px] px-2 text-white hover:text-white/80 hover:bg-white/10"
            title="Export to CSV"
          >
            <Download className="h-3 w-3 mr-1" /> Export CSV
          </Button>
        </div>
      </div>

      <Tabs defaultValue="active" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-3 py-2">
          <TabsList className="w-full grid grid-cols-4 h-8 bg-secondary/50">
            <TabsTrigger value="active" className="text-[10px] h-6 data-[state=active]:bg-background">
              Active ({findings.length})
            </TabsTrigger>
            <TabsTrigger value="history" className="text-[10px] h-6 data-[state=active]:bg-background">
              History
            </TabsTrigger>
            <TabsTrigger value="analytics" className="text-[10px] h-6 data-[state=active]:bg-background">
              Analytics
            </TabsTrigger>
            <TabsTrigger value="policies" className="text-[10px] h-6 data-[state=active]:bg-background">
              Policies
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="active" className="flex-1 mt-0 overflow-hidden flex flex-col">
          {isScanning && <GeneratingLoader />}

          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              <AnimatePresence>
                {findings.length === 0 && !isScanning ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-10 opacity-50">
                    <ShieldCheck className="h-10 w-10 mx-auto mb-2 text-primary/40" />
                    <p className="text-xs">System Secure</p>
                  </motion.div>
                ) : (
                  findings.map((finding) => {
                    const config = severityConfig[finding.severity];
                    const Icon = config.icon;
                    const isExpanded = expandedId === finding.id;

                    return (
                      <motion.div
                        layout
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        key={finding.id}
                        className={cn(
                          "rounded-lg border bg-card/60 overflow-hidden transition-all duration-300",
                          isExpanded ? "border-primary/30 ring-1 ring-primary/20" : "border-border/40 hover:border-border/80"
                        )}
                      >
                        <div
                          onClick={() => setExpandedId(isExpanded ? null : finding.id)}
                          className="flex items-center gap-3 p-2 cursor-pointer hover:bg-white/5 transition-colors"
                        >
                          <div className={cn("h-8 w-8 rounded-md flex items-center justify-center shrink-0 bg-opacity-20", config.color.split(" ")[0])}>
                            <Icon className={cn("h-4 w-4", config.color.split(" ")[1])} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              <Badge variant="outline" className={cn("text-[9px] h-4 px-1 rounded-sm border-0 font-bold", config.color)}>
                                {finding.severity}
                              </Badge>
                              <span className="text-[11px] font-medium truncate">{finding.issueType}</span>
                            </div>
                            <div className="text-[10px] text-muted-foreground truncate font-mono">
                              {finding.fileName}:{finding.lineNumber}
                            </div>
                          </div>
                          <ChevronDown className={cn("h-3 w-3 text-muted-foreground transition-transform duration-300", isExpanded && "rotate-180")} />
                        </div>

                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden bg-black/20"
                            >
                              <div className="p-3 pt-0 text-[10px] space-y-3">
                                <div className="p-2 rounded bg-secondary/30 border border-white/5">
                                  <p className="text-foreground/80 leading-relaxed">{finding.description}</p>
                                </div>
                                {finding.recommendedFix && (
                                  <div className="space-y-1">
                                    <span className="text-primary/70 font-semibold uppercase tracking-wider text-[9px]">Recommendation</span>
                                    <div className="p-2 rounded bg-primary/5 border border-primary/10 font-mono text-primary/80">
                                      {finding.recommendedFix}
                                    </div>
                                  </div>
                                )}
                                <div className="flex items-center gap-2 pt-1">
                                  {onAskAI && <AskAIButton onClick={() => onAskAI(finding)} />}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 text-[10px] ml-auto border-primary/30 hover:bg-primary/10 hover:text-primary"
                                    onClick={() => onResolve?.(finding.id)}
                                  >
                                    <Check className="h-3 w-3 mr-1" /> Mark Resolved
                                  </Button>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="history" className="flex-1 mt-0 overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {resolvedFindings.length === 0 ? (
                <div className="text-center py-10 opacity-30">
                  <History className="h-8 w-8 mx-auto mb-2" />
                  <p className="text-[10px]">No resolved threats yet</p>
                </div>
              ) : (
                resolvedFindings.map((finding) => (
                  <div key={finding.id} className="opacity-60 grayscale hover:grayscale-0 transition-all duration-300">
                    <div className="flex items-center gap-3 p-2 rounded-lg border border-border/30 bg-card/20">
                      <Check className="h-4 w-4 text-green-500" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] font-medium strike-through decoration-muted-foreground/50">{finding.issueType}</p>
                        <p className="text-[9px] text-muted-foreground">{finding.fileName}</p>
                      </div>
                      <Badge variant="outline" className="text-[9px] h-4">RESOLVED</Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="analytics" className="flex-1 mt-0 overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-6">

              <div className="grid grid-cols-2 gap-4">
                <Card className="bg-card/40 border-border/40">
                  <CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Risk Score</CardTitle></CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="text-2xl font-bold flex items-center gap-2">
                      <Activity className={cn("h-5 w-5", analyticsData.riskScore < 50 ? "text-red-500" : "text-green-500")} />
                      {analyticsData.riskScore}/100
                    </div>
                  </CardContent>
                </Card>
                <Card className="bg-card/40 border-border/40">
                  <CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Total Scanned</CardTitle></CardHeader>
                  <CardContent className="px-4 pb-4">
                    <div className="text-2xl font-bold">{analyticsData.total} Findings</div>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-card/40 border-border/40">
                <CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Status Distribution</CardTitle></CardHeader>
                <CardContent className="h-[180px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                        {pieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#111', borderRadius: '8px', border: '1px solid #333', fontSize: '10px' }} itemStyle={{ color: '#fff' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              <Card className="bg-card/40 border-border/40">
                <CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-xs font-medium text-muted-foreground">Severity Breakdown</CardTitle></CardHeader>
                <CardContent className="h-[180px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={barData}>
                      <XAxis dataKey="name" stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                      <YAxis stroke="#666" fontSize={10} tickLine={false} axisLine={false} />
                      <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ backgroundColor: '#111', borderRadius: '8px', border: '1px solid #333', fontSize: '10px' }} />
                      <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

            </div>
          </ScrollArea>
        </TabsContent>

        <TabsContent value="policies" className="flex-1 mt-0 overflow-hidden">
          <ScrollArea className="flex-1">
            <div className="p-4 space-y-4">
              <div className="flex items-center gap-2 mb-4">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-semibold">Security Policies</h3>
              </div>

              {policies.map(policy => (
                <div key={policy.id} className="flex items-center justify-between p-3 rounded-lg border border-border/30 bg-card/20 hover:bg-card/40 transition-colors">
                  <div className="space-y-1">
                    <label htmlFor={policy.id} className="text-xs font-medium cursor-pointer">{policy.name}</label>
                    <p className="text-[10px] text-muted-foreground">{policy.description}</p>
                  </div>
                  <Switch
                    id={policy.id}
                    checked={policy.enabled}
                    onCheckedChange={() => togglePolicy(policy.id)}
                  />
                </div>
              ))}

              <div className="pt-4 border-t border-border/30">
                <div className="p-3 rounded bg-blue-500/10 border border-blue-500/20 text-xs text-blue-400">
                  <Info className="h-3 w-3 inline mr-1" />
                  Policies are enforced in real-time by the Security Engine.
                </div>
              </div>

            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}
