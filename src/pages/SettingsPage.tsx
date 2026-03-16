import { useState, useRef } from 'react';
import { useApp } from '@/context/AppContext';
import { Download, Upload, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import BulkDeleteDialog from '@/components/BulkDeleteDialog';

type DeleteMode = 'all-statuses-before-date' | 'done-before-date' | 'done-all-dates';

export default function SettingsPage() {
  const { exportData, importData, data, refresh } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bulkDeleteMode, setBulkDeleteMode] = useState<DeleteMode | null>(null);

  const handleExport = () => {
    const json = exportData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `organizer-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Data exported');
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const json = event.target?.result as string;
      const success = importData(json);
      if (success) toast.success('Data imported successfully');
      else toast.error('Invalid backup file');
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClearAll = () => {
    localStorage.removeItem('simple-organizer-data');
    refresh();
    toast.success('All data cleared');
  };

  return (
    <div className="animate-fade-in">
      <h1 className="text-2xl font-bold mb-6">Settings</h1>

      <div className="space-y-6 max-w-md">
        {/* Export */}
        <div className="p-4 bg-card rounded-lg border border-border">
          <h3 className="text-sm font-medium mb-1">Export Data</h3>
          <p className="text-xs text-muted-foreground mb-3">Download all your data as a JSON file.</p>
          <button onClick={handleExport} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground rounded-md text-sm hover:opacity-90 transition-opacity">
            <Download className="w-4 h-4" /> Export
          </button>
        </div>

        {/* Import */}
        <div className="p-4 bg-card rounded-lg border border-border">
          <h3 className="text-sm font-medium mb-1">Import Data</h3>
          <p className="text-xs text-muted-foreground mb-3">Restore from a JSON backup. This will replace all current data.</p>
          <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} className="hidden" />
          <button onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-secondary text-secondary-foreground rounded-md text-sm hover:opacity-90 transition-opacity">
            <Upload className="w-4 h-4" /> Import
          </button>
        </div>

        {/* Bulk Delete Options */}
        <div className="p-4 bg-card rounded-lg border border-destructive/20">
          <h3 className="text-sm font-medium mb-1">Bulk Delete Tasks</h3>
          <p className="text-xs text-muted-foreground mb-3">Delete tasks by category, item, status, and date. A backup is downloaded before deletion.</p>
          <div className="flex flex-col gap-2">
            <Button variant="outline" size="sm" className="justify-start text-destructive hover:text-destructive"
              onClick={() => setBulkDeleteMode('all-statuses-before-date')}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Delete all tasks before a date
            </Button>
            <Button variant="outline" size="sm" className="justify-start text-destructive hover:text-destructive"
              onClick={() => setBulkDeleteMode('done-before-date')}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Delete done tasks before a date
            </Button>
            <Button variant="outline" size="sm" className="justify-start text-destructive hover:text-destructive"
              onClick={() => setBulkDeleteMode('done-all-dates')}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Delete all done tasks (any date)
            </Button>
          </div>
        </div>

        {/* Clear All */}
        <div className="p-4 bg-card rounded-lg border border-destructive/20">
          <h3 className="text-sm font-medium mb-1">Clear All Data</h3>
          <p className="text-xs text-muted-foreground mb-3">Permanently delete all items, sections, and checklist data.</p>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <button className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-destructive text-destructive-foreground rounded-md text-sm hover:opacity-90 transition-opacity">
                <Trash2 className="w-4 h-4" /> Clear All
              </button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Clear all data?</AlertDialogTitle>
                <AlertDialogDescription>This action cannot be undone. All your courses, projects, and checklist items will be permanently deleted.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleClearAll} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Clear All</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* Stats */}
        <div className="p-4 bg-muted/30 rounded-lg text-xs text-muted-foreground">
          <p>{data.items.length} items · {data.sections.length} sections · {data.checklistItems.length} checklist items · {data.dailyTasks.length} daily tasks · {(data.templateTasks || []).length} templates · {(data.notes || []).length} notes</p>
        </div>

        {/* JSON Structure Reference */}
        <div className="p-4 bg-card rounded-lg border border-border">
          <h3 className="text-sm font-medium mb-1">Import JSON Structure</h3>
          <p className="text-xs text-muted-foreground mb-3">Your backup file should match this structure. Edit your old JSON to match before importing.</p>
          <pre className="text-[10px] leading-relaxed bg-muted/50 rounded-md p-3 overflow-x-auto text-muted-foreground font-mono whitespace-pre">{`{
  "items": [
    {
      "id": "uuid",
      "title": "string",
      "description": "string",
      "category": "course | project | other",
      "sourceType": "playlist | longVideo | manual (optional)",
      "sourceUrl": "string (optional)",
      "projectType": "web-application | ... (optional)",
      "tags": ["string"],
      "createdAt": "ISO date",
      "updatedAt": "ISO date"
    }
  ],
  "sections": [...],
  "checklistItems": [...],
  "dailyTasks": [...],
  "templateTasks": [...],
  "notes": [...],
  "_userProfile": { ... }
}`}</pre>
        </div>
      </div>

      {/* Bulk Delete Dialog */}
      {bulkDeleteMode && (
        <BulkDeleteDialog
          open={!!bulkDeleteMode}
          onOpenChange={(open) => { if (!open) setBulkDeleteMode(null); }}
          mode={bulkDeleteMode}
        />
      )}
    </div>
  );
}
