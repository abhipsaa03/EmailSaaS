import { create } from 'zustand';

export interface Email {
  id: string;
  from: { name: string; email: string };
  to: string;
  subject: string;
  body: string;
  preview: string;
  date: string;
  read: boolean;
  folder: 'inbox' | 'sent' | 'drafts' | 'trash';
  starred: boolean;
  source?: 'app' | 'gmail';
  gmailId?: string;
  bodyLoaded?: boolean;
}

interface EmailState {
  emails: Email[];
  selectedId: string | null;
  activeFolder: string;
  searchQuery: string;
  setEmails: (emails: Email[]) => void;
  updateEmail: (id: string, patch: Partial<Email>) => void;
  addEmail: (email: Email) => void;
  deleteEmail: (id: string) => void;
  selectEmail: (id: string | null) => void;
  setFolder: (folder: string) => void;
  setSearch: (query: string) => void;
}

export const useEmailStore = create<EmailState>((set) => ({
  emails: [],
  selectedId: null,
  activeFolder: 'inbox',
  searchQuery: '',
  setEmails: (emails) => set({ emails }),
  updateEmail: (id, patch) =>
    set((s) => ({
      emails: s.emails.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    })),
  addEmail: (email) => set((s) => ({ emails: [email, ...s.emails] })),
  deleteEmail: (id) =>
    set((s) => ({
      emails: s.emails.filter((e) => e.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),
  selectEmail: (id) => set({ selectedId: id }),
  setFolder: (folder) => set({ activeFolder: folder, selectedId: null }),
  setSearch: (query) => set({ searchQuery: query }),
}));
