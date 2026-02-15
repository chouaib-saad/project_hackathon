import { useState, useRef, useEffect } from "react";
import {
  Send, Bot, User, Loader2, Sparkles, Pause, Play, Square,
  ShieldAlert, Check, X, Copy, FileCode, Lightbulb,
  MessageSquare, Code2, ClipboardList, ImagePlus, FilePlus
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { AgentStatus } from "@/hooks/useAgentSession";
import { useI18n } from "@/lib/i18n";

export type ChatMode = "agent" | "ask" | "planning";

interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  image?: string;
}

interface CodeBlock {
  language: string;
  code: string;
}

interface ChatPanelProps {
  messages: Message[];
  isLoading: boolean;
  onSend: (message: string, mode: ChatMode, image?: string) => void;
  agentStatus: AgentStatus;
  onPause: () => void;
  onResume: () => void;
  onStop: () => void;
  onAcceptCode: (code: string, language: string) => void;
  activeFileName?: string;
  onCreateFile?: (name: string, content: string) => void;
}

function parseMessageBlocks(content: string): (string | CodeBlock)[] {
  const blocks: (string | CodeBlock)[] = [];
  const regex = /```(\w*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      blocks.push(content.slice(lastIndex, match.index));
    }
    blocks.push({ language: match[1] || "plaintext", code: match[2].trimEnd() });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < content.length) {
    blocks.push(content.slice(lastIndex));
  }
  return blocks;
}

function CodeBlockView({
  block,
  onAccept,
  onDeny,
  activeFileName,
  onCreateFile,
}: {
  block: CodeBlock;
  onAccept: () => void;
  onDeny: () => void;
  activeFileName?: string;
  onCreateFile?: (name: string, content: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState<"pending" | "accepted" | "denied">("pending");

  const handleCopy = () => {
    navigator.clipboard.writeText(block.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveAs = () => {
    const ext = block.language === "typescript" ? "ts" : block.language === "javascript" ? "js" : block.language === "python" ? "py" : "txt";
    const name = window.prompt("Save as file (e.g., component.tsx):", `untitled.${ext}`);
    if (name && onCreateFile) {
      onCreateFile(name, block.code);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "my-2 rounded-lg border overflow-hidden transition-all duration-300",
        status === "accepted" ? "border-primary/40 bg-primary/5"
          : status === "denied" ? "border-destructive/30 bg-destructive/5 opacity-50"
            : "border-border/40 bg-background/80"
      )}
    >
      <div className="flex items-center justify-between px-3 py-1.5 bg-secondary/30 border-b border-border/30">
        <div className="flex items-center gap-2">
          <FileCode className="h-3 w-3 text-muted-foreground/60" />
          <span className="text-[9px] font-mono text-muted-foreground/70">{block.language}</span>
          {activeFileName && <span className="text-[9px] text-primary/60">→ {activeFileName}</span>}
        </div>
        <div className="flex items-center gap-1">
          {onCreateFile && (
            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleSaveAs} title="Save as File">
              <FilePlus className="h-3 w-3 text-muted-foreground/50 hover:text-primary" />
            </Button>
          )}
          <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleCopy} title="Copy Code">
            {copied ? <Check className="h-3 w-3 text-primary" /> : <Copy className="h-3 w-3 text-muted-foreground/50" />}
          </Button>
        </div>
      </div>

      <div className="p-3 overflow-x-auto scrollbar-thin max-h-[300px]">
        <pre className="text-[11px] leading-5 font-mono text-foreground/90 whitespace-pre">
          {block.code.split("\n").map((line, i) => (
            <div key={i} className="flex">
              <span className="text-muted-foreground/30 select-none w-8 text-right pr-3 shrink-0">{i + 1}</span>
              <span>{highlightLine(line)}</span>
            </div>
          ))}
        </pre>
      </div>

      {status === "pending" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          className="flex items-center gap-2 px-3 py-2 border-t border-border/30 bg-secondary/20">
          <Button size="sm" className="h-6 px-3 text-[10px] gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={() => { setStatus("accepted"); onAccept(); }}>
            <Check className="h-3 w-3" /> Accept & Apply
          </Button>
          <Button variant="ghost" size="sm" className="h-6 px-3 text-[10px] gap-1.5 text-muted-foreground hover:text-destructive"
            onClick={() => { setStatus("denied"); onDeny(); }}>
            <X className="h-3 w-3" /> Deny
          </Button>
        </motion.div>
      )}

      {status !== "pending" && (
        <div className={cn("flex items-center gap-1.5 px-3 py-1.5 border-t border-border/20 text-[9px]",
          status === "accepted" ? "text-primary" : "text-destructive/60")}>
          {status === "accepted"
            ? <><Check className="h-3 w-3" /> Applied to {activeFileName || "file"}</>
            : <><X className="h-3 w-3" /> Changes discarded</>}
        </div>
      )}
    </motion.div>
  );
}

function highlightLine(line: string): JSX.Element {
  const keywords = /\b(import|export|from|const|let|var|function|return|if|else|for|while|class|interface|type|async|await|new|throw|try|catch|default|extends|yield|switch|case|break|continue|static|of|in|as)\b/g;
  const strings = /(['"`])(?:(?=(\\?))\2.)*?\1/g;
  const comments = /(\/\/.*$)/g;
  const numbers = /\b(\d+\.?\d*)\b/g;
  const spans: { start: number; end: number; className: string }[] = [];
  let match;
  while ((match = strings.exec(line)) !== null)
    spans.push({ start: match.index, end: match.index + match[0].length, className: "text-emerald-400" });
  while ((match = comments.exec(line)) !== null)
    spans.push({ start: match.index, end: match.index + match[0].length, className: "text-muted-foreground/50 italic" });
  while ((match = keywords.exec(line)) !== null)
    if (!spans.some(s => match!.index >= s.start && match!.index < s.end))
      spans.push({ start: match.index, end: match.index + match[0].length, className: "text-purple-400" });
  while ((match = numbers.exec(line)) !== null)
    if (!spans.some(s => match!.index >= s.start && match!.index < s.end))
      spans.push({ start: match.index, end: match.index + match[0].length, className: "text-orange-400" });
  if (spans.length === 0) return <span>{line || " "}</span>;
  spans.sort((a, b) => a.start - b.start);
  const parts: JSX.Element[] = [];
  let lastIndex = 0;
  spans.forEach((span, i) => {
    if (span.start > lastIndex) parts.push(<span key={`t-${i}`}>{line.slice(lastIndex, span.start)}</span>);
    parts.push(<span key={`s-${i}`} className={span.className}>{line.slice(span.start, span.end)}</span>);
    lastIndex = span.end;
  });
  if (lastIndex < line.length) parts.push(<span key="tail">{line.slice(lastIndex)}</span>);
  return <>{parts}</>;
}

function TextContent({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        if (line.startsWith("### ")) return <h4 key={i} className="text-[11px] font-bold text-foreground mt-2">{line.slice(4)}</h4>;
        if (line.startsWith("## ")) return <h3 key={i} className="text-xs font-bold text-foreground mt-2">{line.slice(3)}</h3>;
        if (line.startsWith("# ")) return <h2 key={i} className="text-sm font-bold text-foreground mt-2">{line.slice(2)}</h2>;
        if (line.startsWith("- ")) return <li key={i} className="text-[11px] text-foreground/80 ml-3 list-disc">{line.slice(2)}</li>;
        if (line.trim() === "") return <div key={i} className="h-1" />;
        const withBold = line.replace(/\*\*(.+?)\*\*/g, '<strong class="text-foreground font-semibold">$1</strong>');
        const withCode = withBold.replace(/`([^`]+)`/g, '<code class="px-1 py-0.5 bg-secondary/80 rounded text-primary text-[10px] font-mono">$1</code>');
        return <p key={i} className="text-[11px] text-foreground/80 leading-relaxed" dangerouslySetInnerHTML={{ __html: withCode }} />;
      })}
    </div>
  );
}

const modeConfig: Record<ChatMode, { icon: typeof Code2; label: string; color: string; description: string }> = {
  agent: { icon: Code2, label: "Agent", color: "text-primary", description: "Writes and applies code to files" },
  ask: { icon: MessageSquare, label: "Ask", color: "text-blue-400", description: "Answers in chat without editing" },
  planning: { icon: ClipboardList, label: "Plan", color: "text-purple-400", description: "Plans steps before coding" },
};

export function ChatPanel({
  messages, isLoading, onSend, agentStatus,
  onPause, onResume, onStop, onAcceptCode, activeFileName, onCreateFile,
}: ChatPanelProps) {
  const { t } = useI18n();
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<ChatMode>("agent");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isBlocked = agentStatus === "BLOCKED";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading || isBlocked) return;
    onSend(input.trim(), mode, imagePreview || undefined);
    setInput("");
    setImagePreview(null);
    if (textareaRef.current) textareaRef.current.style.height = "auto";
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const ModeIcon = modeConfig[mode].icon;

  return (
    <div className="h-full flex flex-col bg-sidebar">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded-md bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center">
            <img src="/Google_Antigravity_icon.png" alt="Antigravity" className="h-3.5 w-3.5 object-contain" />
          </div>
          <span className="text-[11px] font-semibold text-foreground/80">AI Agent</span>
          {isLoading && (
            <div className="flex items-center gap-1">
              <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              <span className="text-[9px] text-primary">generating...</span>
            </div>
          )}
        </div>
        {agentStatus !== "IDLE" && (
          <div className="flex items-center gap-1">
            {agentStatus === "RUNNING" && (
              <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-yellow-400" onClick={onPause}><Pause className="h-3 w-3" /></Button>
            )}
            {agentStatus === "PAUSED" && (
              <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-primary" onClick={onResume}><Play className="h-3 w-3" /></Button>
            )}
            <Button variant="ghost" size="icon" className="h-5 w-5 text-muted-foreground hover:text-destructive" onClick={onStop}><Square className="h-3 w-3" /></Button>
          </div>
        )}
      </div>

      {/* Blocked Banner */}
      {isBlocked && (
        <div className="mx-2 mt-2 flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2">
          <ShieldAlert className="h-3.5 w-3.5 text-destructive shrink-0" />
          <span className="text-[10px] text-destructive">Agent blocked — resolve critical findings</span>
          <Button size="sm" variant="outline" className="ml-auto h-5 text-[9px] border-destructive/30 text-destructive" onClick={onResume}>Override</Button>
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 scrollbar-thin">
        <div className="p-3 space-y-4">
          {messages.length === 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-center py-10 space-y-4">
              <div className="mx-auto h-12 w-12 flex items-center justify-center">
                <img src="/Google_Antigravity_icon.png" alt="Agent" className="h-12 w-12 object-contain" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground/80">What would you like to build?</p>
                <p className="text-[11px] text-muted-foreground/60">I'll write the code and apply it directly to your project.</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  { label: t("chat.suggestions.api"), val: "Create a REST API" },
                  { label: t("chat.suggestions.login"), val: "Build a login page" },
                  { label: t("chat.suggestions.dashboard"), val: "Add a dashboard" }
                ].map((s) => (
                  <button key={s.val} onClick={() => onSend(s.val, mode)}
                    className="text-[10px] px-3 py-1.5 rounded-full border border-border/40 text-muted-foreground/70 hover:text-foreground hover:border-primary/30 hover:bg-primary/5 transition-all">
                    {s.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {messages.map((msg, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.03 }}
              className={cn("flex gap-2.5", msg.role === "user" ? "justify-end" : "justify-start")}
            >
              {/* Assistant avatar */}
              {msg.role === "assistant" && (
                <div className="h-6 w-6 shrink-0 mt-0.5">
                  <img src="/Google_Antigravity_icon.png" alt="Agent" className="h-full w-full object-contain" />
                </div>
              )}

              {/* Message content */}
              <div className={cn(
                "max-w-[88%] rounded-xl text-xs",
                msg.role === "user"
                  ? "bg-gradient-to-br from-primary to-emerald-600 text-white px-3.5 py-2.5 rounded-br-sm shadow-lg shadow-primary/20"
                  : "flex-1"
              )}>
                {msg.role === "assistant" ? (
                  <div className="space-y-0.5">
                    {parseMessageBlocks(msg.content).map((block, j) =>
                      typeof block === "string" ? (
                        <TextContent key={j} text={block} />
                      ) : (
                        <CodeBlockView key={j} block={block} activeFileName={activeFileName}
                          onAccept={() => onAcceptCode(block.code, block.language)} onDeny={() => { }}
                          onCreateFile={onCreateFile} />
                      )
                    )}
                  </div>
                ) : (
                  <div>
                    {msg.image && (
                      <img src={msg.image} alt="Uploaded" className="rounded-lg mb-2 max-h-40 object-cover border border-white/10" />
                    )}
                    <span className="leading-relaxed text-[12px] font-medium">{msg.content}</span>
                  </div>
                )}
              </div>

              {/* User avatar */}
              {msg.role === "user" && (
                <div className="h-6 w-6 rounded-lg bg-gradient-to-br from-primary/30 to-secondary flex items-center justify-center shrink-0 mt-0.5">
                  <User className="h-3.5 w-3.5 text-foreground/80" />
                </div>
              )}
            </motion.div>
          ))}

          {/* Generating animation - Subtle Thinking State */}
          {isLoading && (
            <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 px-1">
              <div className="h-6 w-6 shrink-0 rounded-lg bg-primary/10 flex items-center justify-center">
                <img src="/Google_Antigravity_icon.png" alt="Agent" className="h-4 w-4 object-contain animate-pulse" />
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[10px] text-muted-foreground font-medium">{t("chat.thinking")}</span>
                <span className="flex gap-0.5 mt-1">
                  <motion.span
                    initial={{ opacity: 0.2 }}
                    animate={{ opacity: 1 }}
                    transition={{ repeat: Infinity, duration: 1, repeatType: "reverse", delay: 0 }}
                    className="h-1 w-1 rounded-full bg-primary/50"
                  />
                  <motion.span
                    initial={{ opacity: 0.2 }}
                    animate={{ opacity: 1 }}
                    transition={{ repeat: Infinity, duration: 1, repeatType: "reverse", delay: 0.2 }}
                    className="h-1 w-1 rounded-full bg-primary/50"
                  />
                  <motion.span
                    initial={{ opacity: 0.2 }}
                    animate={{ opacity: 1 }}
                    transition={{ repeat: Infinity, duration: 1, repeatType: "reverse", delay: 0.4 }}
                    className="h-1 w-1 rounded-full bg-primary/50"
                  />
                </span>
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      {/* Input area */}
      <div className="border-t border-sidebar-border">
        {/* Mode selector */}
        <div className="flex items-center gap-1 px-3 pt-2">
          {(Object.keys(modeConfig) as ChatMode[]).map((m) => {
            const cfg = modeConfig[m];
            const Icon = cfg.icon;
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-medium transition-all",
                  mode === m
                    ? `bg-secondary/80 ${cfg.color} border border-border/50`
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/40"
                )}
              >
                <Icon className="h-3 w-3" />
                {cfg.label}
              </button>
            );
          })}
          <span className="text-[8px] text-muted-foreground/30 ml-auto">{modeConfig[mode].description}</span>
        </div>

        {/* Image preview */}
        {imagePreview && (
          <div className="px-3 pt-2 relative inline-block">
            <img src={imagePreview} alt="preview" className="h-16 rounded-lg border border-border/40" />
            <button onClick={() => setImagePreview(null)}
              className="absolute top-3 right-4 h-4 w-4 rounded-full bg-destructive/80 flex items-center justify-center">
              <X className="h-2.5 w-2.5 text-white" />
            </button>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSubmit} className="p-3 pt-2">
          <div className="relative flex items-end gap-2">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  e.target.style.height = "auto";
                  e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
                }}
                onKeyDown={handleKeyDown}
                placeholder={isBlocked ? t("chat.placeholderBlock") : `${t("chat.placeholder")} (${modeConfig[mode].label})`}
                disabled={isBlocked}
                className={cn(
                  "w-full resize-none rounded-xl pl-4 pr-10 py-2.5 text-[12px] leading-relaxed outline-none transition-all duration-200 scrollbar-thin disabled:opacity-50",
                  "bg-background border border-border/50 text-foreground placeholder:text-muted-foreground/40",
                  "focus:border-primary/40 focus:ring-2 focus:ring-primary/10"
                )}
                rows={1}
              />
              {/* Image upload button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-2 bottom-2 h-6 w-6 rounded-md flex items-center justify-center text-muted-foreground/40 hover:text-muted-foreground transition-colors"
              >
                <ImagePlus className="h-3.5 w-3.5" />
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
            </div>
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || isLoading || isBlocked}
              className={cn(
                "h-9 w-9 rounded-xl transition-all shrink-0",
                input.trim()
                  ? "bg-primary hover:bg-primary/90 shadow-md shadow-primary/20"
                  : "bg-secondary text-muted-foreground"
              )}
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
