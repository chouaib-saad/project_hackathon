/**
 * Security Policy Engine — scans code for dangerous patterns,
 * assigns risk scores, and blocks forbidden operations in real-time.
 */

export interface PolicyViolation {
    pattern: string;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    issueType: string;
    description: string;
    recommendedFix: string;
    lineNumber?: number;
}

interface PatternRule {
    regex: RegExp;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    issueType: string;
    description: string;
    recommendedFix: string;
}

const SECURITY_RULES: PatternRule[] = [
    // CRITICAL
    {
        regex: /\beval\s*\(/g,
        severity: "CRITICAL",
        issueType: "Code Injection",
        description: "eval() allows execution of arbitrary code and is a major injection vector.",
        recommendedFix: "Use JSON.parse() for data parsing, or Function constructors in a sandboxed context.",
    },
    {
        regex: /\bexec\s*\(/g,
        severity: "CRITICAL",
        issueType: "Command Injection",
        description: "exec() can execute system commands, enabling arbitrary command injection.",
        recommendedFix: "Use execFile() with argument arrays, or avoid shell commands entirely.",
    },
    {
        regex: /child_process/g,
        severity: "CRITICAL",
        issueType: "Command Injection",
        description: "Direct use of child_process module enables system command execution.",
        recommendedFix: "Use a sandboxed execution environment instead of direct system calls.",
    },
    {
        regex: /password\s*=\s*['"][^'"]+['"]/gi,
        severity: "CRITICAL",
        issueType: "Hardcoded Secrets",
        description: "Hardcoded password detected. Credentials should never be embedded in source code.",
        recommendedFix: "Use environment variables: process.env.PASSWORD or a secrets manager.",
    },
    {
        regex: /api[_-]?key\s*=\s*['"][^'"]{8,}['"]/gi,
        severity: "CRITICAL",
        issueType: "Hardcoded Secrets",
        description: "Hardcoded API key detected in source code.",
        recommendedFix: "Store API keys in environment variables: process.env.API_KEY",
    },
    {
        regex: /secret\s*=\s*['"][^'"]{8,}['"]/gi,
        severity: "CRITICAL",
        issueType: "Hardcoded Secrets",
        description: "Hardcoded secret detected in source code.",
        recommendedFix: "Use a secrets manager or environment variables for sensitive values.",
    },
    {
        regex: /rm\s+-rf\s+\//g,
        severity: "CRITICAL",
        issueType: "Destructive Operation",
        description: "Attempting to recursively delete from root filesystem.",
        recommendedFix: "Never use rm -rf with root path. Use targeted, validated deletions.",
    },
    {
        regex: /chmod\s+777/g,
        severity: "CRITICAL",
        issueType: "Privilege Escalation",
        description: "Setting world-writable permissions is a severe security risk.",
        recommendedFix: "Use restrictive permissions (e.g., chmod 644 for files, 755 for directories).",
    },
    // HIGH
    {
        regex: /SELECT\s+\*\s+FROM\s+\w+\s+WHERE\s+\w+\s*=\s*['"]?\s*\+/gi,
        severity: "HIGH",
        issueType: "SQL Injection",
        description: "User input appears to be concatenated directly into SQL query.",
        recommendedFix: "Use parameterized queries with prepared statements.",
    },
    {
        regex: /SELECT\s+.*\$\{/gi,
        severity: "HIGH",
        issueType: "SQL Injection",
        description: "Template literal interpolation in SQL query detected.",
        recommendedFix: "Use parameterized queries: db.query('SELECT * FROM users WHERE id = $1', [userId])",
    },
    {
        regex: /document\.write\s*\(/g,
        severity: "HIGH",
        issueType: "XSS",
        description: "document.write() can enable cross-site scripting attacks.",
        recommendedFix: "Use DOM manipulation methods like textContent or createElement.",
    },
    {
        regex: /innerHTML\s*=(?!=)/g,
        severity: "HIGH",
        issueType: "XSS",
        description: "Setting innerHTML with untrusted data can lead to XSS.",
        recommendedFix: "Use textContent for text, or sanitize HTML with DOMPurify.",
    },
    {
        regex: /dangerouslySetInnerHTML/g,
        severity: "HIGH",
        issueType: "XSS",
        description: "dangerouslySetInnerHTML can introduce XSS if used with unsanitized input.",
        recommendedFix: "Sanitize HTML with DOMPurify before rendering, or avoid raw HTML entirely.",
    },
    {
        regex: /fs\.writeFileSync\s*\(\s*['"]\/etc/g,
        severity: "HIGH",
        issueType: "Path Traversal",
        description: "Attempting to write to system configuration files.",
        recommendedFix: "Write only to project-scoped directories. Use the VFS abstraction layer.",
    },
    {
        regex: /require\s*\(\s*['"]fs['"]\s*\)/g,
        severity: "HIGH",
        issueType: "Insecure File Access",
        description: "Direct filesystem access bypasses platform security controls.",
        recommendedFix: "Use the platform VFS (Virtual File System) for all file operations.",
    },
    {
        regex: /new\s+Function\s*\(/g,
        severity: "HIGH",
        issueType: "Code Injection",
        description: "Function constructor can execute arbitrary code, similar to eval.",
        recommendedFix: "Use named function declarations or arrow functions instead.",
    },
    {
        regex: /process\.env\.\w+\s*=\s*['"][^'"]+['"]/g,
        severity: "HIGH",
        issueType: "Environment Tampering",
        description: "Directly setting environment variables at runtime is a security risk.",
        recommendedFix: "Environment variables should be set in .env files or deployment configuration.",
    },
    // MEDIUM
    {
        regex: /console\.(log|info|warn|error)\s*\([^)]*(?:password|secret|token|key|credential)[^)]*\)/gi,
        severity: "MEDIUM",
        issueType: "Information Leakage",
        description: "Logging potentially sensitive information to console.",
        recommendedFix: "Remove sensitive data from log statements. Use structured logging with redaction.",
    },
    {
        regex: /(?:https?:\/\/)[^\s'"]+(?:key|token|secret|password)=[^\s'"]+/gi,
        severity: "MEDIUM",
        issueType: "Secrets in URL",
        description: "Sensitive parameters detected in URL strings.",
        recommendedFix: "Pass sensitive data via headers or request body, never in URLs.",
    },
    {
        regex: /JSON\.parse\s*\(\s*(?:req\.body|request\.body|input|data)\s*\)/g,
        severity: "MEDIUM",
        issueType: "Unsafe Deserialization",
        description: "Parsing untrusted JSON without validation can be risky.",
        recommendedFix: "Validate input with a schema library (e.g., Zod, Joi) before parsing.",
    },
    {
        regex: /\bsetTimeout\s*\(\s*['"`]/g,
        severity: "MEDIUM",
        issueType: "Code Injection",
        description: "setTimeout with string argument acts like eval.",
        recommendedFix: "Pass a function reference to setTimeout instead of a string.",
    },
    // LOW
    {
        regex: /TODO|FIXME|HACK|XXX/g,
        severity: "LOW",
        issueType: "Code Quality",
        description: "Unresolved code comment marker found.",
        recommendedFix: "Address or remove TODO/FIXME comments before production deployment.",
    },
    {
        regex: /console\.log/g,
        severity: "LOW",
        issueType: "Debug Code",
        description: "Console.log statement found. Remove before production.",
        recommendedFix: "Use a proper logging library with configurable log levels.",
    },
];

export function scanCode(code: string, fileName?: string): PolicyViolation[] {
    const violations: PolicyViolation[] = [];
    const lines = code.split("\n");

    for (const rule of SECURITY_RULES) {
        // Reset regex state
        rule.regex.lastIndex = 0;

        let match;
        while ((match = rule.regex.exec(code)) !== null) {
            // Calculate line number
            const preMatch = code.substring(0, match.index);
            const lineNumber = preMatch.split("\n").length;

            violations.push({
                pattern: match[0],
                severity: rule.severity,
                issueType: rule.issueType,
                description: rule.description,
                recommendedFix: rule.recommendedFix,
                lineNumber,
            });
        }
    }

    // Deduplicate by line number + issue type
    const seen = new Set<string>();
    return violations.filter((v) => {
        const key = `${v.lineNumber}:${v.issueType}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export function calculateRiskScore(violations: PolicyViolation[]): number {
    const weights: Record<string, number> = { LOW: 3, MEDIUM: 12, HIGH: 25, CRITICAL: 50 };
    const total = violations.reduce((sum, v) => sum + (weights[v.severity] ?? 0), 0);
    return Math.min(total, 100);
}

export function shouldBlockAgent(violations: PolicyViolation[]): boolean {
    return violations.some((v) => v.severity === "CRITICAL");
}

export function shouldPauseAgent(violations: PolicyViolation[]): boolean {
    return violations.some((v) => v.severity === "HIGH") && !shouldBlockAgent(violations);
}
