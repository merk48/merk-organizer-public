import { useUserProfile } from '@/context/UserProfileContext';
import { THEME_PRESETS } from '@/lib/userProfile';
import { Label } from '@/components/ui/label';
import { Sun, Moon, Check, Mail, User } from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { useUser } from '@clerk/clerk-react';
import { Badge } from '@/components/ui/badge';

export default function MyDataPage() {
  const { profile, updateProfile } = useUserProfile();
  const { user } = useUser();

  const displayName = user?.fullName || user?.firstName || profile.name || 'User';
  const avatarUrl = user?.imageUrl || profile.imageUrl;
  const email = user?.primaryEmailAddress?.emailAddress;
  const initials = displayName.charAt(0).toUpperCase();

  return (
    <div className="animate-fade-in max-w-lg mx-auto">
      <h1 className="text-2xl font-bold mb-8">My Data</h1>

      <div className="space-y-8">
        {/* Avatar + user info from Clerk */}
        <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-card">
          <Avatar className="w-16 h-16 border-2 border-primary/20">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={displayName} />
            ) : null}
            <AvatarFallback className="text-xl font-bold bg-primary/10 text-primary">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <User className="w-4 h-4 text-muted-foreground shrink-0" />
              <p className="font-semibold text-lg truncate">{displayName}</p>
            </div>
            {email && (
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                <p className="text-sm text-muted-foreground truncate">{email}</p>
              </div>
            )}
            <Badge variant="secondary" className="mt-2 text-xs">
              Managed by Clerk
            </Badge>
          </div>
        </div>

        <p className="text-xs text-muted-foreground -mt-4">
          Your name, photo, and email are managed through your account. Click the account button in the sidebar to update them.
        </p>

        {/* Color Theme Presets */}
        <div className="space-y-3">
          <Label>Color Theme</Label>
          <div className="grid grid-cols-3 gap-3">
            {THEME_PRESETS.map(preset => {
              const isSelected = profile.themePreset === preset.label;
              const presetVars = profile.theme === 'dark' ? preset.dark : preset.light;
              const bg = `hsl(${presetVars['--background']})`;
              const card = `hsl(${presetVars['--card']})`;
              const primary = `hsl(${presetVars['--primary']})`;
              const accent = `hsl(${presetVars['--accent']})`;
              const muted = `hsl(${presetVars['--muted']})`;
              const sidebarBg = `hsl(${presetVars['--sidebar-background']})`;

              return (
                <button
                  key={preset.label}
                  onClick={() => updateProfile({ themePreset: preset.label })}
                  className={`relative flex flex-col items-center gap-2 p-3 rounded-lg border-2 transition-all ${
                    isSelected
                      ? 'border-foreground shadow-md scale-[1.02]'
                      : 'border-transparent hover:border-border'
                  }`}
                >
                  {/* Mini preview */}
                  <div
                    className="w-full h-14 rounded-md overflow-hidden flex"
                    style={{ backgroundColor: bg }}
                  >
                    {/* Sidebar sliver */}
                    <div
                      className="w-3 h-full"
                      style={{ backgroundColor: sidebarBg }}
                    />
                    {/* Content area */}
                    <div className="flex-1 p-1.5 flex flex-col gap-1">
                      <div
                        className="h-2 w-3/4 rounded-sm"
                        style={{ backgroundColor: primary }}
                      />
                      <div className="flex gap-1 flex-1">
                        <div
                          className="flex-1 rounded-sm"
                          style={{ backgroundColor: card }}
                        />
                        <div
                          className="w-3 rounded-sm"
                          style={{ backgroundColor: accent }}
                        />
                      </div>
                      <div
                        className="h-1.5 w-1/2 rounded-sm"
                        style={{ backgroundColor: muted }}
                      />
                    </div>
                  </div>
                  {isSelected && (
                    <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: primary }}>
                      <Check className="w-3 h-3 text-white" />
                    </div>
                  )}
                  <span className="text-xs font-medium">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Theme */}
        <div className="space-y-3">
          <Label>Mode</Label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => updateProfile({ theme: 'light' })}
              className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                profile.theme === 'light'
                  ? 'border-foreground shadow-sm'
                  : 'border-border hover:border-foreground/30'
              }`}
            >
              <Sun className="w-5 h-5" />
              <div className="text-left">
                <p className="text-sm font-medium">Light</p>
                <p className="text-xs text-muted-foreground">Bright & clean</p>
              </div>
            </button>
            <button
              onClick={() => updateProfile({ theme: 'dark' })}
              className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                profile.theme === 'dark'
                  ? 'border-foreground shadow-sm'
                  : 'border-border hover:border-foreground/30'
              }`}
            >
              <Moon className="w-5 h-5" />
              <div className="text-left">
                <p className="text-sm font-medium">Dark</p>
                <p className="text-xs text-muted-foreground">Easy on the eyes</p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
