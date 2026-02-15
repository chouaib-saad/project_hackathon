import { useState, useRef, useEffect, useCallback } from "react";
import { ChevronRight, ChevronDown, File, Folder, FolderOpen, Plus, FilePlus, Trash2, Pencil, MoreHorizontal, FileCode, FileJson, FileImage, FileType, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export interface FileNode {
  id: string;
  name: string;
  path: string;
  isFolder: boolean;
  language?: string;
  children?: FileNode[];
}

interface FileExplorerProps {
  files: FileNode[];
  activeFileId: string | null;
  onSelectFile: (file: FileNode) => void;
  onCreateFile?: (parentPath: string, isFolder: boolean) => void;
  onRenameFile?: (fileId: string, newName: string) => void;
  onDeleteFile?: (fileId: string) => void;
  onMoveFile?: (fileId: string, newParentId: string | null) => void;
}

function FileTreeItem({
  node,
  depth,
  activeFileId,
  onSelectFile,
  onRenameFile,
  onDeleteFile,
  onCreateFile,
  onMoveFile,
}: {
  node: FileNode;
  depth: number;
  activeFileId: string | null;
  onSelectFile: (file: FileNode) => void;
  onRenameFile?: (fileId: string, newName: string) => void;
  onDeleteFile?: (fileId: string) => void;
  onCreateFile?: (parentPath: string, isFolder: boolean) => void;
  onMoveFile?: (fileId: string, newParentId: string | null) => void;
}) {
  const [expanded, setExpanded] = useState(depth < 2);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(node.name);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const renameRef = useRef<HTMLInputElement>(null);
  const isActive = node.id === activeFileId;

  useEffect(() => {
    if (isRenaming && renameRef.current) {
      renameRef.current.focus();
      renameRef.current.select();
    }
  }, [isRenaming]);

  const handleRenameSubmit = useCallback(() => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== node.name) {
      onRenameFile?.(node.id, trimmed);
    }
    setIsRenaming(false);
  }, [renameValue, node.id, node.name, onRenameFile]);

  const handleRenameKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleRenameSubmit();
    } else if (e.key === "Escape") {
      setRenameValue(node.name);
      setIsRenaming(false);
    }
  }, [handleRenameSubmit, node.name]);

  const getFileIcon = (name: string) => {
    const ext = name.split(".").pop()?.toLowerCase();
    switch (ext) {
      case "ts": case "tsx": return <FileCode className="h-3.5 w-3.5 text-blue-400" />;
      case "js": case "jsx": return <FileCode className="h-3.5 w-3.5 text-yellow-400" />;
      case "html": return <FileCode className="h-3.5 w-3.5 text-orange-500" />;
      case "css": case "scss": return <FileCode className="h-3.5 w-3.5 text-sky-400" />;
      case "json": return <FileJson className="h-3.5 w-3.5 text-yellow-200" />;
      case "md": return <FileText className="h-3.5 w-3.5 text-slate-300" />;
      case "py": return <FileCode className="h-3.5 w-3.5 text-emerald-400" />;
      case "sql": return <FileType className="h-3.5 w-3.5 text-cyan-400" />;
      case "png": case "jpg": case "jpeg": case "svg": case "gif": return <FileImage className="h-3.5 w-3.5 text-purple-400" />;
      default: return <File className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData("fileId", node.id);
    e.stopPropagation();
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (node.isFolder) {
      e.preventDefault(); // Allow drop
      e.currentTarget.classList.add("bg-primary/10");
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove("bg-primary/10");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.classList.remove("bg-primary/10");
    const fileId = e.dataTransfer.getData("fileId");
    if (fileId && fileId !== node.id && onMoveFile) {
      onMoveFile(fileId, node.isFolder ? node.id : null); // If dropped on file, do nothing or move to parent? stick to folder drop
    }
  };

  const nameDisplay = isRenaming ? (
    <input
      ref={renameRef}
      value={renameValue}
      onChange={(e) => setRenameValue(e.target.value)}
      onBlur={handleRenameSubmit}
      onKeyDown={handleRenameKeyDown}
      className="bg-secondary/80 border border-primary/50 rounded px-1 py-0 text-xs outline-none w-full max-w-[140px]"
      onClick={(e) => e.stopPropagation()}
    />
  ) : (
    <span className="truncate">{node.name}</span>
  );

  const contextMenuItems = (
    <ContextMenuContent className="glass-strong min-w-[160px]">
      <ContextMenuItem onClick={() => { setRenameValue(node.name); setIsRenaming(true); }} className="text-xs gap-2">
        <Pencil className="h-3 w-3" /> Rename
      </ContextMenuItem>
      <ContextMenuItem onClick={() => setShowDeleteDialog(true)} className="text-xs gap-2 text-destructive focus:text-destructive">
        <Trash2 className="h-3 w-3" /> Delete
      </ContextMenuItem>
      {node.isFolder && (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem onClick={() => onCreateFile?.(node.path, false)} className="text-xs gap-2">
            <FilePlus className="h-3 w-3" /> New File
          </ContextMenuItem>
          <ContextMenuItem onClick={() => onCreateFile?.(node.path, true)} className="text-xs gap-2">
            <Plus className="h-3 w-3" /> New Folder
          </ContextMenuItem>
        </>
      )}
    </ContextMenuContent>
  );

  const deleteDialog = (
    <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
      <AlertDialogContent className="glass-strong">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-sm">Delete {node.isFolder ? "folder" : "file"}?</AlertDialogTitle>
          <AlertDialogDescription className="text-xs">
            Are you sure you want to delete <strong>{node.name}</strong>?{" "}
            {node.isFolder && "All contents will be permanently removed."}
            This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="text-xs h-8">Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onDeleteFile?.(node.id)}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90 text-xs h-8"
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );

  if (node.isFolder) {
    return (
      <div>
        {deleteDialog}
        <ContextMenu>
          <ContextMenuTrigger>
            <button
              onClick={() => setExpanded(!expanded)}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "flex items-center w-full gap-1.5 px-2 py-1 text-xs hover:bg-accent/50 rounded-sm transition-colors",
                "text-sidebar-foreground group"
              )}
              style={{ paddingLeft: `${depth * 12 + 8}px` }}
            >
              {expanded ? (
                <ChevronDown className="h-3 w-3 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />
              )}
              {expanded ? (
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-primary/70" />
              ) : (
                <Folder className="h-3.5 w-3.5 shrink-0 text-primary/70" />
              )}
              {nameDisplay}
            </button>
          </ContextMenuTrigger>
          {contextMenuItems}
        </ContextMenu>
        {expanded && node.children?.map((child) => (
          <FileTreeItem
            key={child.id}
            node={child}
            depth={depth + 1}
            activeFileId={activeFileId}
            onSelectFile={onSelectFile}
            onRenameFile={onRenameFile}
            onDeleteFile={onDeleteFile}
            onCreateFile={onCreateFile}
            onMoveFile={onMoveFile}
          />
        ))}
      </div>
    );
  }

  return (
    <>
      {deleteDialog}
      <ContextMenu>
        <ContextMenuTrigger>
          <button
            onClick={() => onSelectFile(node)}
            draggable={!node.isFolder}
            onDragStart={handleDragStart}
            className={cn(
              "flex items-center w-full gap-1.5 px-2 py-1 text-xs rounded-sm transition-colors group",
              isActive
                ? "bg-primary/10 text-primary font-medium"
                : "text-sidebar-foreground hover:bg-accent/50"
            )}
            style={{ paddingLeft: `${depth * 12 + 20}px` }}
          >
            <div className="shrink-0">{getFileIcon(node.name)}</div>
            {nameDisplay}
          </button>
        </ContextMenuTrigger>
        {contextMenuItems}
      </ContextMenu>
    </>
  );
}

export function FileExplorer({ files, activeFileId, onSelectFile, onCreateFile, onRenameFile, onDeleteFile, onMoveFile }: FileExplorerProps) {
  return (
    <div className="h-full flex flex-col bg-sidebar">
      <div className="flex items-center justify-between px-3 py-2 border-b border-sidebar-border">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Explorer</span>
        <div className="flex gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 text-foreground hover:bg-muted"
            onClick={() => onCreateFile?.("", false)}
            title="New File"
          >
            <FilePlus className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 text-foreground hover:bg-muted"
            onClick={() => onCreateFile?.("", true)}
            title="New Folder"
          >
            <Plus className="h-3 w-3" />
          </Button>
        </div>
      </div>
      <ScrollArea className="flex-1 scrollbar-thin"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const fileId = e.dataTransfer.getData("fileId");
          if (fileId && onMoveFile) onMoveFile(fileId, null); // Drop on empty area = move to root
        }}>
        <div className="py-1 min-h-full">
          {files.length === 0 && (
            <div className="text-center py-8 px-4">
              <Folder className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
              <p className="text-[10px] text-muted-foreground/60">No files yet. Click + to create.</p>
            </div>
          )}
          {files.map((node) => (
            <FileTreeItem
              key={node.id}
              node={node}
              depth={0}
              activeFileId={activeFileId}
              onSelectFile={onSelectFile}
              onRenameFile={onRenameFile}
              onDeleteFile={onDeleteFile}
              onCreateFile={onCreateFile}
              onMoveFile={onMoveFile}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
