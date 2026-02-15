import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
    DialogFooter
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { useSettings, AIPersona, getSystemPrompt } from "@/lib/settings";
import { useAuth } from "@/hooks/useAuth";
import { User, Cpu, Sparkles, Paintbrush, Code2, BookOpen, UserCog } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { motion } from "framer-motion";

export function SettingsDialog() {
    const { isOpen, setIsOpen, profile, updateProfile, aiPreferences, updateAIPreferences } = useSettings();
    const { user } = useAuth();
    const { t } = useI18n();

    const personas: { id: AIPersona; label: string; icon: any; desc: string }[] = [
        { id: "designer", label: "Pro Designer", icon: Paintbrush, desc: "Aesthetics, Tailwind, Motion" },
        { id: "engineer", label: "Senior Engineer", icon: Code2, desc: "Clean Code, TypeScript, Robustness" },
        { id: "researcher", label: "Deep Search", icon: BookOpen, desc: "Comprehensive, Academic, Thorough" },
        { id: "custom", label: "Custom", icon: UserCog, desc: "Define your own agent behavior" },
    ];

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="dark max-w-2xl bg-black/90 backdrop-blur-2xl border-white/10 shadow-[0_0_50px_-12px_rgba(0,0,0,0.5)] text-white sm:rounded-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold flex items-center gap-2 text-white">
                        <SettingsIcon className="h-5 w-5 text-primary" />
                        Settings
                    </DialogTitle>
                    <DialogDescription className="text-white/60">
                        Customize your profile and AI agent preferences.
                    </DialogDescription>
                </DialogHeader>

                <Tabs defaultValue="ai" className="w-full mt-4">
                    <TabsList className="grid w-full grid-cols-2 bg-white/5 border border-white/5 p-1">
                        <TabsTrigger value="profile" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary text-white/60">Profile</TabsTrigger>
                        <TabsTrigger value="ai" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary text-white/60">AI Agent</TabsTrigger>
                    </TabsList>

                    {/* PROFILE TAB */}
                    <TabsContent value="profile" className="space-y-6 py-4">
                        <div className="flex items-center gap-4">
                            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-primary/20 to-secondary flex items-center justify-center border-2 border-primary/20">
                                <span className="text-3xl font-bold text-primary">
                                    {profile.displayName?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase()}
                                </span>
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-medium text-lg text-white">{user?.email}</h3>
                                <p className="text-sm text-white/50">Managed via Supabase Auth</p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label className="text-white/80">Display Name</Label>
                            <Input
                                value={profile.displayName}
                                onChange={(e) => updateProfile({ displayName: e.target.value })}
                                placeholder="How should we call you?"
                                className="bg-white/5 border-white/10 text-white placeholder:text-white/30 focus:border-primary/50"
                            />
                        </div>

                        <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-yellow-500 text-sm">
                            Note: Profile updates are currently local-only for this session.
                        </div>
                    </TabsContent>

                    {/* AI AGENT TAB */}
                    <TabsContent value="ai" className="space-y-6 py-4">

                        <div className="space-y-3">
                            <Label className="text-base font-medium text-white/90">Agent Persona</Label>
                            <div className="grid grid-cols-2 gap-3">
                                {personas.map((p) => {
                                    const Icon = p.icon;
                                    const isSelected = aiPreferences.persona === p.id;
                                    return (
                                        <button
                                            key={p.id}
                                            onClick={() => updateAIPreferences({ persona: p.id })}
                                            className={cn(
                                                "flex items-start gap-3 p-3 rounded-xl border transition-all text-left relative overflow-hidden group",
                                                isSelected
                                                    ? "bg-primary/20 border-primary/50 ring-1 ring-primary/20"
                                                    : "bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20"
                                            )}
                                        >
                                            <div className={cn("p-2 rounded-lg shrink-0 transition-colors", isSelected ? "bg-primary text-white" : "bg-black/40 text-white/70 group-hover:text-white")}>
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <div className="z-10">
                                                <div className={cn("font-medium text-sm transition-colors", isSelected ? "text-primary-foreground" : "text-white/90")}>{p.label}</div>
                                                <div className="text-[10px] text-white/50 leading-tight mt-0.5">{p.desc}</div>
                                            </div>
                                            {isSelected && <motion.div layoutId="persona-glow" className="absolute inset-0 bg-primary/10 z-0" />}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <Label className="text-base font-medium text-white/90">Response Style</Label>
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { id: "concise", label: "Concise" },
                                    { id: "detailed", label: "Detailed" },
                                    { id: "step-by-step", label: "Step-by-Step" },
                                    { id: "iconic", label: "Use Icons & Animations" },
                                ].map((style) => {
                                    const isSelected = aiPreferences.responseStyle.includes(style.id as any);
                                    return (
                                        <button
                                            key={style.id}
                                            onClick={() => {
                                                const current = aiPreferences.responseStyle;
                                                const next = isSelected
                                                    ? current.filter(s => s !== style.id)
                                                    : [...current, style.id as any];
                                                updateAIPreferences({ responseStyle: next });
                                            }}
                                            className={cn(
                                                "px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                                                isSelected
                                                    ? "bg-primary text-white border-primary shadow-lg shadow-primary/20"
                                                    : "bg-white/5 text-white/60 border-white/10 hover:bg-white/10 hover:text-white"
                                            )}
                                        >
                                            {style.label}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <div className="flex justify-between items-center">
                                <Label className="text-white/80">System Instructions (Preview)</Label>
                                <span className="text-xs text-white/40">Auto-generated from selections</span>
                            </div>
                            <Textarea
                                value={aiPreferences.customInstructions || getSystemPrompt(aiPreferences)}
                                onChange={(e) => updateAIPreferences({ customInstructions: e.target.value })}
                                className="h-32 font-mono text-xs bg-black/40 border-white/10 text-white/80 resize-none focus:border-primary/50"
                                placeholder="Refine the system prompt manually here..."
                            />
                            <p className="text-[10px] text-white/40">
                                Tip: You can manually edit this prompt to fine-tune the agent's behavior. Clearing it will revert to the generated prompt.
                            </p>
                        </div>

                    </TabsContent>
                </Tabs>

                <DialogFooter className="mt-4 pt-4 border-t border-white/10">
                    <Button variant="ghost" onClick={() => setIsOpen(false)} className="text-white/60 hover:text-white hover:bg-white/10">Close</Button>
                    <Button onClick={() => setIsOpen(false)} className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

function SettingsIcon({ className }: { className?: string }) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.1a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}
