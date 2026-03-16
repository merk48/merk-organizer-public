import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { supabase } from "@/integrations/supabase/client";
import { fetchRepos, createRepo, deleteRepo, TutorRepo } from "@/lib/apis/tutorApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, GitBranch, Loader2, Plus, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TutorPage() {
  const { user } = useUser();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [repos, setRepos] = useState<TutorRepo[]>([]);
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    if (user?.id) {
      fetchRepos(user.id).then(r => {
        setRepos(r.data || []);
        setFetching(false);
      });
    }
  }, [user?.id]);

  const handleAdd = async () => {
    if (!repoUrl.trim() || !user?.id) return;
    const match = repoUrl.match(/github\.com\/([^\/]+)\/([^\/\?#]+)/);
    if (!match) {
      toast({ title: "Invalid URL", description: "Please enter a valid GitHub repo URL", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("tutor-fetch-repo", {
        body: { repoUrl: repoUrl.trim() },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message || "Failed to fetch repo");

      const result = await createRepo({
        repoUrl: repoUrl.trim(),
        owner: data.owner,
        name: data.name,
        description: data.description,
        languages: data.languages,
        frameworks: data.frameworks,
        fileTree: data.fileTree,
        branches: data.branches || [],
        currentBranch: data.currentBranch || data.defaultBranch || "main",
        status: "ready",
      }, user.id);

      if (result.data) {
        setRepos(prev => [result.data!, ...prev]);
        setRepoUrl("");
        toast({ title: "Repo added!", description: `${data.owner}/${data.name} is ready to explore.` });
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteRepo(id);
    setRepos(prev => prev.filter(r => r.id !== id));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">AI Repo Tutor</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Paste a public GitHub repo URL to explore, learn, and ask questions about any codebase.
        </p>
      </div>

      {/* Add repo */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex gap-2">
            <Input
              placeholder="https://github.com/owner/repo"
              value={repoUrl}
              onChange={e => setRepoUrl(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleAdd()}
              disabled={loading}
            />
            <Button onClick={handleAdd} disabled={loading || !repoUrl.trim()}>
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span className="ml-1">Add</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Repo list */}
      {fetching ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      ) : repos.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <GitBranch className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p>No repos yet. Add a public GitHub repo URL above to get started.</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {repos.map(repo => (
            <Card
              key={repo.id}
              className="cursor-pointer hover:border-primary/40 transition-colors"
              onClick={() => navigate(`/tutor/${repo.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-base flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="truncate">{repo.owner}/{repo.name}</span>
                    </CardTitle>
                    {repo.description && (
                      <CardDescription className="mt-1 line-clamp-2">{repo.description}</CardDescription>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={e => { e.stopPropagation(); handleDelete(repo.id); }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-1.5">
                  {repo.languages.slice(0, 5).map(l => (
                    <Badge key={l} variant="secondary" className="text-xs">{l}</Badge>
                  ))}
                  {repo.frameworks.map(f => (
                    <Badge key={f} variant="outline" className="text-xs">{f}</Badge>
                  ))}
                  <Badge variant="outline" className="text-xs">{repo.fileTree.length} files</Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
