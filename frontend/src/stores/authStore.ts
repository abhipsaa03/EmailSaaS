import { create } from 'zustand';

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  accounts: User[];
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  initialize: () => void;
  addAccount: (user: User) => void;
  switchAccount: (id: string) => void;
  removeAccount: (id: string) => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  accounts: [],
  setAuth: (user, token) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    const existing = get().accounts;
    const accounts = existing.find((a) => a.id === user.id)
      ? existing
      : [...existing, user];
    localStorage.setItem('accounts', JSON.stringify(accounts));
    set({ user, token, isLoading: false, accounts });
  },
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null, isLoading: false });
  },
  initialize: () => {
    if (localStorage.getItem('token') === 'demo-token') {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
    const clearedToken = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    const accountsStr = localStorage.getItem('accounts');
    let accounts: User[] = [];
    if (accountsStr) {
      try {
        accounts = JSON.parse(accountsStr);
      } catch {
        accounts = [];
      }
    }
    const staleAccountIds = new Set(['demo', 'demo-1', 'demo-2', 'demo-3']);
    accounts = accounts.filter((a) => !staleAccountIds.has(a.id));
    localStorage.setItem('accounts', JSON.stringify(accounts));
    if (clearedToken && userStr) {
      try {
        const user = JSON.parse(userStr);
        if (!accounts.find((a) => a.id === user.id)) accounts.push(user);
        set({ user, token: clearedToken, isLoading: false, accounts });
      } catch {
        set({ isLoading: false, accounts });
      }
    } else {
      set({ isLoading: false, accounts });
    }
  },
  addAccount: (user) => {
    const accounts = [...get().accounts, user];
    localStorage.setItem('accounts', JSON.stringify(accounts));
    set({ accounts });
  },
  switchAccount: (id) => {
    const account = get().accounts.find((a) => a.id === id);
    if (account) {
      localStorage.setItem('user', JSON.stringify(account));
      set({ user: account });
    }
  },
  removeAccount: (id) => {
    const accounts = get().accounts.filter((a) => a.id !== id);
    localStorage.setItem('accounts', JSON.stringify(accounts));
    set({ accounts });
    if (get().user?.id === id && accounts.length > 0) {
      set({ user: accounts[0] });
      localStorage.setItem('user', JSON.stringify(accounts[0]));
    }
  },
}));
