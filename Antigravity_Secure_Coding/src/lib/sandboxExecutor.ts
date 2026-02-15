/**
 * Sandbox Executor — runs AI-generated code inside an isolated
 * iframe sandbox with restricted permissions. No network, no DOM
 * access to host, no filesystem access.
 */

export interface SandboxResult {
    success: boolean;
    output: string[];
    errors: string[];
    executionTimeMs: number;
    terminated: boolean;
}

const EXECUTION_TIMEOUT_MS = 5000;

/**
 * Execute code inside a sandboxed iframe with no network,
 * no DOM access, and a strict timeout.
 */
export function executeSandboxed(code: string, language: string = "javascript"): Promise<SandboxResult> {
    return new Promise((resolve) => {
        const startTime = performance.now();
        const output: string[] = [];
        const errors: string[] = [];

        // Only support JavaScript/TypeScript in the browser sandbox
        if (!["javascript", "typescript", "js", "ts"].includes(language.toLowerCase())) {
            resolve({
                success: false,
                output: [],
                errors: [`Sandbox execution is only available for JavaScript/TypeScript. Got: ${language}`],
                executionTimeMs: 0,
                terminated: false,
            });
            return;
        }

        // Strip TypeScript-specific syntax for basic execution
        let execCode = code;
        if (["typescript", "ts"].includes(language.toLowerCase())) {
            execCode = code
                .replace(/:\s*\w+(\[\])?(\s*[=;,)\]}])/g, "$2") // strip type annotations
                .replace(/\binterface\s+\w+\s*\{[^}]*\}/g, "")   // strip interfaces
                .replace(/\btype\s+\w+\s*=\s*[^;]+;/g, "")        // strip type aliases
                .replace(/<[^>]+>/g, "");                           // strip generics
        }

        // Wrap code to capture console output
        const wrappedCode = `
      (function() {
        const __output = [];
        const __errors = [];
        const __console = {
          log: function() { __output.push(Array.from(arguments).map(String).join(' ')); },
          error: function() { __errors.push(Array.from(arguments).map(String).join(' ')); },
          warn: function() { __output.push('[WARN] ' + Array.from(arguments).map(String).join(' ')); },
          info: function() { __output.push('[INFO] ' + Array.from(arguments).map(String).join(' ')); },
        };
        
        // Override dangerous globals
        const fetch = undefined;
        const XMLHttpRequest = undefined;
        const WebSocket = undefined;
        const Worker = undefined;
        const SharedWorker = undefined;
        const importScripts = undefined;
        
        try {
          const console = __console;
          ${execCode}
        } catch (e) {
          __errors.push(String(e));
        }
        
        return { output: __output, errors: __errors };
      })();
    `;

        // Create sandboxed iframe
        const iframe = document.createElement("iframe");
        iframe.style.display = "none";
        iframe.sandbox.add("allow-scripts"); // No allow-same-origin, no allow-forms, no allow-popups
        document.body.appendChild(iframe);

        const timeoutId = setTimeout(() => {
            document.body.removeChild(iframe);
            resolve({
                success: false,
                output,
                errors: ["Execution timed out (5s limit). Code may contain infinite loops."],
                executionTimeMs: EXECUTION_TIMEOUT_MS,
                terminated: true,
            });
        }, EXECUTION_TIMEOUT_MS);

        try {
            // Listen for messages from the sandbox
            const handleMessage = (event: MessageEvent) => {
                if (event.source === iframe.contentWindow) {
                    clearTimeout(timeoutId);
                    window.removeEventListener("message", handleMessage);

                    const result = event.data;
                    const elapsed = performance.now() - startTime;

                    if (iframe.parentNode) document.body.removeChild(iframe);

                    resolve({
                        success: (result?.errors?.length ?? 0) === 0,
                        output: result?.output ?? [],
                        errors: result?.errors ?? [],
                        executionTimeMs: Math.round(elapsed),
                        terminated: false,
                    });
                }
            };
            window.addEventListener("message", handleMessage);

            // Inject code with postMessage to parent
            const execScript = `
        try {
          const result = ${wrappedCode}
          parent.postMessage(result, '*');
        } catch (e) {
          parent.postMessage({ output: [], errors: [String(e)] }, '*');
        }
      `;

            iframe.srcdoc = `<html><head><script>${execScript}<\/script></head><body></body></html>`;
        } catch (err) {
            clearTimeout(timeoutId);
            if (iframe.parentNode) document.body.removeChild(iframe);
            resolve({
                success: false,
                output: [],
                errors: [String(err)],
                executionTimeMs: Math.round(performance.now() - startTime),
                terminated: false,
            });
        }
    });
}

/**
 * Validate whether code is safe to execute in the sandbox.
 * Blocks known dangerous patterns before execution.
 */
export function preExecutionCheck(code: string): { safe: boolean; reason?: string } {
    const dangerousPatterns = [
        { pattern: /while\s*\(\s*true\s*\)/g, reason: "Potential infinite loop detected" },
        { pattern: /for\s*\(\s*;\s*;\s*\)/g, reason: "Potential infinite loop detected" },
        { pattern: /window\.location/g, reason: "Navigation attempts are blocked" },
        { pattern: /document\.cookie/g, reason: "Cookie access is blocked" },
        { pattern: /localStorage|sessionStorage/g, reason: "Storage access is blocked" },
        { pattern: /fetch\s*\(|XMLHttpRequest|WebSocket/g, reason: "Network access is blocked in sandbox" },
        { pattern: /import\s*\(/g, reason: "Dynamic imports are blocked in sandbox" },
    ];

    for (const { pattern, reason } of dangerousPatterns) {
        if (pattern.test(code)) {
            return { safe: false, reason };
        }
    }

    return { safe: true };
}
