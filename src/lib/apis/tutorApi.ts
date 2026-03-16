import { supabase } from "@/integrations/supabase/client";

// ── Types ────────────────────────────────────────────────────────────────────

export interface TutorRepo {
  id: string;
  userId: string;
  repoUrl: string;
  owner: string;
  name: string;
  description: string;
  languages: string[];
  frameworks: string[];
  fileTree: { path: string; size: number }[];
  architectureSummary: string;
  status: string;
  branches: string[];
  currentBranch: string;
  createdAt: string;
  updatedAt: string;
}

export interface TutorFileSummary {
  id: string;
  repoId: string;
  filePath: string;
  language: string;
  summary: string;
  contentPreview: string;
}

export interface TutorChatMessage {
  id: string;
  repoId: string;
  role: "user" | "assistant";
  content: string;
  citations: any[];
  createdAt: string;
}

export interface RoadmapModule {
  title: string;
  description: string;
  estimatedMinutes: number;
  prerequisites: string[];
  files: string[];
  exercises: string[];
  completed?: boolean;
}

export interface TutorRoadmap {
  id: string;
  repoId: string;
  modules: RoadmapModule[];
  createdAt: string;
}

// ── Repos ────────────────────────────────────────────────────────────────────

export async function fetchRepos(userId: string) {
  const { data, error } = await supabase
    .from("tutor_repos")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return { data: data?.map(mapRepo), error };
}

export async function fetchRepo(id: string) {
  const { data, error } = await supabase
    .from("tutor_repos")
    .select("*")
    .eq("id", id)
    .single();
  return { data: data ? mapRepo(data) : null, error };
}

export async function createRepo(repo: Partial<TutorRepo>, userId: string) {
  const { data, error } = await supabase
    .from("tutor_repos")
    .insert({
      user_id: userId,
      repo_url: repo.repoUrl,
      owner: repo.owner || "",
      name: repo.name || "",
      description: repo.description || "",
      languages: repo.languages || [],
      frameworks: repo.frameworks || [],
      file_tree: repo.fileTree || [],
      architecture_summary: repo.architectureSummary || "",
      status: repo.status || "ready",
      branches: repo.branches || [],
      current_branch: repo.currentBranch || "main",
    })
    .select()
    .single();
  return { data: data ? mapRepo(data) : null, error };
}

export async function updateRepo(id: string, changes: Record<string, any>) {
  const mapped: Record<string, any> = {};
  if (changes.architectureSummary !== undefined) mapped.architecture_summary = changes.architectureSummary;
  if (changes.status !== undefined) mapped.status = changes.status;
  if (changes.fileTree !== undefined) mapped.file_tree = changes.fileTree;
  if (changes.languages !== undefined) mapped.languages = changes.languages;
  if (changes.frameworks !== undefined) mapped.frameworks = changes.frameworks;
  if (changes.branches !== undefined) mapped.branches = changes.branches;
  if (changes.currentBranch !== undefined) mapped.current_branch = changes.currentBranch;
  mapped.updated_at = new Date().toISOString();

  const { error } = await supabase.from("tutor_repos").update(mapped).eq("id", id);
  return { error };
}

export async function deleteRepo(id: string) {
  const { error } = await supabase.from("tutor_repos").delete().eq("id", id);
  return { error };
}

// ── Chat Messages ────────────────────────────────────────────────────────────

export async function fetchChatMessages(repoId: string) {
  const { data, error } = await supabase
    .from("tutor_chat_messages")
    .select("*")
    .eq("repo_id", repoId)
    .order("created_at", { ascending: true });
  return { data: data?.map(mapMessage), error };
}

export async function saveChatMessage(msg: { repoId: string; role: string; content: string; citations?: any[] }, userId: string) {
  const { data, error } = await supabase
    .from("tutor_chat_messages")
    .insert({
      repo_id: msg.repoId,
      user_id: userId,
      role: msg.role,
      content: msg.content,
      citations: msg.citations || [],
    })
    .select()
    .single();
  return { data: data ? mapMessage(data) : null, error };
}

export async function clearChat(repoId: string) {
  const { error } = await supabase.from("tutor_chat_messages").delete().eq("repo_id", repoId);
  return { error };
}

// ── Roadmaps ─────────────────────────────────────────────────────────────────

export async function fetchRoadmap(repoId: string) {
  const { data, error } = await supabase
    .from("tutor_roadmaps")
    .select("*")
    .eq("repo_id", repoId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return { data: data ? mapRoadmap(data) : null, error };
}

export async function saveRoadmap(repoId: string, modules: RoadmapModule[], userId: string) {
  const { data, error } = await supabase
    .from("tutor_roadmaps")
    .insert({ repo_id: repoId, user_id: userId, modules: modules as any })
    .select()
    .single();
  return { data: data ? mapRoadmap(data) : null, error };
}

export async function updateRoadmap(id: string, modules: RoadmapModule[]) {
  const { error } = await supabase
    .from("tutor_roadmaps")
    .update({ modules: modules as any, updated_at: new Date().toISOString() })
    .eq("id", id);
  return { error };
}

// ── File content ─────────────────────────────────────────────────────────────

export async function fetchFileContent(owner: string, repo: string, path: string, branch?: string) {
  const { data, error } = await supabase.functions.invoke("tutor-fetch-file", {
    body: { owner, repo, path, branch },
  });
  return { data, error };
}

// ── Mappers ──────────────────────────────────────────────────────────────────

function mapRepo(d: any): TutorRepo {
  return {
    id: d.id,
    userId: d.user_id,
    repoUrl: d.repo_url,
    owner: d.owner,
    name: d.name,
    description: d.description,
    languages: d.languages || [],
    frameworks: d.frameworks || [],
    fileTree: d.file_tree || [],
    architectureSummary: d.architecture_summary || "",
    status: d.status,
    branches: d.branches || [],
    currentBranch: d.current_branch || "main",
    createdAt: d.created_at,
    updatedAt: d.updated_at,
  };
}

function mapMessage(d: any): TutorChatMessage {
  return {
    id: d.id,
    repoId: d.repo_id,
    role: d.role,
    content: d.content,
    citations: d.citations || [],
    createdAt: d.created_at,
  };
}

function mapRoadmap(d: any): TutorRoadmap {
  return {
    id: d.id,
    repoId: d.repo_id,
    modules: d.modules || [],
    createdAt: d.created_at,
  };
}
