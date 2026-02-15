import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { code, fileName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are AntigravityShield — a real-time code security analyzer. Analyze the provided code for security vulnerabilities.

Scan for: SQL Injection, XSS, CSRF, Command Injection, Path Traversal, Hardcoded Secrets, Insecure File Access, Privilege Escalation, Unsafe Deserialization.

Severity levels: LOW, MEDIUM, HIGH, CRITICAL.`,
          },
          {
            role: "user",
            content: `Analyze this code from file "${fileName}" for security vulnerabilities:\n\n${code}`,
          },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "report_findings",
              description: "Report security findings from code analysis. Return empty array if no issues found.",
              parameters: {
                type: "object",
                properties: {
                  findings: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        issue_type: { type: "string", description: "Type of security issue (e.g. SQL Injection, XSS)" },
                        severity: { type: "string", enum: ["LOW", "MEDIUM", "HIGH", "CRITICAL"] },
                        description: { type: "string", description: "Brief description of the vulnerability" },
                        recommended_fix: { type: "string", description: "How to fix this issue" },
                        line_number: { type: "number", description: "Approximate line number" },
                      },
                      required: ["issue_type", "severity", "description", "recommended_fix"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["findings"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "report_findings" } },
      }),
    });

    if (!response.ok) {
      const t = await response.text();
      console.error("Security scan error:", response.status, t);
      return new Response(JSON.stringify({ findings: [] }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    let findings: any[] = [];

    if (toolCall?.function?.arguments) {
      try {
        const parsed = JSON.parse(toolCall.function.arguments);
        findings = parsed.findings || [];
      } catch {
        findings = [];
      }
    }

    return new Response(JSON.stringify({ findings }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("security-scan error:", e);
    return new Response(JSON.stringify({ findings: [], error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
