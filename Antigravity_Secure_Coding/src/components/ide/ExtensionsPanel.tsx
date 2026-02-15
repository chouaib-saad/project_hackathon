import { useState } from "react";
import { Download, Trash2, Check, Loader2, Puzzle, Shield, Bug, Zap, Palette, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

export interface Extension {
    id: string;
    name: string;
    description: string;
    author: string;
    version: string;
    icon: React.ReactNode;
    logoUrl?: string;
    category: "security" | "productivity" | "themes" | "debug";
    installed: boolean;
    active: boolean;
    featured?: boolean;
}

const DEFAULT_EXTENSIONS: Extension[] = [
    {
        id: "phishshield-ai",
        name: "PhishShield AI",
        description: "Real-time AI-powered threat detection. Monitors code for exposed secrets, API key leaks, injection vulnerabilities, and phishing patterns. Alerts instantly with actionable fixes.",
        author: "Antigravity Security",
        version: "2.4.1",
        icon: <Shield className="h-5 w-5" />,
        logoUrl: "/Untitled-2.jpg",
        category: "security",
        installed: true,
        active: true,
        featured: true,
    },
    {
        id: "code-guardian",
        name: "Code Guardian",
        description: "Static analysis engine that catches bugs, code smells, and anti-patterns before they reach production.",
        author: "DevSecOps Lab",
        version: "1.8.0",
        icon: <Bug className="h-5 w-5" />,
        category: "debug",
        installed: false,
        active: false,
    },
    {
        id: "turbo-lint",
        name: "Turbo Lint",
        description: "Blazing-fast linter with auto-fix support for TypeScript, JavaScript, Python, and Go.",
        author: "Turbo Tools",
        version: "3.1.2",
        icon: <Zap className="h-5 w-5" />,
        category: "productivity",
        installed: false,
        active: false,
    },
    {
        id: "aurora-theme",
        name: "Aurora Dark Pro",
        description: "Premium dark theme with optimized contrast, vivid syntax colors, and reduced eye strain for long coding sessions.",
        author: "Theme Studio",
        version: "1.0.5",
        icon: <Palette className="h-5 w-5" />,
        category: "themes",
        installed: false,
        active: false,
    },
];

interface ExtensionsPanelProps {
    extensions: Extension[];
    onToggleExtension: (id: string) => void;
    onInstallExtension: (id: string) => void;
    onRemoveExtension: (id: string) => void;
}

export function ExtensionsPanel({ extensions, onToggleExtension, onInstallExtension, onRemoveExtension }: ExtensionsPanelProps) {
    const [search, setSearch] = useState("");
    const [installingId, setInstallingId] = useState<string | null>(null);
    const [removingId, setRemovingId] = useState<string | null>(null);

    const filtered = extensions.filter((ext) =>
        ext.name.toLowerCase().includes(search.toLowerCase()) ||
        ext.description.toLowerCase().includes(search.toLowerCase())
    );

    const installed = filtered.filter((e) => e.installed);
    const available = filtered.filter((e) => !e.installed);

    const handleInstall = async (id: string) => {
        setInstallingId(id);
        // Simulate install animation
        await new Promise((r) => setTimeout(r, 1500));
        onInstallExtension(id);
        setInstallingId(null);
    };

    const handleRemove = async (id: string) => {
        setRemovingId(id);
        await new Promise((r) => setTimeout(r, 800));
        onRemoveExtension(id);
        setRemovingId(null);
    };

    return (
        <div className="h-full flex flex-col bg-sidebar">
            <div className="px-3 py-2 border-b border-sidebar-border">
                <div className="flex items-center gap-2 mb-2">
                    <Puzzle className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Extensions
                    </span>
                    <Badge variant="outline" className="text-[8px] h-3.5 px-1 ml-auto">
                        {extensions.filter((e) => e.installed).length} installed
                    </Badge>
                </div>
                <div className="relative">
                    <Search className="absolute left-2 top-1.5 h-3 w-3 text-muted-foreground/50" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search extensions..."
                        className="h-6 pl-7 text-[10px] bg-background/50 border-border/30"
                    />
                </div>
            </div>

            <ScrollArea className="flex-1 scrollbar-thin">
                <div className="p-2 space-y-3">
                    {/* Installed Section */}
                    {installed.length > 0 && (
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/60 px-1">
                                Installed
                            </span>
                            <div className="mt-1 space-y-1">
                                <AnimatePresence>
                                    {installed.map((ext) => (
                                        <ExtensionCard
                                            key={ext.id}
                                            ext={ext}
                                            isInstalling={installingId === ext.id}
                                            isRemoving={removingId === ext.id}
                                            onToggle={() => onToggleExtension(ext.id)}
                                            onInstall={() => handleInstall(ext.id)}
                                            onRemove={() => handleRemove(ext.id)}
                                        />
                                    ))}
                                </AnimatePresence>
                            </div>
                        </div>
                    )}

                    {/* Available Section */}
                    {available.length > 0 && (
                        <div>
                            <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/60 px-1">
                                Marketplace
                            </span>
                            <div className="mt-1 space-y-1">
                                <AnimatePresence>
                                    {available.map((ext) => (
                                        <ExtensionCard
                                            key={ext.id}
                                            ext={ext}
                                            isInstalling={installingId === ext.id}
                                            isRemoving={removingId === ext.id}
                                            onToggle={() => onToggleExtension(ext.id)}
                                            onInstall={() => handleInstall(ext.id)}
                                            onRemove={() => handleRemove(ext.id)}
                                        />
                                    ))}
                                </AnimatePresence>
                            </div>
                        </div>
                    )}
                </div>
            </ScrollArea>
        </div>
    );
}

function ExtensionCard({
    ext,
    isInstalling,
    isRemoving,
    onToggle,
    onInstall,
    onRemove,
}: {
    ext: Extension;
    isInstalling: boolean;
    isRemoving: boolean;
    onToggle: () => void;
    onInstall: () => void;
    onRemove: () => void;
}) {
    const categoryColors: Record<string, string> = {
        security: "border-emerald-500/30 text-emerald-400",
        productivity: "border-blue-500/30 text-blue-400",
        themes: "border-purple-500/30 text-purple-400",
        debug: "border-orange-500/30 text-orange-400",
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isRemoving ? 0 : 1, y: isRemoving ? -20 : 0, scale: isRemoving ? 0.95 : 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            transition={{ duration: 0.3 }}
            className={cn(
                "rounded-lg border p-2.5 transition-all duration-200",
                ext.featured && ext.installed
                    ? "border-primary/30 bg-primary/5"
                    : "border-border/30 hover:border-border/50 bg-background/30"
            )}
        >
            <div className="flex items-start gap-2.5">
                {/* Extension Icon */}
                <div className={cn(
                    "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 overflow-hidden",
                    ext.installed && ext.active ? "bg-primary/15" : "bg-secondary/50"
                )}>
                    {ext.logoUrl ? (
                        <img src={ext.logoUrl} alt={ext.name} className="h-8 w-8 object-cover rounded-lg" />
                    ) : (
                        <div className={cn(ext.installed && ext.active ? "text-primary" : "text-muted-foreground")}>
                            {ext.icon}
                        </div>
                    )}
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-foreground truncate">{ext.name}</span>
                        <Badge variant="outline" className={cn("text-[7px] h-3 px-1", categoryColors[ext.category])}>
                            {ext.category}
                        </Badge>
                    </div>
                    <p className="text-[9px] text-muted-foreground/70 mt-0.5 line-clamp-2 leading-relaxed">
                        {ext.description}
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                        <span className="text-[8px] text-muted-foreground/50">
                            {ext.author} · v{ext.version}
                        </span>

                        {ext.installed ? (
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className={cn(
                                        "h-5 px-2 text-[9px] gap-1",
                                        ext.active ? "text-primary" : "text-muted-foreground"
                                    )}
                                    onClick={onToggle}
                                >
                                    {ext.active ? (
                                        <>
                                            <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                                            Active
                                        </>
                                    ) : (
                                        "Enable"
                                    )}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-5 w-5 text-muted-foreground/50 hover:text-destructive"
                                    onClick={onRemove}
                                    disabled={isRemoving}
                                >
                                    {isRemoving ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                        <Trash2 className="h-3 w-3" />
                                    )}
                                </Button>
                            </div>
                        ) : (
                            <Button
                                variant="outline"
                                size="sm"
                                className="h-5 px-2 text-[9px] gap-1 border-primary/30 text-primary hover:bg-primary/10"
                                onClick={onInstall}
                                disabled={isInstalling}
                            >
                                {isInstalling ? (
                                    <>
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                        Installing...
                                    </>
                                ) : (
                                    <>
                                        <Download className="h-3 w-3" />
                                        Install
                                    </>
                                )}
                            </Button>
                        )}
                    </div>

                    {/* Install progress bar */}
                    {isInstalling && (
                        <motion.div
                            className="mt-1.5 h-1 rounded-full bg-secondary overflow-hidden"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                        >
                            <motion.div
                                className="h-full bg-gradient-to-r from-primary to-emerald-300 rounded-full"
                                initial={{ width: "0%" }}
                                animate={{ width: "100%" }}
                                transition={{ duration: 1.4, ease: "easeInOut" }}
                            />
                        </motion.div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

export { DEFAULT_EXTENSIONS };
