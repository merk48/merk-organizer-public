import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, BookOpen, FolderKanban, MoreHorizontal, Settings, Menu, X, Columns3, CalendarDays, User, StickyNote, Map, FileText, TreePine, GraduationCap, Zap } from 'lucide-react';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useUserProfile } from '@/context/UserProfileContext';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { UserButton, useUser } from '@clerk/clerk-react';
import { GlobalSearch } from '@/components/GlobalSearch';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/today', icon: CalendarDays, label: 'Today' },
  { to: '/board', icon: Columns3, label: 'Board' },
  { to: '/sprints', icon: Zap, label: 'Sprints' },
  { to: '/courses', icon: BookOpen, label: 'Courses' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/other', icon: MoreHorizontal, label: 'Other' },
  { to: '/planner', icon: Map, label: 'Roadmaps' },
  { to: '/templates', icon: FileText, label: 'Templates' },
  { to: '/notes', icon: StickyNote, label: 'Notes' },
  { to: '/forest', icon: TreePine, label: 'Forest' },
  { to: '/tutor', icon: GraduationCap, label: 'AI Tutor' },
  { to: '/my-data', icon: User, label: 'My Data' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { profile } = useUserProfile();
  const { user } = useUser();

  // Use Clerk user data if available, fall back to local profile
  const displayName = user?.fullName || user?.firstName || profile.name || 'User';
  const avatarUrl = user?.imageUrl || profile.imageUrl;
  const initials = displayName.charAt(0).toUpperCase();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex flex-col w-56 bg-sidebar border-r border-sidebar-border shrink-0">
        <div className="p-4 border-b border-sidebar-border">
          <h1 className="text-sm font-bold tracking-wider text-sidebar-accent-foreground uppercase">
            Organizer
          </h1>
        </div>
        {/* Profile mini */}
        <div className="px-3 py-3 border-b border-sidebar-border flex items-center gap-2">
          <Avatar className="w-7 h-7">
            {avatarUrl ? <AvatarImage src={avatarUrl} alt={displayName} /> : null}
            <AvatarFallback className="text-xs font-bold bg-sidebar-accent text-sidebar-accent-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium text-sidebar-foreground truncate flex-1">{displayName}</span>
        </div>
        <div className="px-2 py-2">
          <GlobalSearch />
        </div>
        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        {/* Clerk UserButton for sign out & account management */}
        <div className="p-3 border-t border-sidebar-border flex items-center gap-3">
          <UserButton afterSignOutUrl="/" />
          <span className="text-xs text-sidebar-foreground/60">Account</span>
        </div>
      </aside>

      {/* Mobile header */}
      <div className="flex flex-col flex-1 overflow-hidden">
        <header className="md:hidden flex items-center justify-between p-3 border-b border-border bg-card">
          <h1 className="text-sm font-bold tracking-wider uppercase">Organizer</h1>
          <div className="flex items-center gap-2">
            <UserButton afterSignOutUrl="/" />
            <button onClick={() => setMobileOpen(!mobileOpen)} className="p-2 rounded-md hover:bg-muted">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </header>

        {/* Mobile nav dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden overflow-hidden border-b border-border bg-card"
            >
              <nav className="p-2 space-y-0.5">
                {navItems.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                        isActive ? 'bg-muted font-medium' : 'hover:bg-muted/50'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </NavLink>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>

        <main className="flex-1 overflow-y-auto">
          <div className="max-w-5xl mx-auto p-4 md:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
