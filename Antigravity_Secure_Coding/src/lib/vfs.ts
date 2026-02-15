import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "./auditLog";

/**
 * Virtual File System — wraps Supabase file operations with
 * interception, validation, rollback, and versioning.
 */

export interface VFSFile {
    id: string;
    projectId: string;
    name: string;
    path: string;
    content: string | null;
    language: string | null;
    isFolder: boolean;
    parentId: string | null;
}

export interface FileVersion {
    id: string;
    fileId: string;
    content: string;
    versionNumber: number;
    createdAt: string;
}

// Forbidden path patterns
const FORBIDDEN_PATHS = [
    /^\//,           // absolute paths
    /\.\.\//,        // directory traversal
    /\/etc\//,       // system paths
    /\/proc\//,
    /\/sys\//,
    /\/dev\//,
    /\\\\.*\\/,      // UNC paths
    /^C:\\/i,        // Windows root
];

const FORBIDDEN_FILENAMES = [
    ".env.local",
    ".env.production",
    "id_rsa",
    "id_rsa.pub",
    "shadow",
    "passwd",
];

function validatePath(path: string): { valid: boolean; reason?: string } {
    for (const pattern of FORBIDDEN_PATHS) {
        if (pattern.test(path)) {
            return { valid: false, reason: `Path traversal or system path detected: ${path}` };
        }
    }
    const basename = path.split("/").pop() ?? "";
    if (FORBIDDEN_FILENAMES.includes(basename)) {
        return { valid: false, reason: `Forbidden filename: ${basename}` };
    }
    if (path.length > 500) {
        return { valid: false, reason: "Path exceeds maximum length" };
    }
    return { valid: true };
}

function validateContent(content: string): { valid: boolean; reason?: string } {
    if (content.length > 2_000_000) {
        return { valid: false, reason: "File content exceeds 2MB limit" };
    }
    return { valid: true };
}

export const vfs = {
    /**
     * Write file content through VFS with validation and versioning
     */
    async write(params: {
        projectId: string;
        fileId: string;
        content: string;
        userId: string;
    }): Promise<{ success: boolean; error?: string }> {
        const contentCheck = validateContent(params.content);
        if (!contentCheck.valid) return { success: false, error: contentCheck.reason };

        // Save version before overwriting
        const { data: current } = await supabase
            .from("project_files")
            .select("content")
            .eq("id", params.fileId)
            .single();

        if (current?.content != null) {
            // Get next version number
            const { count } = await supabase
                .from("file_versions")
                .select("*", { count: "exact", head: true })
                .eq("file_id", params.fileId);

            await supabase.from("file_versions").insert({
                file_id: params.fileId,
                content: current.content,
                version_number: (count ?? 0) + 1,
            });
        }

        const { error } = await supabase
            .from("project_files")
            .update({ content: params.content })
            .eq("id", params.fileId);

        if (error) return { success: false, error: error.message };

        await logAudit({
            userId: params.userId,
            action: "file_modify",
            projectId: params.projectId,
            metadata: { fileId: params.fileId },
        });

        return { success: true };
    },

    /**
     * Create a new file or folder
     */
    async create(params: {
        projectId: string;
        name: string;
        path: string;
        isFolder: boolean;
        parentId: string | null;
        content?: string;
        language?: string;
        userId: string;
    }): Promise<{ success: boolean; data?: any; error?: string }> {
        const pathCheck = validatePath(params.path);
        if (!pathCheck.valid) return { success: false, error: pathCheck.reason };

        if (params.content) {
            const contentCheck = validateContent(params.content);
            if (!contentCheck.valid) return { success: false, error: contentCheck.reason };
        }

        const { data, error } = await supabase
            .from("project_files")
            .insert({
                project_id: params.projectId,
                name: params.name,
                path: params.path,
                is_folder: params.isFolder,
                parent_id: params.parentId,
                content: params.isFolder ? null : (params.content ?? ""),
                language: params.isFolder ? null : (params.language ?? "typescript"),
            })
            .select("*")
            .single();

        if (error || !data) return { success: false, error: error?.message };

        await logAudit({
            userId: params.userId,
            action: "file_create",
            projectId: params.projectId,
            metadata: { path: params.path },
        });

        return { success: true, data };
    },

    /**
     * Move a file or folder
     */
    async move(params: {
        fileId: string;
        newParentId: string | null;
        newPath: string;
        userId: string;
        projectId: string;
    }): Promise<{ success: boolean; error?: string }> {
        const pathCheck = validatePath(params.newPath);
        if (!pathCheck.valid) return { success: false, error: pathCheck.reason };

        const { error } = await supabase
            .from("project_files")
            .update({ parent_id: params.newParentId, path: params.newPath })
            .eq("id", params.fileId);

        if (error) return { success: false, error: error.message };

        await logAudit({
            userId: params.userId,
            action: "file_modify",
            projectId: params.projectId,
            metadata: { fileId: params.fileId, newPath: params.newPath, action: "move" },
        });

        return { success: true };
    },

    /**
     * Rename a file or folder
     */
    async rename(params: {
        fileId: string;
        newName: string;
        userId: string;
        projectId: string;
    }): Promise<{ success: boolean; error?: string }> {
        const { data: file } = await supabase
            .from("project_files")
            .select("path, name")
            .eq("id", params.fileId)
            .single();

        if (!file) return { success: false, error: "File not found" };

        const newPath = file.path.replace(/[^/]+$/, params.newName);
        const pathCheck = validatePath(newPath);
        if (!pathCheck.valid) return { success: false, error: pathCheck.reason };

        const { error } = await supabase
            .from("project_files")
            .update({ name: params.newName, path: newPath })
            .eq("id", params.fileId);

        if (error) return { success: false, error: error.message };

        await logAudit({
            userId: params.userId,
            action: "file_modify",
            projectId: params.projectId,
            metadata: { fileId: params.fileId, oldName: file.name, newName: params.newName },
        });

        return { success: true };
    },

    /**
     * Delete a file or folder
     */
    async delete(params: {
        fileId: string;
        userId: string;
        projectId: string;
    }): Promise<{ success: boolean; error?: string }> {
        const { error } = await supabase
            .from("project_files")
            .delete()
            .eq("id", params.fileId);

        if (error) return { success: false, error: error.message };

        await logAudit({
            userId: params.userId,
            action: "file_delete",
            projectId: params.projectId,
            metadata: { fileId: params.fileId },
        });

        return { success: true };
    },

    /**
     * Get file version history
     */
    async getVersions(fileId: string): Promise<FileVersion[]> {
        const { data } = await supabase
            .from("file_versions")
            .select("*")
            .eq("file_id", fileId)
            .order("version_number", { ascending: false })
            .limit(20);

        return (data ?? []).map((v: any) => ({
            id: v.id,
            fileId: v.file_id,
            content: v.content,
            versionNumber: v.version_number,
            createdAt: v.created_at,
        }));
    },

    /**
     * Restore a previous version
     */
    async restoreVersion(params: {
        fileId: string;
        versionId: string;
        userId: string;
        projectId: string;
    }): Promise<{ success: boolean; error?: string }> {
        const { data: version } = await supabase
            .from("file_versions")
            .select("content")
            .eq("id", params.versionId)
            .single();

        if (!version) return { success: false, error: "Version not found" };

        return vfs.write({
            projectId: params.projectId,
            fileId: params.fileId,
            content: version.content,
            userId: params.userId,
        });
    },
};
