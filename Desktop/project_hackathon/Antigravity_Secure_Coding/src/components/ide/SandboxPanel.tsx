import { useState, useCallback, useEffect } from "react";
import { Play, Square, Terminal, AlertTriangle, CheckCircle2, Loader2, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { executeSandboxed, preExecutionCheck, SandboxResult } from "@/lib/sandboxExecutor";
import { cn } from "@/lib/utils";

interface SandboxPanelProps {
    code: string;
    language: string;
    fileName?: string;
}

export function SandboxPanel({ code, language, fileName }: SandboxPanelProps) {
    const [result, setResult] = useState<SandboxResult | null>(null);
    const [running, setRunning] = useState(false);
    const [preCheck, setPreCheck] = useState<{ safe: boolean; reason?: string } | null>(null);

    useEffect(() => {
        if (code) {
            setPreCheck(preExecutionCheck(code));
        } else {
            setPreCheck(null);
        }
    }, [code]);

    const handleRun = useCallback(async () => {
        if (!code || running) return;
        setRunning(true);
        setResult(null);
        try {
            const res = await executeSandboxed(code, language);
            setResult(res);
        } catch {
            setResult({
                success: false,
                output: [],
                errors: ["Execution failed."],
                executionTimeMs: 0,
                terminated: false,
            });
        }
        setRunning(false);
    }, [code, language, running]);

    const handleCopyOutput = useCallback(() => {
        if (result) {
            const text = [...result.output, ...result.errors.map(e => `[ERROR] ${e}`)].join("\n");
            navigator.clipboard.writeText(text);
        }
    }, [result]);

    const isSupportedLang = ["javascript", "typescript", "js", "ts"].includes(language?.toLowerCase() ?? "");

    return (
        <div className="h-full flex flex-col bg-card/30">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/50">
                <div className="flex items-center gap-2">
                    <Terminal className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Sandbox
                    </span>
                    {fileName && (
                        <span className="text-[9px] text-muted-foreground/60">{fileName}</span>
                    )}
                </div>
                <div className="flex items-center gap-1">
                    {result && (
                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleCopyOutput} title="Copy output">
                            <Copy className="h-3 w-3" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-5 w-5"
                        onClick={handleRun}
                        disabled={running || !code || !isSupportedLang || (preCheck !== null && !preCheck.safe)}
                        title="Run in sandbox"
                    >
                        {running ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3 text-primary" />}
                    </Button>
                </div>
            </div>

            <ScrollArea className="flex-1 scrollbar-thin">
                <div className="p-3 space-y-2">
                    {!isSupportedLang && (
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground/60 py-2">
                            <AlertTriangle className="h-3 w-3" />
                            Sandbox only supports JavaScript/TypeScript files.
                        </div>
                    )}

                    {preCheck && !preCheck.safe && (
                        <div className="flex items-center gap-2 rounded-md bg-destructive/10 border border-destructive/30 px-2.5 py-1.5">
                            <AlertTriangle className="h-3 w-3 text-destructive shrink-0" />
                            <span className="text-[10px] text-destructive">{preCheck.reason}</span>
                        </div>
                    )}

                    {!result && !running && isSupportedLang && (
                        <div className="text-center py-6">
                            <Terminal className="h-6 w-6 mx-auto text-muted-foreground/20 mb-2" />
                            <p className="text-[10px] text-muted-foreground/50">Click ▶ to execute code in sandbox</p>
                            <p className="text-[9px] text-muted-foreground/30 mt-1">No network • No filesystem • 5s timeout</p>
                        </div>
                    )}

                    {running && (
                        <div className="flex items-center gap-2 text-xs text-primary py-2">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Executing in sandbox...
                        </div>
                    )}

                    {result && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-2">
                                {result.success ? (
                                    <Badge className="text-[9px] h-4 bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                                        <CheckCircle2 className="h-2.5 w-2.5 mr-1" /> Success
                                    </Badge>
                                ) : (
                                    <Badge className="text-[9px] h-4 bg-destructive/20 text-destructive border-destructive/30">
                                        <AlertTriangle className="h-2.5 w-2.5 mr-1" /> {result.terminated ? "Timeout" : "Error"}
                                    </Badge>
                                )}
                                <span className="text-[9px] text-muted-foreground/60">{result.executionTimeMs}ms</span>
                            </div>

                            {result.output.length > 0 && (
                                <div className="space-y-0.5">
                                    <span className="text-[9px] text-muted-foreground/60 font-semibold">Output:</span>
                                    <div className="bg-background/50 rounded-md border border-border/30 p-2 font-mono text-[11px]">
                                        {result.output.map((line, i) => (
                                            <div key={i} className="text-emerald-400/80 leading-5">{line}</div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {result.errors.length > 0 && (
                                <div className="space-y-0.5">
                                    <span className="text-[9px] text-muted-foreground/60 font-semibold">Errors:</span>
                                    <div className="bg-destructive/5 rounded-md border border-destructive/20 p-2 font-mono text-[11px]">
                                        {result.errors.map((line, i) => (
                                            <div key={i} className="text-destructive/80 leading-5">{line}</div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}
