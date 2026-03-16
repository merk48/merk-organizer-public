import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useUser } from "@clerk/clerk-react";
import { supabase } from "@/integrations/supabase/client";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import {
  fetchRepo, fetchChatMessages, saveChatMessage, clearChat,
  fetchRoadmap, saveRoadmap, updateRoadmap, fetchFileContent, updateRepo,
  TutorRepo, TutorChatMessage, TutorRoadmap, RoadmapModule,
} from "@/lib/apis/tutorApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ArrowLeft, Send, Loader2, FileText, MessageSquare, Map, FolderOpen,
  ChevronRight, ChevronDown, File, Folder, BookOpen, RefreshCw, Trash2, Sparkles,
  GitBranch, Award, FileDown, Paperclip, X, Check,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// ── Streaming helper ─────────────────────────────────────────────────────────
async function streamChat(body: any, onDelta: (t: string) => void, onDone: () => void) {
  const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/tutor-chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
    },
    body: JSON.stringify(body),
  });
  if (!resp.ok || !resp.body) {
    const err = await resp.json().catch(() => ({}));
    throw new Error(err.error || `Stream failed: ${resp.status}`);
  }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  let done = false;
  while (!done) {
    const { done: rd, value } = await reader.read();
    if (rd) break;
    buf += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) !== -1) {
      let line = buf.slice(0, nl);
      buf = buf.slice(nl + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const json = line.slice(6).trim();
      if (json === "[DONE]") { done = true; break; }
      try {
        const p = JSON.parse(json);
        const c = p.choices?.[0]?.delta?.content;
        if (c) onDelta(c);
      } catch { buf = line + "\n" + buf; break; }
    }
  }
  onDone();
}

// ── File tree component ──────────────────────────────────────────────────────
function FileTreeNode({ node, onSelect, depth = 0, selectedFiles, onToggleFile }: {
  node: any; onSelect: (path: string) => void; depth?: number;
  selectedFiles?: Set<string>; onToggleFile?: (path: string) => void;
}) {
  const [open, setOpen] = useState(depth < 1);
  if (node.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className="flex items-center gap-1 w-full text-left px-2 py-1 hover:bg-muted/50 rounded text-sm"
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
        >
          {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <Folder className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="truncate">{node.name}</span>
        </button>
        {open && node.children.map((c: any) => (
          <FileTreeNode key={c.path || c.name} node={c} onSelect={onSelect} depth={depth + 1}
            selectedFiles={selectedFiles} onToggleFile={onToggleFile} />
        ))}
      </div>
    );
  }
  const isSelected = selectedFiles?.has(node.path);
  return (
    <button
      onClick={() => onSelect(node.path)}
      className={`flex items-center gap-1 w-full text-left px-2 py-1 hover:bg-muted/50 rounded text-sm ${isSelected ? "bg-primary/10" : ""}`}
      style={{ paddingLeft: `${depth * 12 + 8}px` }}
    >
      {onToggleFile && (
        <Checkbox checked={isSelected} onCheckedChange={() => onToggleFile(node.path)} className="w-3 h-3 mr-0.5" />
      )}
      <File className="w-3.5 h-3.5 text-muted-foreground" />
      <span className="truncate">{node.name}</span>
    </button>
  );
}

function buildTree(files: { path: string; size: number }[]) {
  const root: any = { name: "/", children: [], path: "" };
  for (const f of files) {
    const parts = f.path.split("/");
    let cur = root;
    for (let i = 0; i < parts.length; i++) {
      if (i === parts.length - 1) {
        cur.children.push({ name: parts[i], path: f.path, size: f.size });
      } else {
        let child = cur.children.find((c: any) => c.name === parts[i] && c.children);
        if (!child) {
          child = { name: parts[i], children: [], path: parts.slice(0, i + 1).join("/") };
          cur.children.push(child);
        }
        cur = child;
      }
    }
  }
  const sortChildren = (node: any) => {
    if (!node.children) return;
    node.children.sort((a: any, b: any) => {
      if (a.children && !b.children) return -1;
      if (!a.children && b.children) return 1;
      return a.name.localeCompare(b.name);
    });
    node.children.forEach(sortChildren);
  };
  sortChildren(root);
  return root;
}

// ── File picker for chat ─────────────────────────────────────────────────────
function ChatFilePicker({ files, selected, onToggle, onClose }: {
  files: { path: string; size: number }[];
  selected: Set<string>;
  onToggle: (path: string) => void;
  onClose: () => void;
}) {
  const [search, setSearch] = useState("");
  const filtered = files.filter(f => f.path.toLowerCase().includes(search.toLowerCase())).slice(0, 50);
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-foreground">Attach files to your message</span>
        <Button variant="ghost" size="icon" className="w-6 h-6" onClick={onClose}><X className="w-3 h-3" /></Button>
      </div>
      <Input placeholder="Search files..." value={search} onChange={e => setSearch(e.target.value)} className="h-7 text-xs" />
      <ScrollArea className="h-40">
        {filtered.map(f => (
          <button key={f.path} onClick={() => onToggle(f.path)}
            className={`flex items-center gap-2 w-full text-left px-2 py-1 rounded text-xs hover:bg-muted/50 ${selected.has(f.path) ? "bg-primary/10" : ""}`}>
            {selected.has(f.path) ? <Check className="w-3 h-3 text-primary" /> : <File className="w-3 h-3 text-muted-foreground" />}
            <span className="truncate">{f.path}</span>
          </button>
        ))}
      </ScrollArea>
      {selected.size > 0 && (
        <p className="text-xs text-muted-foreground">{selected.size} file(s) selected</p>
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────
export default function TutorRepoPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useUser();
  const { toast } = useToast();

  const [repo, setRepo] = useState<TutorRepo | null>(null);
  const [messages, setMessages] = useState<TutorChatMessage[]>([]);
  const [roadmap, setRoadmap] = useState<TutorRoadmap | null>(null);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileContent, setFileContent] = useState<string | null>(null);
  const [loadingFile, setLoadingFile] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [explanation, setExplanation] = useState("");
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [generatingArchitecture, setGeneratingArchitecture] = useState(false);
  const [switchingBranch, setSwitchingBranch] = useState(false);
  // Evaluate
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState("");
  const [evaluatingFile, setEvaluatingFile] = useState(false);
  const [fileEvaluation, setFileEvaluation] = useState("");
  // README
  const [generatingReadme, setGeneratingReadme] = useState(false);
  const [readmeContent, setReadmeContent] = useState("");
  // Chat file references
  const [chatFiles, setChatFiles] = useState<Set<string>>(new Set());
  const [showFilePicker, setShowFilePicker] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (id && user?.id) {
      fetchRepo(id).then(r => setRepo(r.data));
      fetchChatMessages(id).then(r => setMessages(r.data || []));
      fetchRoadmap(id).then(r => setRoadmap(r.data));
    }
  }, [id, user?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  const repoContext = repo ? `Repo: ${repo.owner}/${repo.name}\nBranch: ${repo.currentBranch}\nDescription: ${repo.description}\nLanguages: ${repo.languages.join(", ")}\nFrameworks: ${repo.frameworks.join(", ")}\nFiles (${repo.fileTree.length}): ${repo.fileTree.slice(0, 100).map(f => f.path).join(", ")}${repo.fileTree.length > 100 ? "... and more" : ""}${repo.architectureSummary ? `\n\nArchitecture:\n${repo.architectureSummary}` : ""}` : "";

  // ── Branch switching ─────────────────────────────────────────────────────
  const handleBranchSwitch = async (branch: string) => {
    if (!repo || !user?.id || switchingBranch) return;
    setSwitchingBranch(true);
    try {
      const { data, error } = await supabase.functions.invoke("tutor-fetch-repo", {
        body: { repoUrl: repo.repoUrl, branch },
      });
      if (error || data?.error) throw new Error(data?.error || "Failed to fetch branch");
      await updateRepo(repo.id, {
        fileTree: data.fileTree,
        languages: data.languages,
        frameworks: data.frameworks,
        currentBranch: branch,
      });
      setRepo(prev => prev ? {
        ...prev, fileTree: data.fileTree, languages: data.languages,
        frameworks: ([...new Set(data.frameworks)] as string[]), currentBranch: branch,
      } : null);
      setSelectedFile(null);
      setFileContent(null);
      setExplanation("");
      toast({ title: "Branch switched", description: `Now viewing ${branch}` });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSwitchingBranch(false);
    }
  };

  // ── Chat with file references ────────────────────────────────────────────
  const handleSend = async () => {
    if (!input.trim() || streaming || !repo || !user?.id) return;
    
    // Build context with attached files
    let fileContext = "";
    if (chatFiles.size > 0) {
      const filePaths = Array.from(chatFiles);
      const contents = await Promise.all(
        filePaths.map(async path => {
          try {
            const { data } = await fetchFileContent(repo.owner, repo.name, path, repo.currentBranch);
            return `File: ${path}\n\`\`\`\n${data?.content?.slice(0, 4000) || "Could not fetch"}\n\`\`\``;
          } catch { return `File: ${path}\n(Could not fetch)`; }
        })
      );
      fileContext = "\n\nReferenced files:\n" + contents.join("\n\n");
    }
    
    const userContent = chatFiles.size > 0
      ? `${input.trim()}\n\n[Attached files: ${Array.from(chatFiles).join(", ")}]`
      : input.trim();
    
    const userMsg: TutorChatMessage = {
      id: crypto.randomUUID(), repoId: repo.id, role: "user", content: userContent, citations: [], createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setChatFiles(new Set());
    setShowFilePicker(false);
    setStreaming(true);
    saveChatMessage({ repoId: repo.id, role: "user", content: userContent }, user.id);

    let assistantContent = "";
    const assistantId = crypto.randomUUID();
    const upsert = (chunk: string) => {
      assistantContent += chunk;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (last?.role === "assistant" && last.id === assistantId) {
          return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
        }
        return [...prev, { id: assistantId, repoId: repo.id, role: "assistant", content: assistantContent, citations: [], createdAt: new Date().toISOString() }];
      });
    };

    try {
      const allMessages = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));
      const contextWithFiles = repoContext + fileContext;
      await streamChat(
        { messages: allMessages, repoContext: contextWithFiles, action: "chat" },
        upsert,
        () => {
          setStreaming(false);
          saveChatMessage({ repoId: repo.id, role: "assistant", content: assistantContent }, user.id);
        },
      );
    } catch (e: any) {
      setStreaming(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const handleFileSelect = async (path: string) => {
    if (!repo) return;
    setSelectedFile(path);
    setFileContent(null);
    setExplanation("");
    setFileEvaluation("");
    setLoadingFile(true);
    try {
      const { data, error } = await fetchFileContent(repo.owner, repo.name, path, repo.currentBranch);
      if (error || data?.error) throw new Error(data?.error || "Failed to fetch file");
      setFileContent(data.content);
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setLoadingFile(false);
    }
  };

  const handleExplainFile = async () => {
    if (!fileContent || !selectedFile || !repo || explaining) return;
    setExplaining(true);
    setExplanation("");
    const contextWithFile = `${repoContext}\n\nFile being explained: ${selectedFile}\n\`\`\`\n${fileContent.slice(0, 8000)}\n\`\`\``;
    try {
      await streamChat(
        { messages: [{ role: "user", content: `Explain this file: ${selectedFile}` }], repoContext: contextWithFile, action: "explain-file" },
        chunk => setExplanation(prev => prev + chunk),
        () => setExplaining(false),
      );
    } catch (e: any) {
      setExplaining(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  // ── Evaluate file ────────────────────────────────────────────────────────
  const handleEvaluateFile = async () => {
    if (!fileContent || !selectedFile || !repo || evaluatingFile) return;
    setEvaluatingFile(true);
    setFileEvaluation("");
    const contextWithFile = `${repoContext}\n\nFile being evaluated: ${selectedFile}\n\`\`\`\n${fileContent.slice(0, 8000)}\n\`\`\``;
    try {
      await streamChat(
        { messages: [{ role: "user", content: `Evaluate this file: ${selectedFile}` }], repoContext: contextWithFile, action: "evaluate-file" },
        chunk => setFileEvaluation(prev => prev + chunk),
        () => setEvaluatingFile(false),
      );
    } catch (e: any) {
      setEvaluatingFile(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  // ── Evaluate entire repo ─────────────────────────────────────────────────
  const handleEvaluateRepo = async () => {
    if (!repo || evaluating) return;
    setEvaluating(true);
    setEvaluation("");
    try {
      await streamChat(
        { messages: [{ role: "user", content: "Evaluate this entire repository against modern industry standards." }], repoContext, action: "evaluate" },
        chunk => setEvaluation(prev => prev + chunk),
        () => setEvaluating(false),
      );
    } catch (e: any) {
      setEvaluating(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  // ── Generate README ──────────────────────────────────────────────────────
  const handleGenerateReadme = async () => {
    if (!repo || generatingReadme) return;
    setGeneratingReadme(true);
    setReadmeContent("");
    try {
      await streamChat(
        { messages: [{ role: "user", content: "Generate a professional README.md for this repository." }], repoContext, action: "generate-readme" },
        chunk => setReadmeContent(prev => prev + chunk),
        () => setGeneratingReadme(false),
      );
    } catch (e: any) {
      setGeneratingReadme(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const handleGenerateArchitecture = async () => {
    if (!repo || !user?.id || generatingArchitecture) return;
    setGeneratingArchitecture(true);
    let arch = "";
    try {
      await streamChat(
        { messages: [{ role: "user", content: "Analyze the architecture of this repository." }], repoContext, action: "architecture" },
        chunk => { arch += chunk; setRepo(prev => prev ? { ...prev, architectureSummary: arch } : null); },
        async () => {
          setGeneratingArchitecture(false);
          await updateRepo(repo.id, { architectureSummary: arch });
        },
      );
    } catch (e: any) {
      setGeneratingArchitecture(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const handleGenerateRoadmap = async () => {
    if (!repo || !user?.id || generatingRoadmap) return;
    setGeneratingRoadmap(true);
    let raw = "";
    try {
      await streamChat(
        { messages: [{ role: "user", content: "Generate a learning roadmap for this repository." }], repoContext, action: "generate-roadmap" },
        chunk => { raw += chunk; },
        async () => {
          setGeneratingRoadmap(false);
          try {
            const jsonMatch = raw.match(/\[[\s\S]*\]/);
            if (jsonMatch) {
              const modules: RoadmapModule[] = JSON.parse(jsonMatch[0]);
              const result = await saveRoadmap(repo.id, modules, user.id);
              if (result.data) setRoadmap(result.data);
            }
          } catch {
            toast({ title: "Error", description: "Failed to parse roadmap. Try again.", variant: "destructive" });
          }
        },
      );
    } catch (e: any) {
      setGeneratingRoadmap(false);
      toast({ title: "Error", description: e.message, variant: "destructive" });
    }
  };

  const toggleModule = async (idx: number) => {
    if (!roadmap) return;
    const updated = roadmap.modules.map((m, i) => i === idx ? { ...m, completed: !m.completed } : m);
    setRoadmap({ ...roadmap, modules: updated });
    await updateRoadmap(roadmap.id, updated);
  };

  const toggleChatFile = (path: string) => {
    setChatFiles(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path); else next.add(path);
      return next;
    });
  };

  const copyReadme = () => {
    navigator.clipboard.writeText(readmeContent);
    toast({ title: "Copied!", description: "README copied to clipboard." });
  };

  if (!repo) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const tree = buildTree(repo.fileTree);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/tutor")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-foreground truncate">{repo.owner}/{repo.name}</h1>
          {repo.description && <p className="text-sm text-muted-foreground truncate">{repo.description}</p>}
        </div>
        {/* Branch selector */}
        {repo.branches.length > 0 && (
          <Select value={repo.currentBranch} onValueChange={handleBranchSwitch} disabled={switchingBranch}>
            <SelectTrigger className="w-44 h-8 text-xs">
              {switchingBranch ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <GitBranch className="w-3 h-3 mr-1" />}
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {repo.branches.map(b => (
                <SelectItem key={b} value={b} className="text-xs">{b}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="flex gap-1.5 flex-wrap">
          {repo.languages.slice(0, 3).map(l => <Badge key={l} variant="secondary" className="text-xs">{l}</Badge>)}
          {repo.frameworks.map(f => <Badge key={f} variant="outline" className="text-xs">{f}</Badge>)}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="chat"><MessageSquare className="w-3.5 h-3.5 mr-1" />Chat</TabsTrigger>
          <TabsTrigger value="files"><FolderOpen className="w-3.5 h-3.5 mr-1" />Files</TabsTrigger>
          <TabsTrigger value="roadmap"><Map className="w-3.5 h-3.5 mr-1" />Roadmap</TabsTrigger>
          <TabsTrigger value="overview"><BookOpen className="w-3.5 h-3.5 mr-1" />Overview</TabsTrigger>
          <TabsTrigger value="evaluate"><Award className="w-3.5 h-3.5 mr-1" />Evaluate</TabsTrigger>
          <TabsTrigger value="readme"><FileDown className="w-3.5 h-3.5 mr-1" />README</TabsTrigger>
        </TabsList>

        {/* Chat tab */}
        <TabsContent value="chat" className="mt-4">
          <Card className="h-[60vh] flex flex-col">
            <ScrollArea className="flex-1 p-4">
              {messages.length === 0 && (
                <div className="text-center py-8 text-muted-foreground text-sm">
                  <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p>Ask anything about this repo. Attach files for context using the 📎 button.</p>
                  <div className="mt-3 flex flex-wrap gap-2 justify-center">
                    {["How does authentication work?", "What's the main entrypoint?", "Explain the folder structure"].map(q => (
                      <Button key={q} variant="outline" size="sm" className="text-xs" onClick={() => setInput(q)}>
                        {q}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map(m => (
                <div key={m.id} className={`mb-3 ${m.role === "user" ? "text-right" : ""}`}>
                  <div className={`inline-block max-w-[85%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted/50 text-foreground"}`}>
                    {m.role === "assistant" ? (
                      <MarkdownRenderer content={m.content} />
                    ) : (
                      <pre className="whitespace-pre-wrap font-sans">{m.content}</pre>
                    )}
                  </div>
                </div>
              ))}
              {streaming && <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />}
              <div ref={chatEndRef} />
            </ScrollArea>
            {/* Attached files badges */}
            {chatFiles.size > 0 && (
              <div className="px-3 pt-2 flex flex-wrap gap-1">
                {Array.from(chatFiles).map(f => (
                  <Badge key={f} variant="secondary" className="text-xs gap-1">
                    <FileText className="w-2.5 h-2.5" />{f.split("/").pop()}
                    <button onClick={() => toggleChatFile(f)}><X className="w-2.5 h-2.5" /></button>
                  </Badge>
                ))}
              </div>
            )}
            {/* File picker popover */}
            {showFilePicker && (
              <div className="px-3 pb-2">
                <Card className="p-3">
                  <ChatFilePicker files={repo.fileTree} selected={chatFiles} onToggle={toggleChatFile} onClose={() => setShowFilePicker(false)} />
                </Card>
              </div>
            )}
            <div className="p-3 border-t border-border flex gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="icon" className="shrink-0" onClick={() => setShowFilePicker(!showFilePicker)}>
                    <Paperclip className="w-4 h-4" />
                  </Button>
                </PopoverTrigger>
              </Popover>
              <Input
                placeholder="Ask about this repo..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
                disabled={streaming}
              />
              <Button onClick={handleSend} disabled={streaming || !input.trim()} size="icon">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </Card>
          {messages.length > 0 && (
            <div className="flex justify-end mt-2">
              <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={async () => {
                await clearChat(repo.id);
                setMessages([]);
              }}>
                <Trash2 className="w-3 h-3 mr-1" />Clear chat
              </Button>
            </div>
          )}
        </TabsContent>

        {/* Files tab */}
        <TabsContent value="files" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="md:col-span-1">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">File Explorer</CardTitle>
              </CardHeader>
              <ScrollArea className="h-[55vh]">
                <div className="px-2 pb-2">
                  {tree.children?.map((node: any) => (
                    <FileTreeNode key={node.path || node.name} node={node} onSelect={handleFileSelect} />
                  ))}
                </div>
              </ScrollArea>
            </Card>
            <Card className="md:col-span-2">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm truncate">{selectedFile || "Select a file"}</CardTitle>
                  {selectedFile && fileContent && (
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" onClick={handleExplainFile} disabled={explaining}>
                        {explaining ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
                        Explain
                      </Button>
                      <Button size="sm" variant="outline" onClick={handleEvaluateFile} disabled={evaluatingFile}>
                        {evaluatingFile ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Award className="w-3 h-3 mr-1" />}
                        Evaluate
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <ScrollArea className="h-[55vh]">
                <div className="px-4 pb-4">
                  {loadingFile && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground mx-auto mt-8" />}
                  {!loadingFile && !selectedFile && (
                    <p className="text-sm text-muted-foreground text-center mt-8">Click a file to view its contents</p>
                  )}
                  {fileContent && (
                    <pre className="text-xs bg-muted/50 p-3 rounded overflow-x-auto whitespace-pre font-mono leading-relaxed">
                      {fileContent}
                    </pre>
                  )}
                  {explanation && (
                    <div className="mt-4 p-3 border border-border rounded-lg bg-card">
                      <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5" />AI Explanation
                      </h4>
                      <MarkdownRenderer content={explanation} />
                    </div>
                  )}
                  {fileEvaluation && (
                    <div className="mt-4 p-3 border border-border rounded-lg bg-card">
                      <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                        <Award className="w-3.5 h-3.5" />File Evaluation
                      </h4>
                      <MarkdownRenderer content={fileEvaluation} />
                    </div>
                  )}
                </div>
              </ScrollArea>
            </Card>
          </div>
        </TabsContent>

        {/* Roadmap tab */}
        <TabsContent value="roadmap" className="mt-4">
          {!roadmap ? (
            <Card>
              <CardContent className="py-8 text-center">
                <Map className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
                <p className="text-sm text-muted-foreground mb-3">
                  Generate a personalized learning roadmap for this codebase.
                </p>
                <Button onClick={handleGenerateRoadmap} disabled={generatingRoadmap}>
                  {generatingRoadmap ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Sparkles className="w-4 h-4 mr-1" />}
                  Generate Roadmap
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Learning Modules</h3>
                <Button variant="ghost" size="sm" className="text-xs" onClick={handleGenerateRoadmap} disabled={generatingRoadmap}>
                  <RefreshCw className="w-3 h-3 mr-1" />Regenerate
                </Button>
              </div>
              {roadmap.modules.map((mod, i) => (
                <Card key={i} className={mod.completed ? "opacity-60" : ""}>
                  <CardContent className="py-3 px-4">
                    <div className="flex items-start gap-3">
                      <Checkbox checked={mod.completed || false} onCheckedChange={() => toggleModule(i)} className="mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-muted-foreground">#{i + 1}</span>
                          <h4 className={`text-sm font-medium ${mod.completed ? "line-through" : ""}`}>{mod.title}</h4>
                          {mod.estimatedMinutes > 0 && (
                            <Badge variant="outline" className="text-xs">{mod.estimatedMinutes}min</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">{mod.description}</p>
                        {mod.files?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {mod.files.map(f => (
                              <Badge key={f} variant="secondary" className="text-xs cursor-pointer" onClick={() => { setActiveTab("files"); handleFileSelect(f); }}>
                                <FileText className="w-2.5 h-2.5 mr-0.5" />{f.split("/").pop()}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {mod.exercises?.length > 0 && (
                          <div className="mt-2 space-y-1">
                            {mod.exercises.map((ex, j) => (
                              <p key={j} className="text-xs text-muted-foreground">• {ex}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Overview tab */}
        <TabsContent value="overview" className="mt-4">
          <div className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">Architecture Overview</CardTitle>
                  <Button variant="outline" size="sm" onClick={handleGenerateArchitecture} disabled={generatingArchitecture}>
                    {generatingArchitecture ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
                    {repo.architectureSummary ? "Regenerate" : "Generate"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {repo.architectureSummary ? (
                  <MarkdownRenderer content={repo.architectureSummary} />
                ) : (
                  <p className="text-sm text-muted-foreground">Click "Generate" to create an architecture overview using AI.</p>
                )}
              </CardContent>
            </Card>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Languages</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {repo.languages.map(l => <Badge key={l} variant="secondary">{l}</Badge>)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Frameworks</CardTitle></CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1.5">
                    {repo.frameworks.map(f => <Badge key={f} variant="outline">{f}</Badge>)}
                    {repo.frameworks.length === 0 && <p className="text-xs text-muted-foreground">None detected</p>}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Stats</CardTitle></CardHeader>
                <CardContent>
                  <p className="text-sm"><span className="font-medium">{repo.fileTree.length}</span> files</p>
                  <p className="text-sm mt-1"><span className="font-medium">{repo.currentBranch}</span> branch</p>
                  {repo.branches.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">{repo.branches.length} branches available</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Evaluate tab */}
        <TabsContent value="evaluate" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">Codebase Evaluation</CardTitle>
                <Button variant="outline" size="sm" onClick={handleEvaluateRepo} disabled={evaluating}>
                  {evaluating ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Award className="w-3 h-3 mr-1" />}
                  {evaluation ? "Re-evaluate" : "Evaluate Repository"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {evaluation ? (
                <MarkdownRenderer content={evaluation} />
              ) : (
                <div className="text-center py-8">
                  <Award className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
                  <p className="text-sm text-muted-foreground mb-1">
                    Score this codebase against modern industry standards (0-100).
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Evaluates code quality, architecture, security, testing, documentation & more.
                    You can also evaluate individual files from the Files tab.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* README tab */}
        <TabsContent value="readme" className="mt-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm">README Generator</CardTitle>
                <div className="flex gap-1.5">
                  {readmeContent && (
                    <Button variant="outline" size="sm" onClick={copyReadme}>
                      <FileDown className="w-3 h-3 mr-1" />Copy
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={handleGenerateReadme} disabled={generatingReadme}>
                    {generatingReadme ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
                    {readmeContent ? "Regenerate" : "Generate README"}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {readmeContent ? (
                <MarkdownRenderer content={readmeContent} />
              ) : (
                <div className="text-center py-8">
                  <FileDown className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-30" />
                  <p className="text-sm text-muted-foreground mb-1">
                    Generate a professional, modern README.md for this project.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Includes badges, features, setup instructions, project structure, and more.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
