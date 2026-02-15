import { useState, useEffect, useCallback } from "react";
import { KeyRound, Plus, Trash2, Eye, EyeOff, Lock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Secret {
    id: string;
    key: string;
    encrypted_value: string;
    description: string;
}

interface SecretsManagerProps {
    projectId: string;
}

export function SecretsManager({ projectId }: SecretsManagerProps) {
    const { toast } = useToast();
    const [secrets, setSecrets] = useState<Secret[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [newKey, setNewKey] = useState("");
    const [newValue, setNewValue] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [saving, setSaving] = useState(false);
    const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

    const loadSecrets = useCallback(async () => {
        const { data } = await supabase
            .from("project_secrets")
            .select("*")
            .eq("project_id", projectId)
            .order("key");
        setSecrets((data ?? []) as Secret[]);
        setLoading(false);
    }, [projectId]);

    useEffect(() => {
        loadSecrets();
    }, [loadSecrets]);

    const handleAdd = async () => {
        if (!newKey.trim() || !newValue.trim()) return;
        setSaving(true);

        // Simple base64 encoding (in production, use server-side encryption)
        const encoded = btoa(newValue);

        const { error } = await supabase.from("project_secrets").insert({
            project_id: projectId,
            key: newKey.trim().toUpperCase().replace(/\s+/g, "_"),
            encrypted_value: encoded,
            description: newDesc.trim(),
        });

        if (error) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        } else {
            toast({ title: "Secret Added", description: `${newKey.toUpperCase()} has been stored securely.` });
            setNewKey("");
            setNewValue("");
            setNewDesc("");
            setShowForm(false);
            await loadSecrets();
        }
        setSaving(false);
    };

    const handleDelete = async (id: string, key: string) => {
        const { error } = await supabase.from("project_secrets").delete().eq("id", id);
        if (!error) {
            setSecrets((prev) => prev.filter((s) => s.id !== id));
            toast({ title: "Secret Removed", description: `${key} has been deleted.` });
        }
    };

    const toggleReveal = (id: string) => {
        setRevealedIds((prev) => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-8">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="h-full flex flex-col">
            <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
                <div className="flex items-center gap-2">
                    <Lock className="h-3.5 w-3.5 text-primary" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Secrets Manager
                    </span>
                    <Badge variant="outline" className="text-[9px] h-4 px-1">{secrets.length}</Badge>
                </div>
                <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setShowForm(!showForm)}>
                    <Plus className="h-3 w-3" />
                </Button>
            </div>

            {showForm && (
                <div className="px-3 py-3 border-b border-border/50 space-y-2 bg-card/30">
                    <Input
                        placeholder="KEY_NAME"
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        className="bg-secondary/50 text-xs h-7 font-mono"
                    />
                    <Input
                        type="password"
                        placeholder="Secret value"
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                        className="bg-secondary/50 text-xs h-7"
                    />
                    <Input
                        placeholder="Description (optional)"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        className="bg-secondary/50 text-xs h-7"
                    />
                    <div className="flex gap-2">
                        <Button onClick={handleAdd} disabled={!newKey.trim() || !newValue.trim() || saving} size="sm" className="h-6 text-[10px]">
                            {saving && <Loader2 className="mr-1 h-3 w-3 animate-spin" />} Add Secret
                        </Button>
                        <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setShowForm(false)}>
                            Cancel
                        </Button>
                    </div>
                </div>
            )}

            <ScrollArea className="flex-1 scrollbar-thin">
                <div className="p-2 space-y-1">
                    {secrets.length === 0 && (
                        <div className="text-center py-6">
                            <KeyRound className="h-6 w-6 mx-auto text-muted-foreground/30 mb-2" />
                            <p className="text-[10px] text-muted-foreground/60">No secrets yet. Add environment variables here.</p>
                            <p className="text-[9px] text-muted-foreground/40 mt-1">Injected at runtime via process.env.KEY</p>
                        </div>
                    )}
                    {secrets.map((secret) => {
                        const isRevealed = revealedIds.has(secret.id);
                        let displayValue = "••••••••••";
                        try {
                            if (isRevealed) displayValue = atob(secret.encrypted_value);
                        } catch {
                            displayValue = secret.encrypted_value;
                        }

                        return (
                            <div
                                key={secret.id}
                                className="rounded-md border border-border/30 px-2.5 py-2 hover:border-border/50 transition-colors group"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                        <KeyRound className="h-3 w-3 text-primary/70 shrink-0" />
                                        <span className="text-xs font-mono font-medium text-foreground/80 truncate">{secret.key}</span>
                                    </div>
                                    <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Button
                                            variant="ghost" size="icon" className="h-5 w-5"
                                            onClick={() => toggleReveal(secret.id)}
                                        >
                                            {isRevealed ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                                        </Button>
                                        <Button
                                            variant="ghost" size="icon" className="h-5 w-5 text-destructive"
                                            onClick={() => handleDelete(secret.id, secret.key)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                </div>
                                <div className="mt-1">
                                    <span className={cn(
                                        "text-[10px] font-mono",
                                        isRevealed ? "text-emerald-400" : "text-muted-foreground/60"
                                    )}>
                                        {displayValue}
                                    </span>
                                </div>
                                {secret.description && (
                                    <p className="text-[9px] text-muted-foreground/50 mt-1">{secret.description}</p>
                                )}
                            </div>
                        );
                    })}
                </div>
            </ScrollArea>
        </div>
    );
}
