import { useState } from 'react';
import { useApp } from '@/context/AppContext';
import { Note } from '@/types';
import { Plus, Trash2, Check, X, StickyNote, Bold, Italic, Heading1, Heading2, List, ListOrdered, Code, Link2, Quote, Eye, Edit2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MarkdownRenderer } from '@/components/MarkdownRenderer';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';

function MarkdownToolbar({ onInsert }: { onInsert: (before: string, after?: string) => void }) {
  const tools = [
    { icon: Bold, before: '**', after: '**', title: 'Bold' },
    { icon: Italic, before: '_', after: '_', title: 'Italic' },
    { icon: Heading1, before: '# ', after: '', title: 'Heading 1' },
    { icon: Heading2, before: '## ', after: '', title: 'Heading 2' },
    { icon: List, before: '- ', after: '', title: 'Bullet list' },
    { icon: ListOrdered, before: '1. ', after: '', title: 'Numbered list' },
    { icon: Code, before: '`', after: '`', title: 'Inline code' },
    { icon: Link2, before: '[', after: '](url)', title: 'Link' },
    { icon: Quote, before: '> ', after: '', title: 'Quote' },
  ];

  return (
    <div className="flex items-center gap-0.5 flex-wrap">
      {tools.map(tool => (
        <button
          key={tool.title}
          type="button"
          onClick={() => onInsert(tool.before, tool.after)}
          className="p-1.5 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          title={tool.title}
        >
          <tool.icon className="w-3.5 h-3.5" />
        </button>
      ))}
    </div>
  );
}

export default function NotesPage() {
  const { data, createNote, updateNote, deleteNote } = useApp();
  const notes = (data.notes || []).sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [previewMode, setPreviewMode] = useState(false);

  const selectedNote = notes.find(n => n.id === selectedId);

  const handleCreate = () => {
    if (!newTitle.trim()) return;
    createNote({ title: newTitle.trim(), content: '' });
    setNewTitle('');
    setCreating(false);
  };

  const handleSelect = (note: Note) => {
    if (selectedNote && (editTitle !== selectedNote.title || editContent !== selectedNote.content)) {
      updateNote(selectedNote.id, { title: editTitle, content: editContent });
    }
    setSelectedId(note.id);
    setEditTitle(note.title);
    setEditContent(note.content);
    setPreviewMode(false);
  };

  const handleSave = () => {
    if (!selectedNote) return;
    updateNote(selectedNote.id, { title: editTitle.trim() || 'Untitled', content: editContent });
  };

  const handleDelete = (id: string) => {
    deleteNote(id);
    if (selectedId === id) {
      setSelectedId(null);
    }
  };

  const handleToolbarInsert = (before: string, after: string = '') => {
    const textarea = document.getElementById('note-editor') as HTMLTextAreaElement | null;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = editContent.slice(start, end);
    const newContent = editContent.slice(0, start) + before + selected + after + editContent.slice(end);
    setEditContent(newContent);
    // Re-focus and set cursor
    setTimeout(() => {
      textarea.focus();
      const cursorPos = start + before.length + selected.length + after.length;
      textarea.setSelectionRange(cursorPos, cursorPos);
    }, 0);
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <StickyNote className="w-6 h-6" />
          Notes
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-4 min-h-[60vh]">
        {/* Notes list */}
        <div className="border border-border rounded-lg overflow-hidden flex flex-col">
          <div className="p-2 border-b border-border">
            {creating ? (
              <div className="flex gap-1">
                <Input
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleCreate(); if (e.key === 'Escape') setCreating(false); }}
                  placeholder="Note title..."
                  className="h-8 text-sm"
                  autoFocus
                />
                <Button size="sm" variant="ghost" onClick={handleCreate}><Check className="w-4 h-4" /></Button>
                <Button size="sm" variant="ghost" onClick={() => setCreating(false)}><X className="w-4 h-4" /></Button>
              </div>
            ) : (
              <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-muted-foreground" onClick={() => setCreating(true)}>
                <Plus className="w-4 h-4" /> New Note
              </Button>
            )}
          </div>
          <div className="flex-1 overflow-y-auto max-h-[60vh]">
            {notes.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">No notes yet</p>
            ) : (
              notes.map(note => (
                <div
                  key={note.id}
                  onClick={() => handleSelect(note)}
                  className={`group flex items-center gap-2 px-3 py-2.5 cursor-pointer border-b border-border/50 transition-colors ${selectedId === note.id ? 'bg-muted' : 'hover:bg-muted/40'}`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{note.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{note.content?.slice(0, 60) || 'Empty note'}</p>
                  </div>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        onClick={e => e.stopPropagation()}
                        className="shrink-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete note?</AlertDialogTitle>
                        <AlertDialogDescription>This will permanently delete "{note.title}".</AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleDelete(note.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Note editor */}
        <div className="border border-border rounded-lg overflow-hidden flex flex-col">
          {selectedNote ? (
            <>
              <div className="p-3 border-b border-border">
                <div className="flex items-center justify-between gap-2">
                  <input
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    onBlur={handleSave}
                    className="flex-1 text-lg font-bold bg-transparent outline-none"
                    placeholder="Note title..."
                  />
                  <button
                    onClick={() => setPreviewMode(!previewMode)}
                    className={`p-1.5 rounded-md transition-colors ${previewMode ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'}`}
                    title={previewMode ? 'Edit' : 'Preview'}
                  >
                    {previewMode ? <Edit2 className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Updated {new Date(selectedNote.updatedAt).toLocaleDateString()}
                  {' · '}
                  <span className="text-muted-foreground/60">Markdown supported</span>
                </p>
              </div>
              {previewMode ? (
                <div className="flex-1 overflow-y-auto p-4 min-h-[40vh]">
                  {editContent.trim() ? (
                    <MarkdownRenderer content={editContent} />
                  ) : (
                    <p className="text-muted-foreground text-sm italic">Nothing to preview</p>
                  )}
                </div>
              ) : (
                <>
                  <div className="px-3 py-1.5 border-b border-border/50 bg-muted/20">
                    <MarkdownToolbar onInsert={handleToolbarInsert} />
                  </div>
                  <Textarea
                    id="note-editor"
                    value={editContent}
                    onChange={e => setEditContent(e.target.value)}
                    onBlur={handleSave}
                    placeholder="Write your notes here... (supports Markdown)"
                    className="flex-1 border-0 rounded-none resize-none min-h-[40vh] focus-visible:ring-0 focus-visible:ring-offset-0 font-mono text-sm"
                  />
                </>
              )}
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
              Select a note or create a new one
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
