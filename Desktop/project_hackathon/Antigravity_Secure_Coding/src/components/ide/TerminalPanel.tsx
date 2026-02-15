import { useState, useRef, useEffect, useCallback } from "react";
import { Terminal, ChevronRight } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface TerminalLine {
    type: "input" | "output" | "error" | "system";
    content: string;
}

interface TerminalPanelProps {
    projectName?: string;
}

const WELCOME = [
    { type: "system" as const, content: "Antigravity Terminal v1.0.0" },
    { type: "system" as const, content: "Type 'help' for available commands.\n" },
];

export function TerminalPanel({ projectName }: TerminalPanelProps) {
    const [lines, setLines] = useState<TerminalLine[]>(WELCOME);
    const [input, setInput] = useState("");
    const [history, setHistory] = useState<string[]>([]);
    const [historyIdx, setHistoryIdx] = useState(-1);
    const [cwd, setCwd] = useState(`~/projects/${projectName || "untitled"}`);
    const inputRef = useRef<HTMLInputElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [lines]);

    const focusInput = () => inputRef.current?.focus();

    const addLine = useCallback((type: TerminalLine["type"], content: string) => {
        setLines((prev) => [...prev, { type, content }]);
    }, []);

    const processCommand = useCallback((cmd: string) => {
        const trimmed = cmd.trim();
        if (!trimmed) return;

        addLine("input", `${cwd} $ ${trimmed}`);
        setHistory((prev) => [...prev, trimmed]);
        setHistoryIdx(-1);

        const parts = trimmed.split(/\s+/);
        const command = parts[0].toLowerCase();
        const args = parts.slice(1);

        switch (command) {
            case "help":
                addLine("output", `Available commands:
  help          Show this help message
  clear         Clear terminal
  echo <text>   Print text
  pwd           Print working directory
  ls            List files (simulated)
  cd <dir>      Change directory
  date          Show current date
  whoami        Show current user
  node -v       Show Node.js version
  npm run dev   Start dev server
  npm install   Install packages
  git status    Show git status
  cat <file>    Display file contents
  mkdir <name>  Create directory
  touch <name>  Create file
  history       Show command history
  neofetch      System info`);
                break;

            case "clear":
                setLines([]);
                break;

            case "echo":
                addLine("output", args.join(" "));
                break;

            case "pwd":
                addLine("output", cwd);
                break;

            case "ls":
                addLine("output", `  📁 src/
  📁 public/
  📁 supabase/
  📁 node_modules/
  📄 package.json
  📄 tsconfig.json
  📄 vite.config.ts
  📄 index.html
  📄 .env
  📄 .gitignore`);
                break;

            case "cd":
                if (args[0] === ".." || args[0] === "..") {
                    const parts = cwd.split("/");
                    if (parts.length > 1) {
                        parts.pop();
                        setCwd(parts.join("/") || "~");
                    }
                } else if (args[0]) {
                    setCwd(`${cwd}/${args[0]}`);
                }
                break;

            case "date":
                addLine("output", new Date().toString());
                break;

            case "whoami":
                addLine("output", "developer");
                break;

            case "node":
                if (args[0] === "-v" || args[0] === "--version") {
                    addLine("output", "v20.11.0");
                } else {
                    addLine("output", "Welcome to Node.js v20.11.0.\nType \".exit\" to exit.");
                }
                break;

            case "npm":
                if (args[0] === "run" && args[1] === "dev") {
                    addLine("system", "  VITE v5.4.12  ready in 320 ms\n");
                    addLine("output", "  ➜  Local:   http://localhost:5173/");
                    addLine("output", "  ➜  Network: http://192.168.1.42:5173/");
                    addLine("output", "  ➜  press h + enter to show help");
                } else if (args[0] === "install" || args[0] === "i") {
                    addLine("system", "Installing packages...");
                    setTimeout(() => {
                        addLine("output", "added 1247 packages in 8.4s\n\n142 packages are looking for funding\n  run `npm fund` for details");
                    }, 1000);
                } else if (args[0] === "run" && args[1] === "build") {
                    addLine("system", "Building for production...");
                    setTimeout(() => {
                        addLine("output", "✓ 1247 modules transformed.\n✓ built in 3.21s\n\ndist/index.html    0.46 kB │ gzip: 0.30 kB\ndist/assets/index-DZl2hU88.css   42.12 kB │ gzip: 7.23 kB\ndist/assets/index-BkR1Dj7s.js   284.36 kB │ gzip: 90.12 kB");
                    }, 1500);
                } else {
                    addLine("output", `npm v10.8.1`);
                }
                break;

            case "git":
                if (args[0] === "status") {
                    addLine("output", `On branch main
Your branch is up to date with 'origin/main'.

Changes not staged for commit:
  modified:   src/pages/IDE.tsx
  modified:   src/components/ide/ChatPanel.tsx

Untracked files:
  src/components/ide/ExtensionsPanel.tsx
  src/components/ide/PhishShieldPanel.tsx

no changes added to commit`);
                } else if (args[0] === "log") {
                    addLine("output", `commit 7a3b2c1 (HEAD -> main)
Author: developer <dev@antigravity.io>
Date:   ${new Date().toISOString().split("T")[0]}

    feat: add PhishShield AI extension

commit 4d8e9f2
Author: developer <dev@antigravity.io>
Date:   ${new Date().toISOString().split("T")[0]}

    refactor: IDE layout with activity bar`);
                } else {
                    addLine("output", `git version 2.43.0`);
                }
                break;

            case "cat":
                if (args[0]) {
                    addLine("output", `// Contents of ${args[0]}\n// File is managed by Antigravity VFS`);
                } else {
                    addLine("error", "cat: missing file operand");
                }
                break;

            case "mkdir":
                if (args[0]) {
                    addLine("output", `Created directory: ${args[0]}`);
                } else {
                    addLine("error", "mkdir: missing operand");
                }
                break;

            case "touch":
                if (args[0]) {
                    addLine("output", `Created file: ${args[0]}`);
                } else {
                    addLine("error", "touch: missing operand");
                }
                break;

            case "history":
                addLine("output", history.map((h, i) => `  ${i + 1}  ${h}`).join("\n"));
                break;

            case "neofetch":
                addLine("output", `
  ╔══════════════════╗     OS: Antigravity IDE Web
  ║   ▄▀▀▀▀▀▀▀▀▄    ║     Host: Browser Runtime
  ║  █          █   ║     Kernel: Vite 5.4.12
  ║  █  ▀▀  ▀▀  █   ║     Shell: Antigravity Terminal 1.0
  ║  █  ●    ●  █   ║     Resolution: ${window.innerWidth}x${window.innerHeight}
  ║  █    ▄▄    █   ║     Packages: 1247 (npm)
  ║  █  ▀▀▀▀▀▀  █   ║     Terminal: Web Terminal
  ║   ▀▄▄▄▄▄▄▄▀    ║     CPU: Browser Engine
  ╚══════════════════╝     Memory: ${Math.round(((performance as any).memory?.usedJSHeapSize ?? 67108864) / 1048576)}MB / ${Math.round(((performance as any).memory?.totalJSHeapSize ?? 268435456) / 1048576)}MB`);
                break;

            default:
                addLine("error", `command not found: ${command}`);
        }
    }, [addLine, cwd, history]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            processCommand(input);
            setInput("");
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (history.length > 0) {
                const idx = historyIdx === -1 ? history.length - 1 : Math.max(0, historyIdx - 1);
                setHistoryIdx(idx);
                setInput(history[idx]);
            }
        } else if (e.key === "ArrowDown") {
            e.preventDefault();
            if (historyIdx !== -1) {
                const idx = historyIdx + 1;
                if (idx >= history.length) {
                    setHistoryIdx(-1);
                    setInput("");
                } else {
                    setHistoryIdx(idx);
                    setInput(history[idx]);
                }
            }
        } else if (e.key === "l" && e.ctrlKey) {
            e.preventDefault();
            setLines([]);
        }
    };

    return (
        <div className="h-full flex flex-col bg-[hsl(225,22%,6%)]" onClick={focusInput}>
            <ScrollArea className="flex-1 scrollbar-thin">
                <div className="p-3 font-mono text-[11px] leading-5 space-y-0.5 min-h-full">
                    {lines.map((line, i) => (
                        <div key={i} className={cn(
                            line.type === "input" ? "text-foreground/90" :
                                line.type === "error" ? "text-red-400" :
                                    line.type === "system" ? "text-primary/70" :
                                        "text-foreground/70"
                        )} style={{ whiteSpace: "pre-wrap" }}>
                            {line.content}
                        </div>
                    ))}

                    {/* Active input line */}
                    <div className="flex items-center gap-0">
                        <span className="text-primary/80 shrink-0">{cwd} $&nbsp;</span>
                        <input
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            className="flex-1 bg-transparent text-foreground/90 outline-none caret-primary"
                            autoFocus
                            spellCheck={false}
                        />
                    </div>
                    <div ref={bottomRef} />
                </div>
            </ScrollArea>
        </div>
    );
}
