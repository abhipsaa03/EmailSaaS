import { Inbox, Send, FileText, Trash2, PenSquare, LogOut, Moon, Sun, Mail, ChevronDown, Plus, Check, Link2 } from 'lucide-react';
import { useEmailStore } from '@/stores/emailStore';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

const folders = [
  { id: 'inbox', label: 'Inbox', icon: Inbox },
  { id: 'sent', label: 'Sent', icon: Send },
  { id: 'drafts', label: 'Drafts', icon: FileText },
  { id: 'trash', label: 'Trash', icon: Trash2 },
];

interface AppSidebarProps {
  onCompose: () => void;
  gmailConfigured?: boolean;
  gmailConnected?: boolean;
  googleMailAddress?: string | null;
  onConnectGmail?: () => void;
  onDisconnectGmail?: () => void;
  gmailActionLoading?: boolean;
}

export function AppSidebar({
  onCompose,
  gmailConfigured = false,
  gmailConnected = false,
  googleMailAddress = null,
  onConnectGmail,
  onDisconnectGmail,
  gmailActionLoading = false,
}: AppSidebarProps) {
  const { activeFolder, setFolder, emails } = useEmailStore();
  const { user, logout, accounts, switchAccount } = useAuthStore();
  const { isDark, toggle } = useThemeStore();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/signin'); };

  const unreadCount = (folder: string) => emails.filter((e) => e.folder === folder && !e.read).length;

  return (
    <div className="flex h-full w-60 flex-col border-r border-sidebar-border bg-sidebar">
      <div className="flex items-center gap-2 border-b border-sidebar-border px-4 py-4">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-primary">
          <Mail className="h-4 w-4 text-sidebar-primary-foreground" />
        </div>
        <span className="text-base font-semibold text-sidebar-accent-foreground">FlowMail</span>
      </div>

      <div className="px-3 pt-4 space-y-2">
        {/* Account Switcher Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-2 rounded-lg border border-sidebar-border px-3 py-2 text-sm transition-colors hover:bg-sidebar-accent/50">
              <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-[10px] font-semibold text-sidebar-primary-foreground">
                {user?.name?.charAt(0) || 'U'}
              </div>
              <div className="flex-1 min-w-0 text-left">
                <p className="truncate text-xs font-medium text-sidebar-accent-foreground">{user?.email || 'Select account'}</p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-sidebar-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            {accounts.map((account) => (
              <DropdownMenuItem
                key={account.id}
                onClick={() => switchAccount(account.id)}
                className="flex items-center gap-2"
              >
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                  {account.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="truncate text-xs font-medium">{account.name}</p>
                  <p className="truncate text-[10px] text-muted-foreground">{account.email}</p>
                </div>
                {user?.id === account.id && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="flex items-center gap-2 text-muted-foreground">
              <Plus className="h-3.5 w-3.5" />
              <span className="text-xs">Add account</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button onClick={onCompose} className="w-full gap-2" size="sm">
          <PenSquare className="h-4 w-4" />
          Compose
        </Button>

        <div className="rounded-lg border border-sidebar-border bg-sidebar-accent/20 px-3 py-2 space-y-2">
          <p className="text-[10px] font-medium text-sidebar-accent-foreground">Gmail inbox</p>
          {gmailConnected ? (
            <>
              <p className="truncate text-[10px] text-sidebar-foreground/80" title={googleMailAddress || ''}>
                {googleMailAddress || 'Connected'}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 w-full text-xs"
                onClick={() => onDisconnectGmail?.()}
                disabled={gmailActionLoading}
              >
                Disconnect
              </Button>
            </>
          ) : (
            <>
              {!gmailConfigured && (
                <p className="text-[10px] leading-snug text-sidebar-foreground/70">
                  Add Google OAuth env vars on the server, then connect your account.
                </p>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 w-full gap-1 text-xs"
                onClick={() => onConnectGmail?.()}
                disabled={!gmailConfigured || gmailActionLoading}
              >
                <Link2 className="h-3 w-3" />
                Connect Gmail
              </Button>
            </>
          )}
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-0.5 px-2">
        {folders.map((f) => {
          const count = unreadCount(f.id);
          return (
            <button
              key={f.id}
              onClick={() => setFolder(f.id)}
              className={cn(
                'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors',
                activeFolder === f.id
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
              )}
            >
              <f.icon className="h-4 w-4" />
              <span className="flex-1 text-left">{f.label}</span>
              {count > 0 && (
                <span className="rounded-full bg-sidebar-primary px-1.5 py-0.5 text-[10px] font-medium text-sidebar-primary-foreground">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-3 space-y-2">
        <button onClick={toggle} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors">
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {isDark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <div className="flex items-center gap-2 rounded-lg px-3 py-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-sidebar-accent text-xs font-medium text-sidebar-accent-foreground">
            {user?.name?.charAt(0) || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-xs font-medium text-sidebar-accent-foreground">{user?.name || 'User'}</p>
            <p className="truncate text-[10px] text-sidebar-foreground">{user?.email || ''}</p>
          </div>
          <button onClick={handleLogout} className="text-sidebar-foreground hover:text-sidebar-accent-foreground transition-colors">
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
