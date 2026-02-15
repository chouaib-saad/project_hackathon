import { useState, useEffect, useCallback } from "react";
import { Settings2, Loader2, Shield, Save, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supabase } from "@/integrations/supabase/client";
import {
    AgentPermissions,
    DEFAULT_PERMISSIONS,
    permissionsToJson,
    jsonToPermissions,
} from "@/lib/agentPermissions";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface AgentPermissionsPanelProps {
    projectId: string;
}

export function AgentPermissionsPanel({ projectId }: AgentPermissionsPanelProps) {
    const { toast } = useToast();
    const [permissions, setPermissions] = useState<AgentPermissions>(DEFAULT_PERMISSIONS);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);

    const loadPermissions = useCallback(async () => {
        const { data } = await supabase
            .from("agent_permissions")
            .select("permissions")
            .eq("project_id", projectId)
            .single();

        if (data?.permissions) {
            setPermissions(jsonToPermissions(data.permissions as Record<string, any>));
        } else {
            setPermissions(DEFAULT_PERMISSIONS);
        }
        setLoading(false);
        setDirty(false);
    }, [projectId]);

    useEffect(() => {
        loadPermissions();
    }, [loadPermissions]);

    const update = <K extends keyof AgentPermissions>(key: K, value: AgentPermissions[K]) => {
        setPermissions((prev) => ({ ...prev, [key]: value }));
        setDirty(true);
    };

    const handleSave = async () => {
        setSaving(true);
        const json = permissionsToJson(permissions);

        const { error } = await supabase
            .from("agent_permissions")
            .upsert({
                project_id: projectId,
                permissions: json as any,
            }, { onConflict: "project_id" });

        if (error) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Permissions Saved", description: "Agent permissions have been updated." });
            setDirty(false);
        }
        setSaving(false);
    };

    const handleReset = () => {
        setPermissions(DEFAULT_PERMISSIONS);
        setDirty(true);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-8">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
            </div>
        );
    }

    const permissionItems = [
        { key: "canCreateFiles" as const, label: "Create Files", desc: "Allow agent to create new files", risk: "low" },
        { key: "canModifyFiles" as const, label: "Modify Files", desc: "Allow agent to edit file content", risk: "low" },
        { key: "canDeleteFiles" as const, label: "Delete Files", desc: "Allow agent to delete files", risk: "high" },
        { key: "canExecuteCode" as const, label: "Execute Code", desc: "Allow sandboxed code execution", risk: "high" },
        { key: "canAccessNetwork" as const, label: "Network Access", desc: "Allow outbound network requests", risk: "critical" },
        { key: "canReadSecrets" as const, label: "Read Secrets", desc: "Allow reading project secrets", risk: "high" },
        { key: "canModifySecrets" as const, label: "Modify Secrets", desc: "Allow creating/editing secrets", risk: "critical" },
    ];

    return (
        <div className="h-full flex flex-col">
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
                <div className="flex items-center gap-2">
                    <Settings2 className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Agent Permissions
                    </span>
                </div>
                <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={handleReset} title="Reset to defaults">
                        <RotateCcw className="h-3 w-3" />
                    </Button>
                    <Button
                        variant="ghost" size="icon"
                        className={cn("h-5 w-5", dirty && "text-primary")}
                        onClick={handleSave}
                        disabled={!dirty || saving}
                        title="Save"
                    >
                        {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                    </Button>
                </div>
            </div>

            <ScrollArea className="flex-1 scrollbar-thin">
                <div className="p-3 space-y-3">
                    {/* Toggle permissions */}
                    {permissionItems.map(({ key, label, desc, risk }) => (
                        <div key={key} className="flex items-center justify-between gap-3 rounded-md border border-border/30 px-2.5 py-2 hover:border-border/50 transition-colors">
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                    <Label className="text-[10px] font-medium cursor-pointer" htmlFor={key}>{label}</Label>
                                    <Badge variant="outline" className={cn("text-[8px] h-3 px-1", {
                                        "border-emerald-500/30 text-emerald-400": risk === "low",
                                        "border-orange-500/30 text-orange-400": risk === "high",
                                        "border-red-500/30 text-red-400": risk === "critical",
                                    })}>{risk}</Badge>
                                </div>
                                <p className="text-[9px] text-muted-foreground/60 mt-0.5">{desc}</p>
                            </div>
                            <Switch
                                id={key}
                                checked={permissions[key] as boolean}
                                onCheckedChange={(checked) => update(key, checked)}
                                className="shrink-0 scale-75"
                            />
                        </div>
                    ))}

                    {/* Max file size */}
                    <div className="rounded-md border border-border/30 px-2.5 py-2">
                        <Label className="text-[10px] font-medium">Max File Size (KB)</Label>
                        <Input
                            type="number"
                            value={Math.round(permissions.maxFileSizeBytes / 1024)}
                            onChange={(e) => update("maxFileSizeBytes", parseInt(e.target.value || "0") * 1024)}
                            className="bg-secondary/50 text-xs h-7 mt-1 w-24 font-mono"
                        />
                    </div>

                    {/* Blocked extensions */}
                    <div className="rounded-md border border-border/30 px-2.5 py-2">
                        <Label className="text-[10px] font-medium">Blocked Extensions</Label>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                            {permissions.blockedFileExtensions.map((ext) => (
                                <Badge key={ext} variant="outline" className="text-[8px] h-4 px-1.5 gap-1 text-destructive/70 border-destructive/20">
                                    .{ext}
                                    <button
                                        onClick={() =>
                                            update("blockedFileExtensions", permissions.blockedFileExtensions.filter((e) => e !== ext))
                                        }
                                        className="hover:text-destructive"
                                    >
                                        ×
                                    </button>
                                </Badge>
                            ))}
                        </div>
                    </div>
                </div>
            </ScrollArea>
        </div>
    );
}
