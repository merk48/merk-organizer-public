# Merk Organizer — Complete Feature Documentation

> Page-by-page breakdown of every feature, interaction, and capability.

---

## 📐 Global Layout — `AppLayout`

**Sidebar Navigation (Desktop)**
- Fixed left sidebar (width: 224px) with the app title "Organizer" at the top.
- User profile mini-section below the title showing the user's avatar image and display name (pulled from Clerk auth or local profile).
- 14 navigation links, each with an icon and label:
  1. **Dashboard** (📊 LayoutDashboard icon) — `/`
  2. **Today** (📅 CalendarDays icon) — `/today`
  3. **Board** (🗂️ Columns3 icon) — `/board`
  4. **Sprints** (⚡ Zap icon) — `/sprints`
  5. **Courses** (📚 BookOpen icon) — `/courses`
  6. **Projects** (📁 FolderKanban icon) — `/projects`
  7. **Other** (… MoreHorizontal icon) — `/other`
  8. **Roadmaps** (🗺️ Map icon) — `/planner`
  9. **Templates** (📄 FileText icon) — `/templates`
  10. **Notes** (📝 StickyNote icon) — `/notes`
  11. **Forest** (🌲 TreePine icon) — `/forest`
  12. **AI Tutor** (🎓 GraduationCap icon) — `/tutor`
  13. **My Data** (👤 User icon) — `/my-data`
  14. **Settings** (⚙️ Settings icon) — `/settings`
- Active link is highlighted with the sidebar accent color.
- At the bottom: Clerk `UserButton` component for account management and sign out.

**Mobile Navigation**
- Top header bar with app title and hamburger menu (Menu/X icon toggle).
- Clerk UserButton visible in the header.
- Animated dropdown menu (Framer Motion) showing all 14 navigation links.
- Tapping a link closes the mobile menu automatically.

**Content Area**
- Scrollable main area with max-width 1280px, centered with padding (16px mobile, 32px desktop).

---

## 📊 Dashboard — `/`

**Purpose:** Bird's-eye view of your entire productivity system.

**Stats Cards (3 columns on desktop, 1 column on mobile)**
- **Courses card:** Shows BookOpen icon, total number of courses, labeled "Courses". Links to `/courses`.
- **Projects card:** Shows FolderKanban icon, total project count, labeled "Projects". Links to `/projects`.
- **Other card:** Shows MoreHorizontal icon, total "other" item count, labeled "Other". Links to `/other`.
- Each card has a staggered Framer Motion entrance animation (opacity + vertical slide, 80ms delay between cards).
- Cards have a hover effect: border transitions to `primary/20`.

**Overall Progress Bar**
- Only appears when there are checklist items in the system.
- Shows "Overall Progress" label on the left, `done/total tasks` counter on the right (monospace font).
- Animated progress bar fill (Framer Motion, 800ms ease-out from 0% to current percentage).
- The progress bar uses the app's `progress-bar` CSS classes.

**Recent Items List**
- Heading: "RECENT" in uppercase, small, muted foreground color.
- Shows the 5 most recently updated items (sorted by `updatedAt` descending).
- Each row shows:
  - ✅ CheckCircle2 icon (green accent) if 100% done, or ⭕ Circle icon (gray) if not complete.
  - Item title (truncated if too long).
  - Category badge (styled with `category-badge-course`, `category-badge-project`, or `category-badge-other` CSS classes).
  - Completion percentage in monospace font (only if the item has tasks).
- Clicking a row navigates to the item's detail page (`/courses/:id`, `/projects/:id`, or `/other/:id`).

**Empty State**
- When there are zero items: centered message "Your organizer is empty" with three links: "Add a course", "Add a project", "Add other".

**Loading State**
- Skeleton placeholders: title skeleton, 3 stat card skeletons, progress bar skeleton, 4 item row skeletons.

---

## 📅 Today Page — `/today`

**Purpose:** Date-aware daily planner combining linked project/course tasks with standalone daily tasks.

### Header Section
- **Date navigation:** Left arrow (← previous day), center date display (clickable for calendar picker), right arrow (→ next day).
  - Date display shows a label ("Today", "Yesterday", "Tomorrow", or the weekday name) and formatted date ("Mar 2, 2026") below it.
  - Clicking the date opens a Popover with a full Calendar component for jumping to any date.
- **Right side controls:**
  - Done counter: `done/total` in monospace (e.g., "5/12").
  - **Recurring templates button** (🔄 Repeat icon): Opens the Template Manager Dialog. Shows a badge with the template count if > 0.
  - **Scroll mode toggle** (✋ Hand icon): Only appears on mobile when there are tasks. Toggles between drag-and-drop mode and scroll mode (since DnD conflicts with scrolling on touch devices).
  - **User avatar pill**: Shows the user's avatar and name in a rounded pill.

### Progress Bar
- Only appears when there are tasks for the day.
- Animated fill bar showing percentage of completed tasks.

### Task List
- Animated slide transition (Framer Motion) when navigating between days — slides left/right based on direction.

**Bulk Actions Bar (appears when tasks exist):**
- "✓ Mark all done" button — marks all linked and standalone tasks as done.
- "Clear completed" button (only appears when done count > 0) — removes completed linked items from today and deletes completed standalone tasks.

**Linked Tasks Section (from courses/projects/other):**
- These are `checklistItems` that have their `todayDate` field set to the current date.
- Each linked task row shows:
  - **Drag handle** (GripVertical icon) — for reordering via DnD. Disabled in scroll mode on mobile.
  - **Status icon** (3-state cycle): ⭕ Todo → 🕐 In Progress (yellow) → ✅ Done (green). Clicking cycles through states.
  - **Scheduled time** (optional): Shows time like "09:30" if set. Clicking opens a TimePicker component.
  - **Task title**: Shown with strikethrough + muted color when status is "done".
  - **Parent info**: Category badge (course/project/other) and parent item title. Section name shown after "›" if applicable.
  - **Action buttons** (visible on hover):
    - Clock icon: Opens TimePicker to set/change scheduled time.
    - → Arrow right: Transfer task to tomorrow (moves `todayDate` to next day).
    - ← Arrow left: Transfer task to yesterday.
    - X icon: Remove from today (clears `todayDate`).
- Drag-and-drop reordering within linked tasks using `@dnd-kit` (PointerSensor with 8px distance threshold, TouchSensor with 200ms delay).

**Separator** — horizontal line with "standalone" label between linked and standalone sections (only when both exist).

**Standalone Tasks Section:**
- These are `dailyTasks` — quick one-off tasks tied to a specific date.
- Each standalone task row shows:
  - Drag handle for reordering.
  - Checkbox (filled circle when done, empty when todo).
  - Optional 🔄 Repeat icon if the task was auto-created from a template.
  - Scheduled time (clickable to edit).
  - Task title (strikethrough when done).
  - Action buttons: Transfer to tomorrow, transfer to yesterday, delete (Trash2 icon).
- Drag-and-drop reordering within standalone tasks.
- Sorting priority: Tasks with scheduled times appear first (sorted by time), then by order.

**Add Task Button**
- Full-width dashed border button at the bottom: "+ Add task".
- Opens the **Add Daily Task Dialog**.

### Add Daily Task Dialog
- Modal with a text input for task title.
- Optional scheduled time via TimePicker.
- Press Enter or click "Add" to create.

### Template Manager Dialog
- Shows all recurring task templates.
- Two template types:
  - **Daily** — auto-applied every day.
  - **Weekly** — auto-applied on a specific day of the week (dropdown: Monday–Sunday).
- Features:
  - Add new template: title input, type selector (daily/weekly), day-of-week selector (for weekly).
  - Delete existing templates with trash icon.
  - Templates are auto-applied when navigating to a date (`applyTemplatesForDate` runs in useEffect on date change). If a template's task already exists for that date, it won't be duplicated.

---

## 🗂️ Kanban Board — `/board`

**Purpose:** Visual overview of all task statuses across every project, course, and "other" item.

### Filter Bar (top)
- **Category filter** (4 buttons): All | Courses | Projects | Others — filters which parent items' tasks are shown.
- **View filter** (3 buttons):
  - **All Tasks** — show everything.
  - **Today Only** (with CalendarDays icon) — only show tasks where `todayDate` matches today's date.
  - **Sprint** (with Zap icon) — filters by a selected sprint. When activated, shows a `<select>` dropdown listing all active/planning sprints.

### Three-Column Kanban Board
- **To-Do** column (border: muted-foreground/30)
- **In Progress** column (border: warning/50)
- **Done** column (border: accent/50)
- Each column shows its task count in the header.

**Task Cards** (draggable between columns):
- **Task title** — struck through with muted color when in "Done" column.
- **Badges**: "Today" badge (primary color, CalendarDays icon) if `todayDate` is set. "Sprint" badge (accent color, Zap icon) if `sprintId` is set.
- **Parent link**: Category badge showing `ParentTitle › SectionName` — clickable, navigates to the parent item's detail page.
- **Duration** (monospace) if metadata contains duration info.
- **External link** icon if there's a video URL in metadata.
- **Status action buttons**: Two buttons showing the other two statuses (e.g., a card in "To-Do" shows "→ In Progress" and "→ Done").

**Drag & Drop:**
- Cards can be dragged from one column to another using `@dnd-kit`.
- A DragOverlay shows a floating preview of the card being dragged (primary/30 border, shadow).
- Dropping on a column updates the task's status.

**Summary Footer:**
- Shows: Total count, To-Do count, In Progress count, Done count, and overall completion percentage (monospace).

---

## ⚡ Sprints — `/sprints`

**Purpose:** Personal sprint management for time-boxed focus periods.

### Sprint List Page
- **Header**: "Sprints" title + "New Sprint" button.
- **Sprint groups** displayed in order:
  1. **Active** sprints
  2. **Planning** sprints
  3. **Completed** sprints
- Each group has an uppercase header label.

**Sprint Card (for each sprint):**
- Status badge: "Planning" (gray, Settings2 icon) | "Active" (primary color, Zap icon) | "Completed" (accent, CheckCircle2 icon).
- Sprint title (bold).
- Task stats: `done/total (percent%)` in monospace.
- Sprint goal (one-line truncated, if set).
- Date range: `startDate → endDate` (if set).
- Progress bar (thin, primary-colored fill).
- Clicking navigates to `/sprints/:id`.

**Create Sprint Dialog:**
- Title input (required).
- Goal textarea (optional).
- Start date and end date inputs (date pickers).
- "Create" button (disabled if title is empty).

**Empty State:**
- Zap icon, "No sprints yet" message.

---

## ⚡ Sprint Detail Page — `/sprints/:id`

**Purpose:** Kanban board for a single sprint's tasks with management controls.

### Header
- Back button (→ Sprints list).
- Status badge (Planning/Active/Completed).
- Sprint title.
- Action buttons:
  - **Start** (only in Planning) — transitions to Active.
  - **Complete** (only in Active) — transitions to Completed.
  - **Edit** (Settings2 icon) — opens edit dialog.
  - **Delete** (Trash2 icon, red) — deletes sprint and navigates back.

### Sprint Info
- Goal text (if set).
- Date range (if set).
- Task counter: `done/total done (percent%)`.
- Progress bar.

### "Add from Backlog" Button
- Opens a dialog showing all tasks NOT assigned to any sprint.
- Search input to filter tasks by title.
- Multi-select: click tasks to select them (highlighted with primary border).
- Shows selected count. "Add to Sprint" button assigns selected tasks.
- Each backlog task shows its title and parent item title.

### Kanban Board (identical to main Board)
- Three columns: To-Do, In Progress, Done.
- Drag & drop between columns.
- Each card shows:
  - Task title (strikethrough when done).
  - Parent item link (category badge).
  - Status action buttons.
  - **Remove from sprint** button (X icon) — unassigns task from sprint.

### Edit Sprint Dialog
- Edit title, goal, start date, end date.
- Save button.

---

## 📚 Courses / 🔨 Projects / 📦 Other — `/courses`, `/projects`, `/other`

**Purpose:** List pages for each category of tracked items.

All three pages use the shared `ItemListPage` component with different `category` and `title` props.

### Item List Page
- **Header**: Category title + "New" button (opens Create Item Dialog).
- **Search bar**: Text input with magnifying glass icon. Filters items by title (case-insensitive).
- **Filter tabs**: All | Active | Completed — filters by completion status.
- **Item cards** (sorted by `updatedAt` descending, most recent first):
  - Item title (bold, truncated).
  - Description (one-line truncated, muted color).
  - Up to 2 tag badges.
  - Progress bar with percentage (only if item has tasks).
  - Staggered entrance animation (40ms delay per card).
  - Click navigates to detail page.

**Create Item Dialog:**
- Title input (required).
- Description input (optional).
- Source type selector (manual, playlist, longVideo) — for courses.
- Source URL input (for playlist/longVideo sources).
- Project type selector — for projects.
- "Create" button → creates item and navigates to its detail page.

**Loading State:** 4 skeleton card placeholders.
**Empty State:** "No [category]s yet" with "Create your first [category]" link.

---

## 📚 Item Detail Page — `/courses/:id`, `/projects/:id`, `/other/:id`

**Purpose:** Full detail view for any item with sections, tasks, and management tools.

### Header
- **Back button** (← arrow) — returns to the category list.
- **Title** (editable: click Edit2 icon to enter edit mode, Enter to save, Escape to cancel).
- **Description** (shown below title if set).
- **Delete button** (Trash2 icon) — opens confirmation dialog.

### Metadata Bar
- Category badge (Course/Project/Other).
- Source type label (if set).
- Project type label (if set).
- Tag badges.
- **Edit tags button** (🏷️ Tag icon) — opens EditTagsDialog.
- **Source/Sync button** (Link2 icon) — opens dialog to set source URL/type. If source is set, shows a Sync button (RefreshCw icon) that fetches new items from YouTube playlists/videos.

### Toolbar (scrollable row of action buttons)
- **Bulk Add** (ListPlus icon) — opens BulkAddTasksDialog for pasting multiple tasks at once.
- **AI Generate** (✨ Sparkles icon) — opens AIGenerateTasksDialog to generate tasks using AI.
- **Import Template** (FileDown icon) — opens ImportTemplateDialog to import sections/tasks from a project template.
- **Move Tasks** (ArrowRightLeft icon) — toggles bulk move mode (select tasks → choose destination section → move).
- **Delete Tasks** (Trash2 icon) — toggles bulk delete mode (select tasks → delete selected).
- **Copy** (Copy icon) — bulk copy: select tasks → copies to clipboard.
- **Cut** (Scissors icon) — bulk cut: select tasks → cuts to clipboard.
- **Paste** (ClipboardPaste icon, only visible when clipboard has items) — opens PasteTasksDialog to paste clipboard tasks into a section.

### Status Filter
- Tabs: All | Todo | In Progress | Done — filters visible tasks by status.

### Progress Bar
- Shows overall completion for this item: `done/total` with percentage.

### Sections (collapsible, sortable)
- Each section has:
  - **Drag handle** (GripVertical) for reordering sections via DnD.
  - **Section title** (editable: click Edit2, inline input, Enter to save).
  - **Task count** (monospace).
  - **Actions** (visible on hover):
    - ➕ Add task button.
    - 📖 Convert to Course button (BookOpen icon) — opens ConvertSectionToCourseDialog.
    - 📋 Duplicate Section button.
    - 🗑️ Delete Section (with confirmation dialog).

### Tasks (within sections or unsectioned)
- Each task row shows:
  - **Drag handle** for reordering/moving between sections.
  - **Status icon** (3-state cycle: Todo → In Progress → Done).
  - **Task title** (editable inline on click: Enter to save, Escape to cancel). Strikethrough when done.
  - **Description** (expandable, shown below title if set).
  - **Today flag** (📅 CalendarDays icon) — click to toggle adding/removing from today's date.
  - **Sprint assignment** (⚡ Zap badge) if assigned to a sprint.
  - **External link** (if metadata contains video URL).
  - **Duration** (if set in metadata).
  - **Context menu** (right-click): Copy, Cut, Duplicate, Delete.

### Task DnD (Cross-Section)
- Tasks can be dragged between sections and the "unsectioned" area.
- Uses `@dnd-kit` with `pointerWithin` collision detection.
- Dropping on a different section moves the task to that section.
- Dropping within the same section reorders.

### Section DnD
- Sections can be reordered by dragging their handles.

### Add Task Row
- At the bottom of each section and the unsectioned area.
- Dashed border "Add task" button → inline input field.
- Enter to create, Escape to cancel.

### YouTube Sync Feature
- If the item has a `sourceType` of "playlist" or "longVideo" and a `sourceUrl`:
  - Click the Sync (RefreshCw) button.
  - Calls the `youtube-fetch` Edge Function.
  - Compares fetched videos with existing tasks (by `videoId` + `timestamp`).
  - Adds only new items to avoid duplicates.
  - Toast notification: "Added X new items" or "No new items found".

### ConvertSectionToCourseDialog
- Shows the section name (becomes the course title).
- Shows the list of tasks that will be included.
- Tags are set to empty.
- Click "Convert" → creates a new course item with the section's tasks.

### EditTagsDialog
- Shows current tags as removable badges (click X to remove).
- Text input to add new tags (Enter or click Add).
- Changes are saved immediately.

### BulkAddTasksDialog
- Textarea for pasting multiple task titles (one per line).
- Optionally select a target section.
- "Add" creates all tasks at once.

### AIGenerateTasksDialog
- Text input for describing what tasks to generate.
- Calls the `generate-tasks` Edge Function with AI.
- Shows generated tasks with checkboxes to select which ones to add.
- "Add Selected" creates the chosen tasks.

### ImportTemplateDialog
- Dropdown to select a project template.
- Shows template's sections and tasks preview.
- "Import" creates all sections and tasks from the template into the current item.

### TaskClipboard (Copy/Paste/Cut)
- **Context menu** (right-click on any task): Copy, Cut, Duplicate, Delete.
- **Bulk toolbar**: Select multiple tasks → Copy or Cut.
- **Paste dialog**: Choose destination section → Paste.
- Copy creates duplicates in the target. Cut moves tasks (deletes originals after paste).
- Works across different items/categories.

---

## 🗺️ Roadmaps (Planner) — `/planner`

**Purpose:** High-level learning or career roadmaps with milestones.

### Roadmap List Page
- **Header**: "Roadmaps" title + "New Roadmap" button.
- **Roadmap cards**: Each shows Map icon, title, description, creation date.
- **Delete button**: Shows on hover with confirmation dialog.
- Click navigates to `/planner/:id`.

**Create Roadmap Dialog:**
- Title input (required).
- Description input (optional).

**Empty State:** Map icon, "No roadmaps yet" message.

---

## 🗺️ Roadmap Detail Page — `/planner/:id`

**Purpose:** Manage milestones and their items within a roadmap.

### Header
- Back button (→ Roadmaps list).
- Editable title (click Edit2, inline input).

### Milestones (sortable blocks)
- Each milestone is a card with:
  - **Drag handle** for reordering milestones.
  - **Editable title** (click Edit2).
  - **Item count**.
  - **Delete button** (with confirmation dialog).

**Milestone Items (sortable within each milestone):**
- Each item shows:
  - Drag handle for reordering.
  - Type emoji: 📘 course, 📁 project, 📋 other.
  - Item title.
  - External link icon (if URL set, YouTube or regular link).
  - "linked" badge if referencing an existing course/project/other.
  - Edit and Delete buttons (visible on hover).
- Items can be edited inline (title + URL).

**Add Item to Milestone:**
- Button "+ Add item" at the bottom of each milestone.
- Dialog with two modes:
  - **New item**: Title input, type selector (text/link/youtube), URL input.
  - **From existing**: Dropdown listing all courses/projects/other items. Selecting one links it.

**Add Milestone Button:**
- Opens dialog with title input.

---

## 📋 Project Templates — `/templates`

**Purpose:** Create reusable project structures.

### Template List Page
- Description text explaining templates.
- **Create input**: Template name + "Create" button → creates and navigates to detail.
- **Template cards**: Each shows FileText icon, name, description. Click to open detail.
- **Delete button** on each card (hover-visible, with confirmation).

**Empty State:** FileText icon, "No templates yet" message.

---

## 📋 Template Detail Page — `/templates/:id`

**Purpose:** Define sections and tasks for a reusable template.

### Header
- Back button (→ Templates list).
- Editable template name.
- Subtitle: "Define sections and tasks for this template".

### Sections
- Each section shows:
  - Drag handle icon.
  - Section title.
  - Task count (monospace).
  - Delete button (hover-visible).

**Section Tasks:**
- Each task shows: type icon (📺 YouTube red, 🔗 Link blue, 📄 Text gray), title, URL preview, delete button.
- Inline "Add task" at the bottom: title input + optional URL input.

### Add Section
- "+ Add section" button → inline input.

### Unsectioned Tasks
- Tasks not assigned to any section, shown at the bottom.
- Inline add task option.

---

## 📝 Notes — `/notes`

**Purpose:** Quick note-taking without leaving the app.

### Layout (2-panel on desktop, stacked on mobile)
- **Left panel (280px)**: Note list.
- **Right panel**: Note editor.

### Note List
- "New Note" button at the top → inline title input (Enter to create).
- Notes sorted by `updatedAt` descending.
- Each note row shows: title (truncated), content preview (first 60 chars, truncated), delete button (hover-visible with confirmation dialog).
- Clicking a note selects it and loads it in the editor.
- Active note is highlighted with muted background.

### Note Editor
- **Title**: Large, bold, editable input. Auto-saves on blur.
- **Last updated** date shown below title.
- **Content**: Full-height textarea. Auto-saves on blur.
- When switching between notes, the previous note is auto-saved if changes were made.

**Empty State:** "Select a note or create a new one".

---

## 🌲 Forest — Focus Timer — `/forest`

**Purpose:** Gamified focus timer inspired by the Forest app.

### Header
- "Forest" title.
- 🌳 Tree counter badge (completed sessions today).
- 📊 Bar chart button → navigates to `/forest/overview`.

### Day Mode Toggle
- **Normal mode**: Day resets at midnight automatically.
- **Merk mode**: Day doesn't reset until you manually click "End Day". Useful if you work past midnight.
- Current date label shown next to the toggles.

### Today's Total
- "Today: Xh Ym" — total focused time across all sessions today.

### Motivational Text
- Animated text (Framer Motion fade) that cycles between messages:
  - "Start planting today!" (when idle)
  - "Go back to your work!", "Stay focused!", "Keep growing!" (cycling during session).

### Tree Visualization
- Circular container (240×240px) with warm background (`hsl(50, 60%, 88%)`) and ring border.
- **TreeSVG component** renders the tree based on:
  - **Type**: Pine 🌲 or Sakura 🌸 (selectable in settings).
  - **Stage**: Seed → Sprout → Growing → Full (based on elapsed/total time percentage).
    - Timer mode: <10% = seed, 10–40% = sprout, 40–85% = growing, 85%+ = full.
    - Stopwatch mode: <1min = seed, 1–5min = sprout, 5–15min = growing, 15min+ = full.

### Tag Badge
- Shows the selected tag with its color dot: Study (yellow), Work (blue), Sport (purple), Other (green).

### Time Display
- Large countdown (Timer mode) or count-up (Stopwatch mode) in 7xl font, tabular-nums.

### Controls
- **Idle state**: "Plant" button (green, large).
- **Running state**:
  - "Pause" button (only in Stopwatch mode).
  - "Stop" button (red/destructive).
- **Paused state**: "Resume" button + "Stop" button.

### Planting Settings (expandable, only when idle)
- Collapsible panel with ChevronDown animation.

**Mode Toggle:**
- Timer (⏱ icon) | Stopwatch (🕐 icon) — segmented button.

**Duration Presets (Timer mode only):**
- Preset buttons: 15m, 30m, 45m, 1h, 2h.
- Custom minutes input (number field).
- Active preset highlighted with primary color.

**Tree Type:**
- Pine button (green tree icon) | Sakura button (pink flower icon).
- Selected type has primary border highlight.

**Tag Selection:**
- Study, Work, Sport, Other — rounded pill buttons with color dots.
- Active tag highlighted with primary background.

### End Day Button (Merk mode only, when idle)
- "End Day (Mar 2)" — manually resets the day.

### Today's Sessions List
- Shows all focus sessions completed today.
- Each row: tree type icon (Pine/Sakura), tag name, session type badge (timer/stopwatch), duration.

---

## 📊 Forest Overview — `/forest/overview`

**Purpose:** Analytics dashboard for focus time trends.

### Header
- Back button (→ Forest page).
- "Overview" title.

### Time Period Tabs
- Day | Week | Month | Year — segmented button group.

### Period Navigation
- ← and → buttons to move between periods.
- Center label: "Mar 2, 2026" (day), "Feb 24 - Mar 2, 2026" (week), "March 2026" (month), "2026" (year).

### Summary Cards (3 columns)
- **Total Time**: Xh Ym.
- **Trees**: Number of completed sessions (with 🌲 icon).
- **Sessions**: Total session count.

### Bar Chart (Recharts)
- **Day view**: 24 bars (one per hour), showing minutes focused per hour.
- **Week view**: 7 bars (Mon–Sun), showing minutes per day.
- **Month view**: ~30 bars (one per day), showing minutes per day. Every 5th label shown.
- **Year view**: 12 bars (Jan–Dec), showing minutes per month.
- Green bars (`hsl(160, 45%, 45%)`), rounded top corners.
- Tooltip shows "X min Focus".
- Total focused time displayed above chart.

### Session List (Day view only)
- Individual sessions listed below the chart.
- Same format as Forest page's session list.

---

## 🎓 AI Tutor — `/tutor`

**Purpose:** Repository listing and management for the AI GitHub Tutor.

### Header
- "AI Repo Tutor" title.
- Description: "Paste a public GitHub repo URL to explore, learn, and ask questions about any codebase."

### Add Repo Card
- Input field for GitHub repo URL (e.g., `https://github.com/owner/repo`).
- "Add" button (with loading spinner when fetching).
- URL validation: Must match `github.com/owner/repo` pattern.
- On add:
  1. Calls `tutor-fetch-repo` Edge Function to fetch repo metadata (file tree, languages, frameworks, branches).
  2. Creates a database record with all metadata.
  3. Toast: "Repo added! owner/repo is ready to explore."

### Repo List
- Each repo is a Card component showing:
  - GitBranch icon + `owner/repo` title (truncated).
  - Description (2-line clamp).
  - Language badges (up to 5) + framework badges + file count badge.
  - Delete button (trash icon, red on hover).
- Click navigates to `/tutor/:id`.

**Empty State:** GitBranch icon, "No repos yet" message.

---

## 🎓 AI Tutor Repo Detail — `/tutor/:id`

**Purpose:** Deep exploration of a GitHub repository with AI assistance.

### Tabs (4 tabs)
1. **Chat** (💬 MessageSquare icon)
2. **Files** (📁 FolderOpen icon)
3. **Roadmap** (🗺️ Map icon)
4. **About** (📖 BookOpen icon)

### Chat Tab
- **Message history**: Scrollable area showing user messages and AI responses.
- User messages: Right-aligned, primary background.
- AI responses: Left-aligned, rendered with `MarkdownRenderer` component (syntax highlighting, copy-code buttons, styled tables).
- **Streaming**: AI responses stream in real-time using SSE (Server-Sent Events) from the `tutor-chat` Edge Function.
- **File context**: Selected files are sent as context with chat messages.
- **Citations**: AI responses can include file citations.
- **Input area**: Text input + Send button. Enter to send, Shift+Enter for newline.
- **Clear chat** button (Trash2 icon) — deletes all messages.
- **Attached files**: Shows badges for files selected as context. Click X to remove.

### Files Tab
- **File tree explorer**: Hierarchical folder/file structure.
  - Folders are expandable/collapsible (first level auto-expanded).
  - Each file has a checkbox for multi-select (to include in chat context).
  - Click a file to view its content.
- **File content viewer**: Shows file content with syntax highlighting (via MarkdownRenderer).
- **Branch selector**: Dropdown to switch between branches. Switching re-fetches the file tree.
- **File actions**:
  - **Explain file** (Sparkles icon) — AI generates an explanation of the file's purpose, functions, and connections.
  - **Evaluate file** (Award icon) — AI scores the file (0-100) against best practices.

### Roadmap Tab
- **Generate Roadmap** button (if no roadmap exists) — AI creates 6-8 structured learning modules.
- **Regenerate** button (RefreshCw icon) — regenerates the roadmap.
- Each module shows:
  - Module number and title.
  - Description.
  - Topics list.
  - Exercises list.
  - Key files to study.

### About Tab
- **Repository info**: Owner, name, description, languages, frameworks, file count.
- **Architecture summary**: AI-generated overview of the repo's architecture.
  - "Generate Architecture" button if not yet generated.
  - "Regenerate" button to refresh.
- **Evaluate Repo** button (Award icon) — AI scores the entire repo (0-100).
- **Generate README** button (FileDown icon) — AI creates a professional README.md.

---

## 👤 My Data — `/my-data`

**Purpose:** User profile display and theme customization.

### User Info Card
- Large avatar (64×64px) with Clerk image or initials fallback.
- Display name (from Clerk or local profile).
- Email address.
- "Managed by Clerk" badge.
- Note: "Your name, photo, and email are managed through your account. Click the account button in the sidebar to update them."

### Color Theme Presets
- Grid of theme preset cards (3 columns).
- Each preset card shows:
  - **Mini preview**: Visual representation of the theme with sidebar, content area, primary color, accent color, and muted color.
  - **Selected indicator**: Checkmark badge on the active theme.
  - Preset name label.
- Clicking a preset immediately applies the theme across the app.

### Mode Toggle
- **Light mode** (☀️ Sun icon): "Bright & clean" description.
- **Dark mode** (🌙 Moon icon): "Easy on the eyes" description.
- Active mode has a highlighted border.

---

## ⚙️ Settings — `/settings`

**Purpose:** Data management, backup/restore, and bulk operations.

### Export Data
- Description: "Download all your data as a JSON file."
- "Export" button (Download icon) → generates and downloads `organizer-backup-YYYY-MM-DD.json`.

### Import Data
- Description: "Restore from a JSON backup. This will replace all current data."
- "Import" button (Upload icon) → opens file picker for `.json` files.
- On import: reads file, validates structure, replaces all data if valid. Toast success/error.

### Bulk Delete Tasks
- Three destructive action buttons:
  1. **Delete all tasks before a date** — opens BulkDeleteDialog with date picker and category/item selectors.
  2. **Delete done tasks before a date** — same dialog, only deletes completed tasks.
  3. **Delete all done tasks (any date)** — deletes all completed tasks regardless of date.
- All bulk deletes auto-download a backup before executing.

### Clear All Data
- **"Clear All" button** (red, destructive) → confirmation dialog: "This action cannot be undone. All your courses, projects, and checklist items will be permanently deleted."
- Clears localStorage and refreshes app state.

### Stats Summary
- One-line stats: "X items · Y sections · Z checklist items · W daily tasks · V templates · U notes".

### Import JSON Structure Reference
- Collapsible code block showing the expected JSON structure for imports:
  - `items[]`: id, title, description, category, sourceType, sourceUrl, projectType, tags, createdAt, updatedAt.
  - `sections[]`, `checklistItems[]`, `dailyTasks[]`, `templateTasks[]`, `notes[]`, `_userProfile`.

---

## 🔐 Authentication — `/auth`

**Purpose:** Secure user access.

- Powered by **Clerk**:
  - `<SignedIn>` wrapper: Shows the full app (AppLayout + all routes).
  - `<SignedOut>` wrapper: Redirects to Clerk's sign-in page (`<RedirectToSignIn />`).
  - `UserButton` component in sidebar footer for account management, sign out, etc.
- All database queries are scoped by `user_id` with RLS policies ensuring users can only access their own data.

---

## 🔧 Edge Functions (Backend)

### `tutor-fetch-repo`
- Fetches GitHub repository metadata: file tree, languages, frameworks, branches, description.
- Uses GitHub API.

### `tutor-fetch-file`
- Fetches individual file content from GitHub.
- Strips UTF-8 BOM characters (`\uFEFF`) from file content.
- Returns decoded base64 content.

### `tutor-chat`
- AI chat endpoint with streaming (SSE).
- Accepts user message, file context, conversation history.
- Returns streaming AI response with optional file citations.

### `generate-tasks`
- AI-powered task generation.
- Accepts a description of what tasks to generate.
- Returns structured task list.

### `youtube-fetch`
- Fetches video metadata from YouTube playlists or individual videos.
- Returns structured list of items with titles, video IDs, timestamps, durations.

---

## 🎨 Design System

### Theming
- HSL-based CSS custom properties defined in `index.css`.
- Multiple color theme presets selectable from My Data page.
- Light/Dark mode support.
- Semantic tokens: `--background`, `--foreground`, `--primary`, `--card`, `--muted`, `--accent`, `--destructive`, `--sidebar-*`.

### Component Library
- Based on **shadcn/ui** with Radix UI primitives.
- Custom components: ProgressBar, CategoryBadge, TimePicker, MarkdownRenderer, TreeSVG.

### Animations
- **Framer Motion** used throughout: page transitions, card entrances, expandable panels, motivational text cycling.
- `animate-fade-in` CSS class for page load animations.

### Drag & Drop
- **@dnd-kit** library for all DnD interactions:
  - Today page task reordering.
  - Board and Sprint kanban column drag.
  - Item detail page cross-section task drag.
  - Roadmap milestone and item reordering.
  - Sensors: PointerSensor (5–8px distance threshold), TouchSensor (200ms delay).

### Responsive Design
- Sidebar hidden on mobile, replaced by animated dropdown menu.
- Grid layouts adapt: 3→1 columns for stats, 2→1 for notes.
- Scroll mode toggle on mobile for DnD-heavy pages (Today page).
