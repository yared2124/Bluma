import { create } from 'zustand';
import { Profile, createProfile, getActiveProfile, listProfiles, setActiveProfile } from '../data/repo';

interface AppState {
  loaded: boolean;
  profile: Profile | null;
  profiles: Profile[];
  load: () => Promise<void>;
  create: (name: string, avatarKey: string) => Promise<void>;
  select: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

export const useApp = create<AppState>((set, get) => ({
  loaded: false,
  profile: null,
  profiles: [],
  load: async () => {
    const [profile, profiles] = await Promise.all([getActiveProfile(), listProfiles()]);
    set({ profile, profiles, loaded: true });
  },
  refresh: async () => {
    const [profile, profiles] = await Promise.all([getActiveProfile(), listProfiles()]);
    set({ profile, profiles });
  },
  create: async (name, avatarKey) => {
    await createProfile(name, avatarKey);
    await get().refresh();
  },
  select: async (id) => {
    await setActiveProfile(id);
    await get().refresh();
  },
}));
