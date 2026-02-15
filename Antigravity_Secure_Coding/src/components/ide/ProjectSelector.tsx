import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, FolderOpen, Loader2, Shield, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import Lottie from "lottie-react";
import RotatingText from "@/components/ui/RotatingText";

interface Project {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

interface ProjectSelectorProps {
  onSelectProject: (project: Project) => void;
}

export function ProjectSelector({ onSelectProject }: ProjectSelectorProps) {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [showForm, setShowForm] = useState(false);

  // Edit/Delete state
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  // Lottie Data
  const [sadAnimation, setSadAnimation] = useState<any>(null);
  const [roboticsAnimation, setRoboticsAnimation] = useState<any>(null);

  useEffect(() => {
    // Fetch Lottie JSONs from public folder
    fetch("/SAD.json")
      .then((res) => res.json())
      .then((data) => setSadAnimation(data))
      .catch((err) => console.error("Failed to load SAD.json", err));

    fetch("/robotics curriculum.json")
      .then((res) => res.json())
      .then((data) => setRoboticsAnimation(data))
      .catch((err) => console.error("Failed to load robotics curriculum.json", err));
  }, []);

  useEffect(() => {
    if (!user) return;
    fetchProjects();
  }, [user]);

  const fetchProjects = () => {
    supabase
      .from("projects")
      .select("id, name, description, created_at")
      .eq("user_id", user?.id)
      .order("updated_at", { ascending: false })
      .then(({ data }) => {
        setProjects(data ?? []);
        setLoading(false);
      });
  };

  const handleCreate = async () => {
    if (!user || !newName.trim()) return;
    setCreating(true);
    const { data, error } = await supabase
      .from("projects")
      .insert({ name: newName.trim(), description: newDesc.trim() || null, user_id: user.id })
      .select("id, name, description, created_at")
      .single();
    if (data && !error) {
      onSelectProject(data);
    }
    setCreating(false);
  };

  const handleDelete = async (e: React.MouseEvent, projectId: string) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this project?")) return;

    const { error } = await supabase.from("projects").delete().eq("id", projectId);
    if (!error) {
      setProjects(projects.filter((p) => p.id !== projectId));
    }
  };

  const openEditDialog = (e: React.MouseEvent, project: Project) => {
    e.stopPropagation();
    setEditingProject(project);
    setEditName(project.name);
    setEditDesc(project.description || "");
    setIsEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    if (!editingProject || !editName.trim()) return;

    const { error } = await supabase
      .from("projects")
      .update({ name: editName.trim(), description: editDesc.trim() || null })
      .eq("id", editingProject.id);

    if (!error) {
      setProjects(projects.map(p => p.id === editingProject.id ? { ...p, name: editName, description: editDesc } : p));
      setIsEditDialogOpen(false);
      setEditingProject(null);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center p-8 overflow-y-auto">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 glow-primary">
              <Shield className="h-6 w-6 text-primary" />
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 glow-primary">
              <img src="/Google_Antigravity_icon.png" alt="Antigravity" className="h-8 w-8 object-contain" />
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-2">
            <h1 className="text-3xl font-bold text-gradient">Antigravity</h1>

            {projects.length >= 0 && (
              <div className="text-muted-foreground flex items-center gap-1.5 text-lg justify-center">
                <span>Keep Going,</span>
                <div className="px-2 py-0.5 bg-primary/10 text-primary rounded-lg overflow-hidden flex items-center h-8">
                  <RotatingText
                    texts={["Start Building", "Unleash Creativity", "Code the Future", "Build Secure Apps"]}
                    mainClassName="font-semibold"
                    staggerFrom="last"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "-120%" }}
                    staggerDuration={0.025}
                    transition={{ type: "spring", damping: 30, stiffness: 400 }}
                    rotationInterval={3000}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="h-48 w-full flex items-center justify-center">
            {projects.length === 0 && sadAnimation && (
              <Lottie
                animationData={sadAnimation}
                loop={true}
                className="h-full w-auto max-w-full object-contain"
              />
            )}
            {projects.length > 0 && roboticsAnimation && (
              <Lottie
                animationData={roboticsAnimation}
                loop={true}
                className="h-full w-auto max-w-full object-contain"
              />
            )}
          </div>

          <p className="text-sm text-muted-foreground">Select a project or create a new one</p>
        </div>

        <div className="grid gap-3 max-h-[300px] overflow-y-auto pr-1 scrollbar-thin">
          <AnimatePresence>
            {projects.map((p) => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <Card
                  className="cursor-pointer hover:border-primary/50 transition-colors glass-strong border-border/30 group relative"
                  onClick={() => onSelectProject(p)}
                >
                  <CardContent className="flex items-center gap-3 py-3 px-4">
                    <FolderOpen className="h-5 w-5 text-primary/70 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{p.name}</p>
                      {p.description && (
                        <p className="text-xs text-muted-foreground truncate">{p.description}</p>
                      )}
                    </div>
                    <span className="text-[10px] text-muted-foreground/60 shrink-0 mr-2">
                      {new Date(p.created_at).toLocaleDateString()}
                    </span>

                    <div onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-white hover:bg-white/10">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[160px] glass-strong border-white/10">
                          <DropdownMenuItem onClick={(e) => openEditDialog(e, p)} className="gap-2 cursor-pointer focus:bg-white/10 focus:text-white">
                            <Pencil className="h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={(e) => handleDelete(e, p.id)} className="gap-2 text-red-400 focus:text-red-300 focus:bg-red-500/10 cursor-pointer">
                            <Trash2 className="h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {showForm ? (
          <Card className="glass-strong border-border/30">
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">New Project</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 px-4 pb-4">
              <Input
                placeholder="Project name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="bg-secondary/50 text-sm"
                autoFocus
              />
              <Input
                placeholder="Description (optional)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="bg-secondary/50 text-sm"
              />
              <div className="flex gap-2">
                <Button onClick={handleCreate} disabled={!newName.trim() || creating} size="sm" className="text-white">
                  {creating && <Loader2 className="mr-1 h-3 w-3 animate-spin" />}
                  Create
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <Button variant="outline" className="w-full text-white hover:text-white hover:bg-white/10" onClick={() => setShowForm(true)}>
            <Plus className="mr-2 h-4 w-4" /> New Project
          </Button>
        )}
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="glass-strong border-white/10 text-white sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label htmlFor="name" className="text-sm font-medium">Name</label>
              <Input id="name" value={editName} onChange={(e) => setEditName(e.target.value)} className="bg-white/5 border-white/10" />
            </div>
            <div className="grid gap-2">
              <label htmlFor="desc" className="text-sm font-medium">Description</label>
              <Input id="desc" value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="bg-white/5 border-white/10" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsEditDialogOpen(false)} className="hover:bg-white/10 hover:text-white">Cancel</Button>
            <Button onClick={handleUpdate} className="bg-primary hover:bg-primary/90 text-white">Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
