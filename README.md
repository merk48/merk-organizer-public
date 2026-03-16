# 🧠 Merk Organizer

**A personal productivity operating system for learners, builders, and focused achievers.**

> Stop juggling between 10 different apps. Merk Organizer unifies your courses, projects, daily planning, focus sessions, sprint management, and AI-powered code learning — all in one place.

---

## 🎯 Why Merk Exists

Modern knowledge workers and self-learners face a painful fragmentation problem:

- **Courses** are tracked in spreadsheets or forgotten browser tabs
- **Projects** live in Notion, but daily tasks are in Todoist
- **Focus sessions** need a separate app like Forest
- **Sprint planning** requires Jira — overkill for personal use
- **Learning a new codebase** means hours of reading with no guidance

**Merk Organizer solves this by combining everything into a single, opinionated system** designed for people who learn by building and build by learning.

---

## ✨ Features

### 📊 Dashboard

A bird's-eye view of your entire workflow. See stats for courses, projects, and other items at a glance. Track overall task completion with a progress bar and quickly access recently updated items.

**Problem solved:** No more switching between apps to understand "where am I at?"

---

### 📅 Today Page — Daily Task Management

A date-aware daily planner that combines two types of tasks:

- **Linked tasks** — pulled from your courses/projects and flagged for today
- **Standalone tasks** — quick one-off items for the day

Features include:

- 🔄 **Recurring templates** — auto-apply daily/weekly tasks (e.g., "Morning review", "Exercise")
- ⏰ **Scheduled times** — assign specific times to tasks
- ↔️ **Transfer to tomorrow/yesterday** — easily reschedule tasks
- 🔀 **Drag & drop reordering** — prioritize your day with DnD
- ✅ **3-state status** — Todo → In Progress → Done
- 📱 **Mobile scroll mode** — toggle between drag and scroll on mobile

**Problem solved:** "What should I work on today?" is answered instantly.

---

### 🗂️ Kanban Board

A full drag-and-drop Kanban board showing all your tasks across three columns: **To-Do**, **In Progress**, and **Done**.

Filters include:

- **Category filter** — show only courses, projects, or other
- **Today filter** — focus only on today's flagged tasks
- **Sprint filter** — view tasks assigned to a specific sprint

**Problem solved:** Visual overview of all task statuses across every project and course.

---

### ⚡ Sprints (Jira-style)

Personal sprint management inspired by Jira but simplified for individual use:

- Create sprints with **title, goal, start/end dates**
- Three sprint states: **Planning → Active → Completed**
- **Sprint detail page** with a dedicated Kanban board
- Assign/unassign tasks from any project or course to a sprint
- Track sprint progress with done/total counters

**Problem solved:** Time-boxed focus periods without the enterprise bloat of Jira.

---

### 📚 Courses

Track online courses, tutorials, and learning paths:

- Organize with **sections** (chapters, modules)
- Break down each section into **checklist tasks**
- Track completion percentage per course
- Tag courses for easy filtering
- **Convert sections to standalone courses** for deeper breakdown

**Problem solved:** Never lose track of where you left off in a course.

---

### 🔨 Projects

Manage personal or side projects with the same section + task structure:

- Group tasks into logical sections
- Track progress with completion percentages
- Use **project templates** to bootstrap new projects from proven structures
- Tag and categorize projects

**Problem solved:** Personal project management without the overhead of enterprise tools.

---

### 📦 Other

A catch-all category for items that don't fit courses or projects — books, research, certifications, habits, or anything else you want to track with sections and tasks.

**Problem solved:** Flexible tracking for everything that matters.

---

### 🗺️ Roadmaps (Planner)

Create high-level learning or career roadmaps with **milestones**:

- Each milestone can link to existing courses/projects
- Add external resources (URLs, references)
- Reorder milestones to define your path

**Problem solved:** See the big picture of where you're heading.

---

### 📋 Project Templates

Save and reuse project structures:

- Define template sections and tasks
- Import templates when creating new projects
- Share common patterns across multiple projects

**Problem solved:** Stop recreating the same project structure every time.

---

### 📝 Notes

A simple, fast note-taking space:

- Create, edit, and delete notes
- Auto-saves content
- Sorted by last updated

**Problem solved:** Quick capture without leaving the app.

---

### 🌲 Forest — Focus Timer

A gamified focus timer inspired by the Forest app:

- **Timer mode** — set a duration (15m, 30m, 45m, 1h, 2h, or custom)
- **Stopwatch mode** — open-ended focus sessions
- **Tree growth visualization** — watch your tree grow from seed → sprout → growing → full
- **Tree types** — choose between Pine 🌲 and Sakura 🌸
- **Tags** — categorize sessions (Study, Work, Sport, Other)
- **Day modes** — Normal or "Merk" mode for custom day boundaries
- **Session history** — view all sessions for the day
- **Overview page** — analytics with charts showing focus trends over time

**Problem solved:** Stay focused and build a visual record of your deep work.

---

### 🎓 AI GitHub Tutor

An AI-powered learning assistant for understanding any public GitHub repository:

- **Add any public repo** by URL
- **Auto-fetches** file tree, languages, frameworks, and branches
- **Architecture analysis** — AI generates a concise architecture summary
- **Learning roadmap** — AI creates 6-8 structured modules with exercises
- **File explorer** — browse and read any file with syntax highlighting
- **File explanation** — AI explains any file's purpose, functions, and connections
- **Code evaluation** — score repositories and individual files (0-100) against best practices
- **README generator** — AI creates professional README.md files
- **RAG-powered chat** — ask questions about the codebase with file citations
- **Branch switching** — explore different branches of a repo
- **Multi-file context** — select multiple files to include in your chat context
- **Streaming responses** — real-time AI output with beautiful markdown rendering

**Problem solved:** Learn any codebase 10x faster with AI guidance instead of aimless reading.

---

### ✂️ Task Clipboard (Copy/Paste/Cut)

Move tasks efficiently between projects, courses, and categories:

- **Right-click context menu** — Copy, Cut, Duplicate, or Delete individual tasks
- **Multi-select + toolbar** — bulk operations across tasks
- **Paste dialog** — choose destination section when pasting
- Works across all categories (courses, projects, other)

**Problem solved:** Reorganizing tasks between projects is no longer painful.

---

### 🏷️ Tag Editing

Edit tags for any project, course, or item:

- Add/remove tags inline
- Tags are used for filtering and organization

**Problem solved:** Keep your items organized and searchable.

---

### 🔐 Authentication

Secure user authentication powered by Clerk:

- Email/password sign-up and sign-in
- Social login support
- User profile with avatar
- Session management

---

## 🛠️ Tech Stack

| Layer                 | Technology                                |
| --------------------- | ----------------------------------------- |
| **Framework**         | React 18 + TypeScript                     |
| **Build Tool**        | Vite                                      |
| **Styling**           | Tailwind CSS + shadcn/ui                  |
| **State Management**  | React Context + TanStack Query            |
| **Drag & Drop**       | @dnd-kit                                  |
| **Animations**        | Framer Motion                             |
| **Authentication**    | Clerk                                     |
| **Database**          | Supabase (PostgreSQL)                     |
| **Backend Functions** | Supabase Edge Functions (Deno)            |
| **AI Integration**    | Lovable AI Gateway (Gemini, GPT)          |
| **Markdown**          | react-markdown + react-syntax-highlighter |
| **Routing**           | React Router v6                           |

---

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/              # shadcn/ui primitives
│   ├── forest/          # Forest timer tree visualizations
│   ├── AppLayout.tsx     # Main sidebar + navigation layout
│   ├── ChecklistItem.tsx # Task row component
│   ├── ItemDetailPage.tsx# Shared detail page for courses/projects/other
│   ├── ItemListPage.tsx  # Shared list page for categories
│   ├── MarkdownRenderer.tsx # AI response markdown rendering
│   ├── TaskClipboard.tsx # Copy/paste/cut task system
│   └── ...
├── context/             # React contexts
│   ├── AppContext.tsx    # Global app state (items, tasks, sprints)
│   ├── ForestTimerContext.tsx # Focus timer state
│   └── UserProfileContext.tsx # User profile state
├── lib/
│   └── apis/            # Supabase API layer
│       ├── itemsApi.ts
│       ├── checklistItemsApi.ts
│       ├── sprintsApi.ts
│       ├── tutorApi.ts
│       └── ...
├── pages/               # Route pages
│   ├── Dashboard.tsx
│   ├── TodayPage.tsx
│   ├── BoardPage.tsx
│   ├── SprintsPage.tsx
│   ├── ForestPage.tsx
│   ├── TutorPage.tsx
│   └── ...
└── types/               # TypeScript type definitions

supabase/
├── functions/           # Edge Functions
│   ├── tutor-chat/      # AI chat with repo context
│   ├── tutor-fetch-file/# GitHub file content fetcher
│   ├── tutor-fetch-repo/# GitHub repo metadata fetcher
│   ├── generate-tasks/  # AI task generation
│   └── youtube-fetch/   # YouTube metadata fetcher
└── config.toml          # Supabase configuration
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ (recommended: use [nvm](https://github.com/nvm-sh/nvm))
- npm or bun

### Installation

```bash
# Clone the repository
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>

# Install dependencies
npm install

# Start the development server
npm run dev
```

### Environment Variables

The following environment variables are configured automatically:

- `VITE_SUPABASE_URL` — Backend API URL
- `VITE_SUPABASE_PUBLISHABLE_KEY` — Backend public key
- `VITE_CLERK_PUBLISHABLE_KEY` — Authentication public key

---

## 📊 Database Schema

The app uses the following main tables:

| Table                                                    | Purpose                                    |
| -------------------------------------------------------- | ------------------------------------------ |
| `items`                                                  | Courses, projects, and other tracked items |
| `sections`                                               | Organizational groups within items         |
| `checklist_items`                                        | Individual tasks within sections           |
| `daily_tasks`                                            | Standalone daily tasks                     |
| `template_tasks`                                         | Recurring task templates                   |
| `sprints`                                                | Sprint containers with goals and dates     |
| `notes`                                                  | Quick notes                                |
| `plans` / `plan_milestones`                              | Roadmap planning                           |
| `project_templates`                                      | Reusable project structures                |
| `focus_sessions` / `forest_day_state`                    | Focus timer data                           |
| `tutor_repos` / `tutor_chat_messages` / `tutor_roadmaps` | AI Tutor data                              |

All tables are protected with Row-Level Security (RLS) policies ensuring users can only access their own data.

---

## 📄 License

This project is private and proprietary.

---
