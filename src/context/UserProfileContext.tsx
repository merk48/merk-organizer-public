import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { UserProfile, loadUserProfile, saveUserProfile, applyTheme } from '@/lib/userProfile';

interface UserProfileContextType {
  profile: UserProfile;
  updateProfile: (changes: Partial<UserProfile>) => void;
}

const UserProfileContext = createContext<UserProfileContextType | undefined>(undefined);

export function UserProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile>(() => loadUserProfile());

  // Apply theme on mount and changes
  useEffect(() => {
    applyTheme(profile);
  }, [profile]);

  const updateProfile = useCallback((changes: Partial<UserProfile>) => {
    setProfile(prev => {
      const updated = { ...prev, ...changes };
      saveUserProfile(updated);
      return updated;
    });
  }, []);

  return (
    <UserProfileContext.Provider value={{ profile, updateProfile }}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  const ctx = useContext(UserProfileContext);
  if (ctx === undefined) throw new Error('useUserProfile must be used within UserProfileProvider');
  return ctx;
}
