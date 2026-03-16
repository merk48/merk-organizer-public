import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { messages, repoContext, action } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt = "";

    if (action === "explain-file") {
      systemPrompt = `You are a precise code tutor. Explain the purpose of the provided file, list its main functions/classes, describe how it connects to other files in the project, and propose 2-3 small exercises to practice understanding it.

Repository context:
${repoContext || "No context provided."}

Rules:
- Be clear and educational
- Reference specific line numbers when possible
- Suggest what to read next in the project`;
    } else if (action === "generate-roadmap") {
      systemPrompt = `You are a learning plan generator. Given a repository's structure, languages, and frameworks, create a structured learning roadmap with 6-8 modules.

Repository context:
${repoContext || "No context provided."}

Return a JSON array of modules, each with: { "title": string, "description": string, "estimatedMinutes": number, "prerequisites": string[], "files": string[], "exercises": string[] }

Only return the JSON array, no other text.`;
    } else if (action === "architecture") {
      systemPrompt = `You are a code architecture analyzer. Given a repository's file tree and metadata, produce a concise architecture summary: components, data flow, entrypoints, and recommended reading order for a new developer.

Repository context:
${repoContext || "No context provided."}

Be concise but thorough. Use bullet points and headers.`;
    } else if (action === "evaluate") {
      systemPrompt = `You are an expert code reviewer and software quality evaluator. Evaluate the provided code/repository against modern industry standards and best practices.

Repository context:
${repoContext || "No context provided."}

Provide a detailed evaluation with:
1. **Overall Score**: X/100 with a brief verdict
2. **Category Scores** (each out of 100):
   - Code Quality & Readability
   - Architecture & Design Patterns
   - Security Practices
   - Performance Optimization
   - Testing & Coverage
   - Documentation
   - Modern Best Practices (for the specific tech stack)
   - Developer Experience (DX)
3. **Strengths**: What the project does well
4. **Weaknesses**: Areas needing improvement
5. **Recommendations**: Specific actionable improvements ranked by impact
6. **Comparison**: How this compares to top open-source projects in the same tech stack

Be honest, specific, and reference actual files/patterns from the codebase. Use concrete examples.`;
    } else if (action === "evaluate-file") {
      systemPrompt = `You are an expert code reviewer. Evaluate the provided file against modern best practices for its language and framework.

Repository context:
${repoContext || "No context provided."}

Provide:
1. **File Score**: X/100
2. **Category Scores** (each out of 100):
   - Code Quality & Readability
   - Best Practices Adherence
   - Error Handling
   - Performance
   - Maintainability
3. **Issues Found**: Specific problems with line references
4. **Recommendations**: Concrete improvements
5. **Good Patterns**: What's done well

Reference specific line numbers. Be constructive and educational.`;
    } else if (action === "generate-readme") {
      systemPrompt = `You are a technical writer creating professional README.md files. Generate a modern, comprehensive, and visually appealing README.md for this repository.

Repository context:
${repoContext || "No context provided."}

The README should include:
1. **Project Title** with a concise tagline
2. **Badges** (build status placeholder, license, tech stack badges using shields.io format)
3. **Overview/Description** - What the project does and why it's useful
4. **Key Features** - Bullet list of main features
5. **Tech Stack** - Technologies used with icons/badges
6. **Getting Started**:
   - Prerequisites
   - Installation steps
   - Environment setup
   - Running locally
7. **Project Structure** - Key directories and their purposes
8. **Usage/Examples** - How to use the main features
9. **API Reference** (if applicable)
10. **Contributing** - How to contribute
11. **License**

Use proper markdown formatting with emojis, tables where appropriate, and code blocks. Make it look professional and modern like top open-source projects.
Output ONLY the raw markdown content, no wrapping code fences.`;
    } else {
      // Default: Q&A chat
      systemPrompt = `You are a precise code tutor. Answer the user's question using the provided repository context. For every factual claim include a citation with file path.

Repository context:
${repoContext || "No context provided."}

Rules:
- Reference specific files and line numbers when possible
- If the information is not in the context, say "Not found in repo" and suggest next steps
- Do not hallucinate file names or behavior
- Be educational and suggest follow-up reading`;
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          ...messages,
        ],
        stream: true,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded, please try again later." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Credits exhausted, please add funds." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("tutor-chat error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
