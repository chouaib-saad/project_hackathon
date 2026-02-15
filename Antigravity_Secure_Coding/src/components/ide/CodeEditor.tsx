import { useState } from "react";
import { X, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { FileNode } from "./FileExplorer";

interface CodeEditorProps {
  openFiles: FileNode[];
  activeFileId: string | null;
  fileContents: Record<string, string>;
  onSelectFile: (file: FileNode) => void;
  onCloseFile: (fileId: string) => void;
  onContentChange: (fileId: string, content: string) => void;
}

function getLanguageClass(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  const map: Record<string, string> = {
    ts: "typescript",
    tsx: "typescript",
    js: "javascript",
    jsx: "javascript",
    py: "python",
    css: "css",
    html: "html",
    json: "json",
    md: "markdown",
  };
  return map[ext || ""] || "plaintext";
}

function highlightLine(line: string): JSX.Element {
  // Simple keyword highlighting
  const keywords = /\b(import|export|from|const|let|var|function|return|if|else|for|while|class|interface|type|async|await|new|throw|try|catch|default|extends|implements)\b/g;
  const strings = /(["'`])(?:(?=(\\?))\2.)*?\1/g;
  const comments = /(\/\/.*$)/g;
  const numbers = /\b(\d+\.?\d*)\b/g;

  let result = line;
  const spans: { start: number; end: number; className: string }[] = [];

  let match;
  while ((match = strings.exec(line)) !== null) {
    spans.push({ start: match.index, end: match.index + match[0].length, className: "text-emerald-400" });
  }
  while ((match = comments.exec(line)) !== null) {
    spans.push({ start: match.index, end: match.index + match[0].length, className: "text-muted-foreground/60 italic" });
  }
  while ((match = keywords.exec(line)) !== null) {
    if (!spans.some(s => match!.index >= s.start && match!.index < s.end)) {
      spans.push({ start: match.index, end: match.index + match[0].length, className: "text-purple-400" });
    }
  }
  while ((match = numbers.exec(line)) !== null) {
    if (!spans.some(s => match!.index >= s.start && match!.index < s.end)) {
      spans.push({ start: match.index, end: match.index + match[0].length, className: "text-orange-400" });
    }
  }

  if (spans.length === 0) return <span>{line || " "}</span>;

  spans.sort((a, b) => a.start - b.start);
  const parts: JSX.Element[] = [];
  let lastIndex = 0;

  spans.forEach((span, i) => {
    if (span.start > lastIndex) {
      parts.push(<span key={`t-${i}`}>{line.slice(lastIndex, span.start)}</span>);
    }
    parts.push(
      <span key={`s-${i}`} className={span.className}>
        {line.slice(span.start, span.end)}
      </span>
    );
    lastIndex = span.end;
  });

  if (lastIndex < line.length) {
    parts.push(<span key="tail">{line.slice(lastIndex)}</span>);
  }

  return <>{parts}</>;
}

export function CodeEditor({
  openFiles,
  activeFileId,
  fileContents,
  onSelectFile,
  onCloseFile,
  onContentChange,
}: CodeEditorProps) {
  const activeFile = openFiles.find((f) => f.id === activeFileId);
  const content = activeFileId ? fileContents[activeFileId] || "" : "";
  const lines = content.split("\n");

  if (!activeFile) {
    return (
      <div className="h-full flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          <div className="text-4xl opacity-10">⚡</div>
          <p className="text-sm text-muted-foreground">Select a file to start editing</p>
          <div className="flex gap-4 text-xs text-muted-foreground/60">
            <span>⌘K — AI Agent</span>
            <span>⌘N — New File</span>
            <span>⌘S — Save</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Tabs */}
      <div className="flex items-center border-b border-border/50 bg-card/30 overflow-x-auto scrollbar-thin">
        {openFiles.map((file) => (
          <button
            key={file.id}
            onClick={() => onSelectFile(file)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 text-xs border-r border-border/30 shrink-0 transition-colors group",
              file.id === activeFileId
                ? "bg-background text-foreground border-b-2 border-b-primary"
                : "text-muted-foreground hover:bg-accent/30"
            )}
          >
            <Circle className={cn("h-2 w-2", file.id === activeFileId ? "text-primary" : "text-muted-foreground/40")} />
            <span>{file.name}</span>
            <X
              className="h-3 w-3 opacity-0 group-hover:opacity-100 hover:text-destructive transition-opacity"
              onClick={(e) => {
                e.stopPropagation();
                onCloseFile(file.id);
              }}
            />
          </button>
        ))}
      </div>

      {/* Editor */}
      <ScrollArea className="flex-1 scrollbar-thin">
        <div className="flex min-h-full">
          {/* Line numbers */}
          <div className="sticky left-0 bg-card/20 border-r border-border/30 px-3 py-3 select-none">
            {lines.map((_, i) => (
              <div key={i} className="text-[11px] leading-5 text-muted-foreground/40 text-right font-mono">
                {i + 1}
              </div>
            ))}
          </div>
          {/* Code content */}
          <div className="flex-1 p-3">
            <textarea
              value={content}
              onChange={(e) => onContentChange(activeFile.id, e.target.value)}
              className="w-full min-h-full bg-transparent text-[13px] leading-5 font-mono text-foreground/90 resize-none outline-none whitespace-pre tab-size-2"
              spellCheck={false}
            />
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
