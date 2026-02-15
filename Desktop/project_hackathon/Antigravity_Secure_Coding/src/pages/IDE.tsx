import { useState, useCallback, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigate } from "react-router-dom";
import { TopBar } from "@/components/ide/TopBar";
import { FileExplorer, FileNode } from "@/components/ide/FileExplorer";
import { CodeEditor } from "@/components/ide/CodeEditor";
import { ChatPanel, ChatMode } from "@/components/ide/ChatPanel";
import { SecurityPanel, SecurityFinding } from "@/components/ide/SecurityPanel";
import { StatusBar } from "@/components/ide/StatusBar";
import { ProjectSelector } from "@/components/ide/ProjectSelector";
import { SecretsManager } from "@/components/ide/SecretsManager";
import { SandboxPanel } from "@/components/ide/SandboxPanel";
import { AgentPermissionsPanel } from "@/components/ide/AgentPermissionsPanel";
import { ExtensionsPanel, Extension, DEFAULT_EXTENSIONS } from "@/components/ide/ExtensionsPanel";
import { PhishShieldPanel, PhishShieldAlert } from "@/components/ide/PhishShieldPanel";
import { TerminalPanel } from "@/components/ide/TerminalPanel";
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { streamChat } from "@/lib/streamChat";
import { logAudit } from "@/lib/auditLog";
import { vfs } from "@/lib/vfs";
import { scanCode, calculateRiskScore, shouldBlockAgent } from "@/lib/securityPolicyEngine";
import { useI18n } from "@/lib/i18n";
import { useAgentSession, AgentStatus } from "@/hooks/useAgentSession";
import { useSettings, getSystemPrompt } from "@/lib/settings";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2, ShieldCheck, KeyRound, Settings2, Terminal,
  FolderTree, Puzzle, Shield, TerminalSquare, Book,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ToastAction } from "@/components/ui/toast";

type ChatMessage = { role: "user" | "assistant" | "system"; content: string; image?: string };
type Project = { id: string; name: string; description: string | null; created_at: string };
type ActivityTab = "files" | "extensions" | "secrets" | "perms";

function buildFileTree(files: any[]): FileNode[] {
  const folderMap = new Map<string | null, any[]>();
  files.forEach((f) => {
    const key = f.parent_id ?? null;
    if (!folderMap.has(key)) folderMap.set(key, []);
    folderMap.get(key)!.push(f);
  });
  function build(parentId: string | null): FileNode[] {
    const children = folderMap.get(parentId) ?? [];
    return children
      .sort((a: any, b: any) => {
        if (a.is_folder !== b.is_folder) return a.is_folder ? -1 : 1;
        return a.name.localeCompare(b.name);
      })
      .map((f: any) => ({
        id: f.id,
        name: f.name,
        path: f.path,
        isFolder: f.is_folder,
        language: f.language ?? undefined,
        children: f.is_folder ? build(f.id) : undefined,
      }));
  }
  return build(null);
}

// PhishShield real-time scanner
function runPhishShieldScan(code: string, fileName: string): PhishShieldAlert[] {
  const alerts: PhishShieldAlert[] = [];
  const lines = code.split("\n");

  const patterns: {
    regex: RegExp;
    type: PhishShieldAlert["type"];
    severity: PhishShieldAlert["severity"];
    title: string;
    getDescription: (line: number) => string;
    fix: string;
  }[] = [
      {
        regex: /(?:api[_-]?key|apikey|secret[_-]?key|token|password|auth_token|private_key)\s*[:=]\s*["'`][A-Za-z0-9_\-]{8,}/i,
        type: "exposed_secret",
        severity: "CRITICAL",
        title: "Exposed API Key / Secret",
        getDescription: (l) => `Hardcoded credential detected at line ${l}. This secret will be visible in source control and could be harvested by attackers.`,
        fix: "Move to environment variables or a secrets manager. Never hardcode credentials.",
      },
      {
        regex: /eval\s*\(|new\s+Function\s*\(/i,
        type: "injection",
        severity: "CRITICAL",
        title: "Code Injection via eval()",
        getDescription: (l) => `eval() or Function constructor detected at line ${l}. This allows arbitrary code execution and is a critical security risk.`,
        fix: "Remove eval() and use JSON.parse or safer alternatives.",
      },
      {
        regex: /child_process|exec\s*\(|execSync\s*\(|spawn\s*\(/i,
        type: "injection",
        severity: "CRITICAL",
        title: "Command Injection Risk",
        getDescription: (l) => `System command execution detected at line ${l}. This can be exploited for command injection attacks.`,
        fix: "Avoid executing system commands. If necessary, validate and sanitize all inputs.",
      },
      {
        regex: /(?:query|exec|execute|sql)\s*\(.*\+|(?:query|exec)\s*\(.*\$\{/i,
        type: "injection",
        severity: "HIGH",
        title: "SQL Injection Risk",
        getDescription: (l) => `String concatenation in SQL query at line ${l}. Vulnerable to SQL injection.`,
        fix: "Use parameterized queries or an ORM.",
      },
      {
        regex: /\.innerHTML\s*=|dangerouslySetInnerHTML/i,
        type: "xss",
        severity: "MEDIUM",
        title: "XSS Vulnerability",
        getDescription: (l) => `Direct HTML injection at line ${l}. Unsanitized user input could enable cross-site scripting.`,
        fix: "Use textContent, sanitize with DOMPurify, or use React's default escaping.",
      },
      {
        regex: /\.\.\//i,
        type: "data_leak",
        severity: "MEDIUM",
        title: "Path Traversal Risk",
        getDescription: (l) => `Path traversal pattern detected at line ${l}. Could allow access to files outside intended directory.`,
        fix: "Validate and sanitize file paths. Use path.resolve() and check against base directory.",
      },
      {
        regex: /fs\.readFileSync|fs\.writeFileSync|fs\.unlinkSync|require\s*\(\s*['"]fs['"]\s*\)/i,
        type: "data_leak",
        severity: "HIGH",
        title: "Direct Filesystem Access",
        getDescription: (l) => `Direct filesystem access at line ${l}. Use the VFS (Virtual File System) instead for sandboxed file operations.`,
        fix: "Replace with VFS API calls to ensure file operations are validated and logged.",
      },
    ];

  lines.forEach((line, i) => {
    for (const pattern of patterns) {
      if (pattern.regex.test(line)) {
        alerts.push({
          id: `phish-${Date.now()}-${i}-${pattern.type}`,
          type: pattern.type,
          severity: pattern.severity,
          title: pattern.title,
          description: pattern.getDescription(i + 1),
          line: i + 1,
          fileName,
          codeSnippet: line.trim(),
          fix: pattern.fix,
          timestamp: new Date(),
          dismissed: false,
        });
      }
    }
  });

  return alerts;
}

export default function IDE() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const { t } = useI18n();
  const { aiPreferences } = useSettings();
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [rawFiles, setRawFiles] = useState<any[]>([]);
  const [files, setFiles] = useState<FileNode[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [openFiles, setOpenFiles] = useState<FileNode[]>([]);
  const [fileContents, setFileContents] = useState<Record<string, string>>({});

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const [securityFindings, setSecurityFindings] = useState<SecurityFinding[]>([]);
  const [resolvedFindings, setResolvedFindings] = useState<SecurityFinding[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [bottomTab, setBottomTab] = useState<string>("terminal");

  // Activity bar
  const [activeActivityTab, setActiveActivityTab] = useState<ActivityTab>("files");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Extensions
  const [extensions, setExtensions] = useState<Extension[]>(DEFAULT_EXTENSIONS);
  const isPhishShieldActive = extensions.find((e) => e.id === "phishshield-ai")?.active ?? false;
  const isPhishShieldInstalled = extensions.find((e) => e.id === "phishshield-ai")?.installed ?? false;

  // PhishShield
  const [phishShieldAlerts, setPhishShieldAlerts] = useState<PhishShieldAlert[]>([]);
  const [isPhishShieldMonitoring, setIsPhishShieldMonitoring] = useState(true);

  const agentSession = useAgentSession(user?.id, activeProject?.id);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load project data
  useEffect(() => {
    if (!activeProject) return;

    // Fetch files with RPC fallback
    const fetchFiles = async () => {
      const { data, error } = await (supabase.rpc as any)("get_project_files", { p_project_id: activeProject.id });
      if (!error && data) return data;
      // Fallback to standard select
      const { data: standardData } = await supabase.from("project_files").select("*").eq("project_id", activeProject.id);
      return standardData;
    };

    fetchFiles().then((data) => {
      const items = data ?? [];
      setRawFiles(items);
      setFiles(buildFileTree(items));
      const contents: Record<string, string> = {};
      items.forEach((f: any) => { if (!f.is_folder) contents[f.id] = f.content ?? ""; });
      setFileContents(contents);
      setActiveFileId(null);
      setOpenFiles([]);
    });

    // Fetch messages with RPC fallback
    const fetchMessages = async () => {
      const { data, error } = await (supabase.rpc as any)("get_project_chat_messages", { p_project_id: activeProject.id });
      if (!error && data) return data;
      const { data: standardData } = await supabase.from("chat_messages").select("role, content").eq("project_id", activeProject.id).order("created_at", { ascending: true });
      return standardData;
    };

    fetchMessages().then((data) => {
      setChatMessages((data ?? []).map((m: any) => ({ role: m.role, content: m.content })));
    });

    // Fetch security findings
    supabase.from("security_findings").select("*").eq("project_id", activeProject.id).order("created_at", { ascending: false })
      .then(({ data }) => {
        const items = data ?? [];
        setSecurityFindings(items.filter((f: any) => !f.resolved).map((f: any) => ({
          id: f.id, issueType: f.issue_type, severity: f.severity,
          description: f.description, recommendedFix: f.recommended_fix,
          lineNumber: f.line_number, fileName: undefined, resolved: false
        })));
        setResolvedFindings(items.filter((f: any) => f.resolved).map((f: any) => ({
          id: f.id, issueType: f.issue_type, severity: f.severity,
          description: f.description, recommendedFix: f.recommended_fix,
          lineNumber: f.line_number, fileName: undefined, resolved: true
        })));
      });
  }, [activeProject]);

  const handleSelectFile = useCallback((file: FileNode) => {
    if (file.isFolder) return;
    setActiveFileId(file.id);
    if (!openFiles.find((f) => f.id === file.id)) setOpenFiles((prev) => [...prev, file]);
  }, [openFiles]);

  const handleCloseFile = useCallback((fileId: string) => {
    setOpenFiles((prev) => {
      const next = prev.filter((f) => f.id !== fileId);
      if (activeFileId === fileId) setActiveFileId(next.length > 0 ? next[next.length - 1].id : null);
      return next;
    });
  }, [activeFileId]);

  // Auto-save + PhishShield scan
  const handleContentChange = useCallback((fileId: string, content: string) => {
    setFileContents((prev) => ({ ...prev, [fileId]: content }));
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      if (user && activeProject) {
        await vfs.write({ projectId: activeProject.id, fileId, content, userId: user.id });
      }
      if (isPhishShieldActive && isPhishShieldMonitoring) {
        const file = rawFiles.find((f) => f.id === fileId);
        if (file) {
          const alerts = runPhishShieldScan(content, file.name);
          if (alerts.length > 0) {
            setPhishShieldAlerts((prev) => {
              const existingKeys = new Set(prev.map((a) => `${a.type}-${a.line}-${a.fileName}`));
              return [...prev, ...alerts.filter((a) => !existingKeys.has(`${a.type}-${a.line}-${a.fileName}`))];
            });
            if (alerts.some((a) => a.severity === "CRITICAL")) {
              setBottomTab("phishshield");
              toast({ title: "🛡️ PhishShield AI Alert", description: `Critical vulnerability in ${file.name}!`, variant: "destructive" });
            }

            // Persist PhishShield alerts to security_findings
            if (activeProject && user) {
              const phishPayload = alerts.map((a) => ({
                project_id: activeProject.id,
                issue_type: a.title,
                severity: a.severity,
                description: a.description,
                recommended_fix: a.fix,
                line_number: a.line,
                file_id: fileId,
                resolved: false,
              }));
              supabase.from("security_findings").insert(phishPayload).then(() => { });
            }
          }
        }
      }
    }, 1000);
  }, [user, activeProject, isPhishShieldActive, isPhishShieldMonitoring, rawFiles, toast]);

  // File operations
  const handleCreateFile = useCallback(async (parentPath: string | undefined, isFolder: boolean) => {
    if (!activeProject || !user) return;

    // Generate unique name
    let baseName = isFolder ? "new-folder" : "untitled";
    let ext = isFolder ? "" : ".ts";
    let name = baseName + ext;
    let counter = 1;

    const existingPaths = new Set(rawFiles.map(f => f.path));
    const parentPrefix = parentPath ? `${parentPath}/` : "";

    while (existingPaths.has(parentPrefix + name)) {
      name = `${baseName}-${counter}${ext}`;
      counter++;
    }

    const parentFile = parentPath ? rawFiles.find((f) => f.path === parentPath && f.is_folder) : null;
    const path = parentPrefix + name;

    const result = await vfs.create({
      projectId: activeProject.id, name, path, isFolder,
      parentId: parentFile?.id ?? null, content: isFolder ? undefined : "",
      language: isFolder ? undefined : "typescript", userId: user.id,
    });

    if (result.success && result.data) {
      toast({ title: isFolder ? "Folder created" : "File created", description: name });
      const updated = [...rawFiles, result.data];
      setRawFiles(updated);
      setFiles(buildFileTree(updated));
      if (!isFolder) {
        setFileContents((prev) => ({ ...prev, [result.data.id]: "" }));
        handleSelectFile({ id: result.data.id, name, path, isFolder: false, language: "typescript" });
      }
    } else {
      toast({ title: "Creation failed", description: result.error || "Unknown error", variant: "destructive" });
    }
  }, [activeProject, user, rawFiles, handleSelectFile, toast]);

  const handleCreateFileWithContent = useCallback(async (name: string, content: string) => {
    if (!activeProject || !user) return;
    const result = await vfs.create({
      projectId: activeProject.id, userId: user.id, name, path: name, isFolder: false, content, parentId: null
    });
    if (result.success && result.data) {
      toast({ title: "File created", description: name });
      const updated = [...rawFiles, result.data];
      setRawFiles(updated);
      setFiles(buildFileTree(updated));
      setFileContents((prev) => ({ ...prev, [result.data.id]: content }));
      handleSelectFile(result.data);
    } else {
      toast({ title: "Creation failed", description: result.error, variant: "destructive" });
    }
  }, [activeProject, user, rawFiles, handleSelectFile, toast]);

  const handleRenameFile = useCallback(async (fileId: string, newName: string) => {
    if (!activeProject || !user) return;
    const result = await vfs.rename({ fileId, newName, userId: user.id, projectId: activeProject.id });
    if (result.success) {
      const updated = rawFiles.map((f) => f.id === fileId ? { ...f, name: newName, path: f.path.replace(/[^/]+$/, newName) } : f);
      setRawFiles(updated);
      setFiles(buildFileTree(updated));
      setOpenFiles((prev) => prev.map((f) => f.id === fileId ? { ...f, name: newName } : f));
    }
  }, [activeProject, user, rawFiles]);

  const handleMoveFile = useCallback(async (fileId: string, newParentId: string | null) => {
    if (!activeProject || !user) return;
    const file = rawFiles.find(f => f.id === fileId);
    if (!file) return;

    let newPath = file.name;
    if (newParentId) {
      const parent = rawFiles.find(f => f.id === newParentId);
      if (!parent) return;
      newPath = `${parent.path}/${file.name}`;
    }

    const result = await vfs.move({ fileId, newParentId, newPath, userId: user.id, projectId: activeProject.id });
    if (result.success) {
      const updated = rawFiles.map((f) => {
        if (f.id === fileId) return { ...f, parent_id: newParentId, path: newPath };
        return f;
      });
      setRawFiles(updated);
      setFiles(buildFileTree(updated));
    } else {
      toast({ title: "Move failed", description: result.error, variant: "destructive" });
    }
  }, [activeProject, user, rawFiles, toast]);

  const handleDeleteFile = useCallback(async (fileId: string) => {
    if (!activeProject || !user) return;
    const result = await vfs.delete({ fileId, userId: user.id, projectId: activeProject.id });
    if (result.success) {
      const updated = rawFiles.filter((f) => f.id !== fileId && f.parent_id !== fileId);
      setRawFiles(updated);
      setFiles(buildFileTree(updated));
      handleCloseFile(fileId);
    }
  }, [activeProject, user, rawFiles, handleCloseFile]);

  const handleResolve = useCallback(async (findingId: string) => {
    await supabase.from("security_findings").update({ resolved: true }).eq("id", findingId);
    setSecurityFindings((prev) => {
      const finding = prev.find((f) => f.id === findingId);
      if (finding) setResolvedFindings((rf) => [finding, ...rf]);
      return prev.filter((f) => f.id !== findingId);
    });
  }, []);



  // Extensions handlers
  const handleToggleExtension = useCallback((id: string) => {
    setExtensions((prev) => prev.map((ext) => ext.id === id ? { ...ext, active: !ext.active } : ext));
    const ext = extensions.find((e) => e.id === id);
    if (ext && id === "phishshield-ai" && !ext.active) {
      setBottomTab("phishshield");
      toast({ title: "🛡️ PhishShield AI", description: "Real-time monitoring enabled." });
    }
  }, [extensions, toast]);

  const handleInstallExtension = useCallback((id: string) => {
    setExtensions((prev) => prev.map((ext) => ext.id === id ? { ...ext, installed: true, active: true } : ext));
    if (id === "phishshield-ai") setBottomTab("phishshield");
  }, []);

  const handleRemoveExtension = useCallback((id: string) => {
    setExtensions((prev) => prev.map((ext) => ext.id === id ? { ...ext, installed: false, active: false } : ext));
    if (id === "phishshield-ai") { setPhishShieldAlerts([]); if (bottomTab === "phishshield") setBottomTab("security"); }
  }, [bottomTab]);

  // PhishShield handlers
  const handleDismissAlert = useCallback((alertId: string) => {
    setPhishShieldAlerts((prev) => prev.map((a) => a.id === alertId ? { ...a, dismissed: true } : a));
  }, []);

  const handleFixAlert = useCallback((alertId: string) => {
    const alert = phishShieldAlerts.find((a) => a.id === alertId);
    if (alert && activeFileId && alert.line) {
      const content = fileContents[activeFileId] || "";
      const lines = content.split("\n");
      if (alert.type === "exposed_secret" && alert.line <= lines.length) {
        lines[alert.line - 1] = lines[alert.line - 1].replace(/["'`][A-Za-z0-9_\-]{8,}["'`]/, 'process.env.SECRET_KEY');
        handleContentChange(activeFileId, lines.join("\n"));
      }
    }
    handleDismissAlert(alertId);
    // Mark as resolved in DB
    const finding = securityFindings.find(f => f.description === alert?.description && f.lineNumber === alert.line); // heuristic match
    if (finding) handleResolve(finding.id);

    toast({ title: "🔧 Auto-fix applied", description: "Secret replaced with environment variable." });
  }, [phishShieldAlerts, activeFileId, fileContents, handleContentChange, handleDismissAlert, toast, securityFindings, handleResolve]);

  // Code accept from chat
  const handleAcceptCode = useCallback((code: string, _language: string) => {
    if (activeFileId) {
      handleContentChange(activeFileId, code);
      toast({ title: "✅ Code Applied", description: `Applied to ${openFiles.find((f) => f.id === activeFileId)?.name || "file"}` });

      const activeFile = rawFiles.find(f => f.id === activeFileId);
      if (activeFile && activeFile.name.toLowerCase().startsWith("untitled")) {
        const titleMatch = code.match(/<title>(.*?)<\/title>/i) || code.match(/class\s+([A-Z][a-zA-Z0-9]*)/) || code.match(/function\s+([a-zA-Z0-9_]+)/);
        if (titleMatch && titleMatch[1]) {
          const suggestedSlug = titleMatch[1].trim().replace(/[^a-zA-Z0-9-_]/g, "");
          if (suggestedSlug) {
            const ext = activeFile.name.split('.').pop() || "ts";
            const newName = `${suggestedSlug}.${ext}`;
            toast({
              title: "Rename File?",
              description: `Suggested: ${newName}`,
              action: <ToastAction altText="Rename" onClick={() => handleRenameFile(activeFile.id, newName)}>Rename</ToastAction>,
            });
          }
        }
      }
    } else {
      toast({ title: "No Active File", description: "Open a file first to apply code.", variant: "destructive" });
    }
  }, [activeFileId, openFiles, handleContentChange, toast, rawFiles, handleRenameFile]);

  // Security scan
  const runSecurityScan = useCallback(async (code: string, fileName: string) => {
    if (!activeProject || !user) return;
    setIsScanning(true);
    try {
      const localViolations = scanCode(code, fileName);

      // Persist to DB
      const file = rawFiles.find(f => f.name === fileName); // best effort match
      const fileId = file?.id;

      // 1. Clear existing unresolved findings for this file/project to avoid duplicates
      if (fileId) {
        await supabase.from("security_findings").delete().eq("project_id", activeProject.id).eq("file_id", fileId).eq("resolved", false);
      }

      const findingsPayload = localViolations.map((v) => ({
        project_id: activeProject.id, user_id: user.id,
        issue_type: v.issueType, severity: v.severity, description: v.description,
        recommended_fix: v.recommendedFix, line_number: v.lineNumber, file_id: fileId,
        resolved: false
      }));

      if (findingsPayload.length > 0) {
        const { data } = await supabase.from("security_findings").insert(findingsPayload).select();
        if (data) {
          const newFindings: SecurityFinding[] = data.map((f: any) => ({
            id: f.id, issueType: f.issue_type, severity: f.severity as any,
            description: f.description, recommendedFix: f.recommended_fix,
            lineNumber: f.line_number, fileName, resolved: false
          }));
          setSecurityFindings(prev => [...prev.filter(f => f.fileName !== fileName), ...newFindings]);
        }
      } else {
        // Clear local findings for this file if no violations
        setSecurityFindings(prev => prev.filter(f => f.fileName !== fileName));
      }

      const riskScore = calculateRiskScore(localViolations);
      await agentSession.updateRiskScore(Math.min(riskScore, 100));

      // Log scan history for dashboard trends
      const critCount = localViolations.filter(v => v.severity === "CRITICAL").length;
      const highCnt = localViolations.filter(v => v.severity === "HIGH").length;
      const medCnt = localViolations.filter(v => v.severity === "MEDIUM").length;
      const lowCnt = localViolations.filter(v => v.severity === "LOW").length;
      await supabase.from("security_scan_history").insert({
        project_id: activeProject.id,
        critical_count: critCount, high_count: highCnt,
        medium_count: medCnt, low_count: lowCnt,
        total_risk_score: Math.min(riskScore, 100),
      });

      if (shouldBlockAgent(localViolations)) {
        toast({ title: "⚠️ CRITICAL Threat", description: "Agent blocked. Review findings.", variant: "destructive" });
      }
    } catch { /* silently fail */ } finally { setIsScanning(false); }
  }, [toast, agentSession, activeProject, user, rawFiles]);

  // Chat with modes
  const handleSendChat = useCallback(async (input: string, chatMode: ChatMode, image?: string) => {
    if (agentSession.status === "BLOCKED") {
      toast({ title: "Agent Blocked", description: "Resolve critical findings first.", variant: "destructive" });
      return;
    }

    const userMsg: ChatMessage = { role: "user", content: input, image };
    setChatMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    if (activeProject) {
      await supabase.from("chat_messages").insert({ project_id: activeProject.id, role: "user", content: input });
    }

    // Build system prompt based on preferences and mode
    let systemInstruction = getSystemPrompt(aiPreferences);

    if (chatMode === "ask") {
      systemInstruction += "\n\nMODE: ASK. Answer their question clearly in chat. Do NOT modify files or generate code to apply — only answer conversationally.";
    } else if (chatMode === "planning") {
      systemInstruction += "\n\nMODE: PLANNING. Help them plan their implementation step by step. List the files that need to be created or modified, the approach, and the order. Do NOT write code yet.";
    } else {
      systemInstruction += "\n\nMODE: AGENT. You are a code generation agent. Write the code they need inside ```language\\n...\\n``` blocks. The code will be applied directly to their project files.";
    }

    // Add image context to string if needed, though strictly it should be part of the User message content array for multimodal models. 
    // For text-only simulation:
    if (image) {
      systemInstruction += "\n\nCONTEXT: The user has attached an image. Analyze it and respond accordingly.";
    }

    const sid = await agentSession.startSession();
    let assistantSoFar = "";

    const upsertAssistant = (chunk: string) => {
      assistantSoFar += chunk;
      setChatMessages((prev) => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant") {
          return prev.map((m, i) => (i === prev.length - 1 ? { ...m, content: assistantSoFar } : m));
        }
        return [...prev, { role: "assistant", content: assistantSoFar }];
      });
    };

    try {
      // Construct messages with proper System role
      const msgsToSend = [
        { role: "system" as const, content: systemInstruction },
        ...chatMessages,
        userMsg
      ];

      await streamChat({
        messages: msgsToSend.map(m => ({ role: m.role, content: m.content })),
        onDelta: upsertAssistant,
        onDone: async () => {
          setIsChatLoading(false);
          if (activeProject) {
            await supabase.from("chat_messages").insert({ project_id: activeProject.id, role: "assistant", content: assistantSoFar });
          }

          // Agent mode: auto-scan generated code
          if (chatMode === "agent") {
            const codeMatch = assistantSoFar.match(/```(?:\w+)?\n([\s\S]*?)```/);
            if (codeMatch && activeFileId) {
              const activeFile = openFiles.find((f) => f.id === activeFileId);
              if (activeFile) {
                runSecurityScan(codeMatch[1], activeFile.name);
                if (isPhishShieldActive && isPhishShieldMonitoring) {
                  const phishAlerts = runPhishShieldScan(codeMatch[1], activeFile.name);
                  if (phishAlerts.length > 0) {
                    setPhishShieldAlerts((prev) => [...prev, ...phishAlerts]);
                    if (phishAlerts.some((a) => a.severity === "CRITICAL")) setBottomTab("phishshield");
                  }
                }
              }
            }
          }
          await agentSession.endSession();
        },
        onError: (err) => {
          toast({ title: "AI Error", description: err, variant: "destructive" });
          setIsChatLoading(false);
          agentSession.endSession();
        },
      });
    } catch {
      setIsChatLoading(false);
      agentSession.endSession();
    }
  }, [chatMessages, activeFileId, openFiles, runSecurityScan, toast, activeProject, agentSession, isPhishShieldActive, isPhishShieldMonitoring]);

  const handleAskAI = useCallback((finding: SecurityFinding) => {
    if (isSidebarCollapsed) setIsSidebarCollapsed(false);
    const prompt = `I found a ${finding.severity} severity ${finding.issueType} issue in ${finding.fileName || "unknown file"}:${finding.lineNumber || "?"}.\nDescription: ${finding.description}\n${finding.recommendedFix ? `Recommended Fix: ${finding.recommendedFix}\n` : ""}How do I fix this?`;
    handleSendChat(prompt, "ask");
  }, [isSidebarCollapsed, handleSendChat]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  if (!activeProject) {
    return (
      <div className="dark h-screen bg-background">
        <ProjectSelector onSelectProject={setActiveProject} />
      </div>
    );
  }

  const activeFile = openFiles.find((f) => f.id === activeFileId);
  const activeCode = activeFileId ? fileContents[activeFileId] ?? "" : "";
  const activePhishAlertCount = phishShieldAlerts.filter((a) => !a.dismissed).length;

  const activityItems: { id: string; icon: any; label: string; href?: string }[] = [
    { id: "files", icon: FolderTree, label: t("ide.explorer") },
    { id: "extensions", icon: Puzzle, label: t("ide.extensions") },
    { id: "secrets", icon: KeyRound, label: t("ide.secrets") },
    { id: "perms", icon: Settings2, label: t("ide.permissions") },
    {
      id: "phishshield-guide",
      icon: Book,
      label: "PhishShield Guide",
      href: "https://phishshiedld.netlify.app/?fbclid=IwY2xjawP-OmxleHRuA2FlbQIxMABicmlkETI1bmhjMExFbUllNEpiMnp0c3J0YwZhcHBfaWQQMjIyMDM5MTc4ODIwMDg5MgABHhMiKTeqj8dhYDpO3r0IPbc5e-xV4fWwYFCOouigqtdX5g6HxiEkul5KRP4g_aem_V34CjwPLhOOw499mcjLDEQ"
    },
    {
      id: "detect-fishing",
      icon: Shield,
      label: "DetectPhishing",
      href: "https://detectielfishing.vercel.app/?fbclid=IwY2xjawP-O1hleHRuA2FlbQIxMABicmlkETJoRlptRXR3OUFzTzB2clNRc3J0YwZhcHBfaWQQMjIyMDM5MTc4ODIwMDg5MgABHmmEcRv86uHOuzCxOP2GzedT3rEoRmselKgjD5zjQ6aNogdzNQ_kl7kcSFBe_aem_2AnrsQIOVZagt01h3dGlyw"
    }
  ];

  return (
    <div className="dark h-screen flex flex-col overflow-hidden bg-background">
      <TopBar
        projectName={activeProject.name}
        agentStatus={agentSession.status}
        riskScore={agentSession.riskScore}
        onBackToProjects={() => setActiveProject(null)}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Activity Bar */}
        <div className="w-11 flex flex-col items-center py-2 gap-1 bg-card/30 border-r border-border/40 shrink-0">
          {activityItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeActivityTab === item.id && !isSidebarCollapsed;

            if (item.href) {
              return (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={item.label}
                  className="relative h-9 w-9 flex items-center justify-center rounded-lg transition-all duration-200 text-muted-foreground/60 hover:text-foreground hover:bg-accent/30"
                >
                  <Icon className="h-4 w-4" />
                </a>
              );
            }

            return (
              <button
                key={item.id}
                onClick={() => {
                  if (activeActivityTab === item.id && !isSidebarCollapsed) {
                    setIsSidebarCollapsed(true);
                  } else {
                    setActiveActivityTab(item.id as ActivityTab);
                    setIsSidebarCollapsed(false);
                  }
                }}
                title={item.label}
                className={cn(
                  "relative h-9 w-9 flex items-center justify-center rounded-lg transition-all duration-200",
                  isActive
                    ? "bg-primary/10 text-primary border border-primary/20"
                    : "text-muted-foreground/60 hover:text-foreground hover:bg-accent/30"
                )}
              >
                <Icon className="h-4 w-4" />
                {isActive && (
                  <motion.div layoutId="activity-indicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-r-full -ml-[5px]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Main content */}
        <ResizablePanelGroup direction="horizontal" className="flex-1">
          {/* Side Panel */}
          {!isSidebarCollapsed && (
            <>
              <ResizablePanel defaultSize={18} minSize={12} maxSize={30}>
                <AnimatePresence mode="wait">
                  <motion.div key={activeActivityTab}
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }} transition={{ duration: 0.15 }}
                    className="h-full">
                    {activeActivityTab === "files" && (
                      <FileExplorer files={files} activeFileId={activeFileId}
                        onSelectFile={handleSelectFile} onCreateFile={handleCreateFile}
                        onRenameFile={handleRenameFile} onDeleteFile={handleDeleteFile}
                        onMoveFile={handleMoveFile} />
                    )}
                    {activeActivityTab === "extensions" && (
                      <ExtensionsPanel extensions={extensions}
                        onToggleExtension={handleToggleExtension}
                        onInstallExtension={handleInstallExtension}
                        onRemoveExtension={handleRemoveExtension} />
                    )}
                    {activeActivityTab === "secrets" && <SecretsManager projectId={activeProject.id} />}
                    {activeActivityTab === "perms" && <AgentPermissionsPanel projectId={activeProject.id} />}
                  </motion.div>
                </AnimatePresence>
              </ResizablePanel>
              <ResizableHandle />
            </>
          )}

          {/* Center: Editor + Bottom panels */}
          <ResizablePanel defaultSize={55}>
            <ResizablePanelGroup direction="vertical">
              <ResizablePanel defaultSize={65}>
                <CodeEditor openFiles={openFiles} activeFileId={activeFileId}
                  fileContents={fileContents} onSelectFile={handleSelectFile}
                  onCloseFile={handleCloseFile} onContentChange={handleContentChange} />
              </ResizablePanel>
              <ResizableHandle />
              <ResizablePanel defaultSize={35} minSize={15}>
                <Tabs value={bottomTab} onValueChange={setBottomTab} className="h-full flex flex-col">
                  <TabsList className="h-7 w-full rounded-none border-b border-border/50 bg-card/30 justify-start px-1 gap-0">
                    <TabsTrigger value="terminal" className="text-[9px] h-5 px-2 rounded-sm gap-1 data-[state=active]:bg-primary/10">
                      <TerminalSquare className="h-2.5 w-2.5" /> {t("ide.terminal")}
                    </TabsTrigger>
                    <TabsTrigger value="security" className="text-[9px] h-5 px-2 rounded-sm gap-1 data-[state=active]:bg-primary/10">
                      <ShieldCheck className="h-2.5 w-2.5" /> {t("ide.security")}
                      {securityFindings.length > 0 && (
                        <span className="ml-1 text-[8px] bg-destructive/20 text-destructive px-1 rounded">{securityFindings.length}</span>
                      )}
                    </TabsTrigger>
                    <TabsTrigger value="sandbox" className="text-[9px] h-5 px-2 rounded-sm gap-1 data-[state=active]:bg-primary/10">
                      <Terminal className="h-2.5 w-2.5" /> {t("ide.sandbox")}
                    </TabsTrigger>
                    {isPhishShieldInstalled && (
                      <TabsTrigger value="phishshield" className="text-[9px] h-5 px-2 rounded-sm gap-1 data-[state=active]:bg-primary/10">
                        <div className="h-3 w-3 rounded overflow-hidden mr-0.5">
                          <img src="/Untitled-2.jpg" alt="" className="h-3 w-3 object-cover" />
                        </div>
                        PhishShield
                        {activePhishAlertCount > 0 && (
                          <span className="ml-1 text-[8px] bg-red-500/20 text-red-400 px-1 rounded animate-pulse">{activePhishAlertCount}</span>
                        )}
                      </TabsTrigger>
                    )}
                  </TabsList>
                  <TabsContent value="terminal" className="flex-1 mt-0 overflow-hidden">
                    <TerminalPanel projectName={activeProject.name} />
                  </TabsContent>
                  <TabsContent value="security" className="flex-1 mt-0 overflow-hidden">
                    <SecurityPanel findings={securityFindings} resolvedFindings={resolvedFindings}
                      isScanning={isScanning} onResolve={handleResolve} onAskAI={handleAskAI} />
                  </TabsContent>
                  <TabsContent value="sandbox" className="flex-1 mt-0 overflow-hidden">
                    <SandboxPanel code={activeCode} language={activeFile?.language ?? "plaintext"} fileName={activeFile?.name} />
                  </TabsContent>
                  {isPhishShieldInstalled && (
                    <TabsContent value="phishshield" className="flex-1 mt-0 overflow-hidden">
                      <PhishShieldPanel isActive={isPhishShieldActive} alerts={phishShieldAlerts}
                        onDismissAlert={handleDismissAlert} onFixAlert={handleFixAlert}
                        isMonitoring={isPhishShieldMonitoring}
                        onToggleMonitoring={() => setIsPhishShieldMonitoring((p) => !p)} />
                    </TabsContent>
                  )}
                </Tabs>
              </ResizablePanel>
            </ResizablePanelGroup>
          </ResizablePanel>

          <ResizableHandle />

          {/* Right: Chat */}
          <ResizablePanel defaultSize={27} minSize={20} maxSize={40}>
            <ChatPanel
              messages={chatMessages}
              isLoading={isChatLoading}
              onSend={handleSendChat}
              agentStatus={agentSession.status}
              onPause={() => agentSession.updateStatus("PAUSED")}
              onResume={() => agentSession.updateStatus("RUNNING")}
              onStop={() => agentSession.endSession()}
              onAcceptCode={handleAcceptCode}
              activeFileName={activeFile?.name}
              onCreateFile={handleCreateFileWithContent}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      <StatusBar
        activeFileName={activeFile?.name}
        activeLanguage={activeFile?.language}
        findingsCount={securityFindings.length}
        isScanning={isScanning}
        agentStatus={agentSession.status}
        riskScore={agentSession.riskScore}
      />
    </div>
  );
}
