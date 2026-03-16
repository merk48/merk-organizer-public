import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ── Input validation helpers ─────────────────────────────────────────────────

const VALID_CATEGORIES = ["course", "project", "other"] as const;
const VALID_TASK_TYPES = ["text", "youtube", "link"] as const;

function validateInput(body: unknown): { description: string; category: string; existingTasks: string[]; sections: { id: string; title: string }[] } {
  if (!body || typeof body !== "object") throw new Error("Invalid request body");
  const b = body as Record<string, unknown>;

  const description = b.description;
  if (typeof description !== "string" || description.trim().length === 0) throw new Error("description must be a non-empty string");
  if (description.length > 2000) throw new Error("description must be 2000 characters or less");

  const category = b.category;
  if (!VALID_CATEGORIES.includes(category as typeof VALID_CATEGORIES[number])) {
    throw new Error(`category must be one of: ${VALID_CATEGORIES.join(", ")}`);
  }

  let existingTasks: string[] = [];
  if (b.existingTasks !== undefined) {
    if (!Array.isArray(b.existingTasks)) throw new Error("existingTasks must be an array");
    if (b.existingTasks.length > 200) throw new Error("existingTasks must have 200 items or fewer");
    existingTasks = b.existingTasks
      .filter((t: unknown) => typeof t === "string")
      .map((t: string) => t.slice(0, 200));
  }

  let sections: { id: string; title: string }[] = [];
  if (b.sections !== undefined) {
    if (!Array.isArray(b.sections)) throw new Error("sections must be an array");
    if (b.sections.length > 100) throw new Error("sections must have 100 items or fewer");
    sections = b.sections.map((s: unknown) => {
      if (!s || typeof s !== "object") throw new Error("each section must be an object");
      const sec = s as Record<string, unknown>;
      if (typeof sec.id !== "string" || typeof sec.title !== "string") throw new Error("each section must have id and title strings");
      return { id: sec.id.slice(0, 100), title: sec.title.slice(0, 200) };
    });
  }

  return { description: description.trim(), category: category as string, existingTasks, sections };
}

// ── Auth helper ───────────────────────────────────────────────────────────────

function requireAuth(req: Request): void {
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
  const token = authHeader.slice(7).trim();
  if (token.length < 10) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    requireAuth(req);

    const rawBody = await req.json();
    const { description, category, existingTasks, sections } = validateInput(rawBody);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are a task breakdown assistant. Given a description of what a user wants to learn or build, generate a structured list of actionable tasks/checklist items.

Rules:
- Return ONLY a JSON object using the tool call format
- Each task should be concise (3-10 words)
- Tasks should be in logical order
- For courses: consider common course website structures (Udemy sections, Coursera weeks, YouTube chapters, etc.)
- For projects: break down into implementation steps grouped by sections
- For other: create a simple flat task list
- If sections are provided, assign tasks to appropriate sections
- Generate 5-20 tasks depending on complexity
- Category is: ${category}
${sections.length > 0 ? `\nAvailable sections: ${sections.map((s) => `"${s.title}" (id: ${s.id})`).join(", ")}` : ""}
${existingTasks.length > 0 ? `\nExisting tasks (avoid duplicates): ${existingTasks.slice(0, 50).join(", ")}` : ""}

IMPORTANT - Task types:
- Use taskType "text" for normal tasks (default)
- Use taskType "youtube" + a url field when a task naturally corresponds to a YouTube video (e.g. "Watch React hooks tutorial"). Generate a real, plausible YouTube search URL or leave url empty.
- Use taskType "link" + a url field when a task naturally corresponds to an external resource (e.g. "Read MDN docs on flexbox"). Use a real plausible URL if you can infer it, otherwise leave url empty.
- Only assign youtube/link types when the task genuinely is about watching/reading something.`;

    const tools = [
      {
        type: "function",
        function: {
          name: "generate_tasks",
          description: "Generate a list of tasks based on the user's description",
          parameters: {
            type: "object",
            properties: {
              tasks: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    title: { type: "string", description: "Task title" },
                    sectionId: { type: "string", description: "Section ID to assign to (if applicable)" },
                    taskType: {
                      type: "string",
                      enum: ["text", "youtube", "link"],
                      description: "Type of task: text (normal), youtube (video), link (external resource)",
                    },
                    url: { type: "string", description: "URL for youtube or link tasks. Only include if you know a real, correct URL." },
                  },
                  required: ["title", "taskType"],
                  additionalProperties: false,
                },
              },
            },
            required: ["tasks"],
            additionalProperties: false,
          },
        },
      },
    ];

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
          { role: "user", content: description },
        ],
        tools,
        tool_choice: { type: "function", function: { name: "generate_tasks" } },
      }),
    });

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.error("AI gateway error:", status);
      throw new Error("AI gateway error");
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error("No tool call in response");

    const parsed = JSON.parse(toolCall.function.arguments);
    // Validate output tasks
    const tasks = (parsed.tasks || []).map((t: Record<string, unknown>) => ({
      title: typeof t.title === "string" ? t.title.slice(0, 300) : "",
      sectionId: typeof t.sectionId === "string" ? t.sectionId : undefined,
      taskType: VALID_TASK_TYPES.includes(t.taskType as typeof VALID_TASK_TYPES[number]) ? t.taskType : "text",
      url: typeof t.url === "string" && t.url.startsWith("http") ? t.url.slice(0, 2000) : undefined,
    })).filter((t: { title: string }) => t.title.length > 0);

    return new Response(JSON.stringify({ tasks }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const status = (e as { status?: number }).status || 500;
    const message = status === 401 ? "Unauthorized" : (e instanceof Error ? e.message : "Unknown error");
    console.error("generate-tasks error:", e instanceof Error ? e.message : "Unknown error");
    return new Response(JSON.stringify({ error: message }), {
      status, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
