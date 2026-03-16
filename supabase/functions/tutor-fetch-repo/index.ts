import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { repoUrl, branch } = await req.json();
    if (!repoUrl) throw new Error("repoUrl is required");

    const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/);
    if (!match) throw new Error("Invalid GitHub URL");
    const [, owner, name] = match;
    const cleanName = name.replace(/\.git$/, "");

    const ghHeaders = { "Accept": "application/vnd.github.v3+json", "User-Agent": "LovableTutor" };

    // Fetch repo info
    const repoRes = await fetch(`https://api.github.com/repos/${owner}/${cleanName}`, { headers: ghHeaders });
    if (!repoRes.ok) throw new Error(`GitHub API error: ${repoRes.status}`);
    const repoData = await repoRes.json();

    // Fetch branches
    const branchesRes = await fetch(`https://api.github.com/repos/${owner}/${cleanName}/branches?per_page=100`, { headers: ghHeaders });
    const branchesData = branchesRes.ok ? await branchesRes.json() : [];
    const branchNames: string[] = Array.isArray(branchesData) ? branchesData.map((b: any) => b.name) : [];

    const targetBranch = branch || repoData.default_branch;

    // Fetch file tree for target branch
    const treeRes = await fetch(`https://api.github.com/repos/${owner}/${cleanName}/git/trees/${targetBranch}?recursive=1`, { headers: ghHeaders });
    if (!treeRes.ok) throw new Error(`GitHub tree API error: ${treeRes.status}`);
    const treeData = await treeRes.json();

    // Fetch languages
    const langRes = await fetch(`https://api.github.com/repos/${owner}/${cleanName}/languages`, { headers: ghHeaders });
    const languages = langRes.ok ? await langRes.json() : {};

    const files = (treeData.tree || [])
      .filter((t: any) => t.type === "blob")
      .map((t: any) => ({ path: t.path, size: t.size }))
      .slice(0, 2000);

    const filePaths = files.map((f: any) => f.path);
    const frameworks: string[] = [];
    if (filePaths.some((p: string) => p.includes("package.json"))) frameworks.push("Node.js");
    if (filePaths.some((p: string) => p.includes("next.config"))) frameworks.push("Next.js");
    if (filePaths.some((p: string) => p.includes("vite.config"))) frameworks.push("Vite");
    if (filePaths.some((p: string) => p.endsWith(".csproj"))) frameworks.push("ASP.NET");
    if (filePaths.some((p: string) => p.includes("requirements.txt") || p.includes("setup.py"))) frameworks.push("Python");
    if (filePaths.some((p: string) => p.includes("Gemfile"))) frameworks.push("Ruby");
    if (filePaths.some((p: string) => p.includes("go.mod"))) frameworks.push("Go");
    if (filePaths.some((p: string) => p.includes("Cargo.toml"))) frameworks.push("Rust");
    if (filePaths.some((p: string) => p.includes("tsconfig"))) frameworks.push("TypeScript");
    if (filePaths.some((p: string) => p.includes("angular.json"))) frameworks.push("Angular");
    if (filePaths.some((p: string) => p.match(/jsx|tsx/) && !p.includes("next.config"))) frameworks.push("React");

    return new Response(JSON.stringify({
      owner,
      name: cleanName,
      description: repoData.description || "",
      languages: Object.keys(languages),
      frameworks: [...new Set(frameworks)],
      fileTree: files,
      defaultBranch: repoData.default_branch,
      branches: branchNames,
      currentBranch: targetBranch,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("tutor-fetch-repo error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
