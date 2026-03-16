import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { owner, repo, branch, path } = await req.json();
    if (!owner || !repo || !path) throw new Error("owner, repo, and path are required");

    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}${branch ? `?ref=${branch}` : ""}`;
    const res = await fetch(url, {
      headers: { "Accept": "application/vnd.github.v3+json", "User-Agent": "LovableTutor" },
    });
    if (!res.ok) throw new Error(`GitHub API error: ${res.status}`);
    const data = await res.json();

    let content = "";
    if (data.content && data.encoding === "base64") {
      content = atob(data.content.replace(/\n/g, ""));
      // Strip UTF-8 BOM if present
      if (content.startsWith("\uFEFF")) {
        content = content.slice(1);
      }
    }

    return new Response(JSON.stringify({
      path: data.path,
      name: data.name,
      size: data.size,
      content,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("tutor-fetch-file error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
