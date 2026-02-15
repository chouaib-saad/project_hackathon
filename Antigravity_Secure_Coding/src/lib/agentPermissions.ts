/**
 * Agent Permission Model — defines and enforces what the AI agent
 * can and cannot do within the platform.
 */

export interface AgentPermissions {
    canCreateFiles: boolean;
    canModifyFiles: boolean;
    canDeleteFiles: boolean;
    canExecuteCode: boolean;
    canAccessNetwork: boolean;
    canReadSecrets: boolean;
    canModifySecrets: boolean;
    maxFileSizeBytes: number;
    allowedLanguages: string[];
    blockedFileExtensions: string[];
}

export const DEFAULT_PERMISSIONS: AgentPermissions = {
    canCreateFiles: true,
    canModifyFiles: true,
    canDeleteFiles: false,
    canExecuteCode: false,
    canAccessNetwork: false,
    canReadSecrets: false,
    canModifySecrets: false,
    maxFileSizeBytes: 500_000, // 500KB
    allowedLanguages: ["typescript", "javascript", "python", "html", "css", "json", "markdown", "sql", "yaml"],
    blockedFileExtensions: ["exe", "sh", "bat", "cmd", "ps1", "dll", "so", "bin"],
};

export type PermissionAction =
    | "CREATE_FILE"
    | "MODIFY_FILE"
    | "DELETE_FILE"
    | "EXECUTE_CODE"
    | "ACCESS_NETWORK"
    | "READ_SECRET"
    | "MODIFY_SECRET";

export function checkPermission(
    permissions: AgentPermissions,
    action: PermissionAction,
    context?: { fileExtension?: string; fileSizeBytes?: number; language?: string }
): { allowed: boolean; reason?: string } {
    switch (action) {
        case "CREATE_FILE":
            if (!permissions.canCreateFiles) {
                return { allowed: false, reason: "Agent does not have permission to create files." };
            }
            if (context?.fileExtension && permissions.blockedFileExtensions.includes(context.fileExtension)) {
                return { allowed: false, reason: `File extension .${context.fileExtension} is blocked.` };
            }
            if (context?.language && !permissions.allowedLanguages.includes(context.language)) {
                return { allowed: false, reason: `Language ${context.language} is not in the allowed list.` };
            }
            return { allowed: true };

        case "MODIFY_FILE":
            if (!permissions.canModifyFiles) {
                return { allowed: false, reason: "Agent does not have permission to modify files." };
            }
            if (context?.fileSizeBytes && context.fileSizeBytes > permissions.maxFileSizeBytes) {
                return { allowed: false, reason: `File size ${(context.fileSizeBytes / 1024).toFixed(0)}KB exceeds maximum ${(permissions.maxFileSizeBytes / 1024).toFixed(0)}KB.` };
            }
            return { allowed: true };

        case "DELETE_FILE":
            if (!permissions.canDeleteFiles) {
                return { allowed: false, reason: "Agent does not have permission to delete files." };
            }
            return { allowed: true };

        case "EXECUTE_CODE":
            if (!permissions.canExecuteCode) {
                return { allowed: false, reason: "Code execution is disabled for the agent." };
            }
            return { allowed: true };

        case "ACCESS_NETWORK":
            if (!permissions.canAccessNetwork) {
                return { allowed: false, reason: "Network access is disabled for the agent." };
            }
            return { allowed: true };

        case "READ_SECRET":
            if (!permissions.canReadSecrets) {
                return { allowed: false, reason: "Agent cannot read secrets." };
            }
            return { allowed: true };

        case "MODIFY_SECRET":
            if (!permissions.canModifySecrets) {
                return { allowed: false, reason: "Agent cannot modify secrets." };
            }
            return { allowed: true };

        default:
            return { allowed: false, reason: "Unknown action." };
    }
}

export function permissionsToJson(permissions: AgentPermissions): Record<string, unknown> {
    return {
        can_create_files: permissions.canCreateFiles,
        can_modify_files: permissions.canModifyFiles,
        can_delete_files: permissions.canDeleteFiles,
        can_execute_code: permissions.canExecuteCode,
        can_access_network: permissions.canAccessNetwork,
        can_read_secrets: permissions.canReadSecrets,
        can_modify_secrets: permissions.canModifySecrets,
        max_file_size_bytes: permissions.maxFileSizeBytes,
        allowed_languages: permissions.allowedLanguages,
        blocked_file_extensions: permissions.blockedFileExtensions,
    };
}

export function jsonToPermissions(json: Record<string, any>): AgentPermissions {
    return {
        canCreateFiles: json.can_create_files ?? DEFAULT_PERMISSIONS.canCreateFiles,
        canModifyFiles: json.can_modify_files ?? DEFAULT_PERMISSIONS.canModifyFiles,
        canDeleteFiles: json.can_delete_files ?? DEFAULT_PERMISSIONS.canDeleteFiles,
        canExecuteCode: json.can_execute_code ?? DEFAULT_PERMISSIONS.canExecuteCode,
        canAccessNetwork: json.can_access_network ?? DEFAULT_PERMISSIONS.canAccessNetwork,
        canReadSecrets: json.can_read_secrets ?? DEFAULT_PERMISSIONS.canReadSecrets,
        canModifySecrets: json.can_modify_secrets ?? DEFAULT_PERMISSIONS.canModifySecrets,
        maxFileSizeBytes: json.max_file_size_bytes ?? DEFAULT_PERMISSIONS.maxFileSizeBytes,
        allowedLanguages: json.allowed_languages ?? DEFAULT_PERMISSIONS.allowedLanguages,
        blockedFileExtensions: json.blocked_file_extensions ?? DEFAULT_PERMISSIONS.blockedFileExtensions,
    };
}
