import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from 'cmdk';
import { Inbox, Send, FileText, Trash2, PenSquare, Search, Moon, Sun, LogOut } from 'lucide-react';
import { useEmailStore } from '@/stores/emailStore';
import { useThemeStore } from '@/stores/themeStore';
import { useAuthStore } from '@/stores/authStore';
import { AnimatePresence, motion } from 'framer-motion';

interface CommandPaletteProps {
  onCompose: () => void;
}

export function CommandPalette({ onCompose }: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const { setFolder } = useEmailStore();
  const { toggle, isDark } = useThemeStore();
  const { logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, []);

  const runAction = useCallback((action: () => void) => {
    action();
    setOpen(false);
  }, []);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-start justify-center pt-[20vh]"
      >
        <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-border bg-card shadow-2xl"
        >
          <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
            <CommandInput placeholder="Type a command or search..." className="h-11 border-b border-border bg-transparent px-4 text-sm text-foreground placeholder:text-muted-foreground outline-none" />
            <CommandList className="max-h-72 overflow-y-auto p-2">
              <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">No results found.</CommandEmpty>
              <CommandGroup heading="Navigation">
                <CommandItem onSelect={() => runAction(() => setFolder('inbox'))} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  <Inbox className="h-4 w-4 text-muted-foreground" /> Go to Inbox
                </CommandItem>
                <CommandItem onSelect={() => runAction(() => setFolder('sent'))} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  <Send className="h-4 w-4 text-muted-foreground" /> Go to Sent
                </CommandItem>
                <CommandItem onSelect={() => runAction(() => setFolder('drafts'))} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  <FileText className="h-4 w-4 text-muted-foreground" /> Go to Drafts
                </CommandItem>
                <CommandItem onSelect={() => runAction(() => setFolder('trash'))} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  <Trash2 className="h-4 w-4 text-muted-foreground" /> Go to Trash
                </CommandItem>
              </CommandGroup>
              <CommandGroup heading="Actions">
                <CommandItem onSelect={() => runAction(onCompose)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  <PenSquare className="h-4 w-4 text-muted-foreground" /> Compose Email
                </CommandItem>
                <CommandItem onSelect={() => runAction(toggle)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  {isDark ? <Sun className="h-4 w-4 text-muted-foreground" /> : <Moon className="h-4 w-4 text-muted-foreground" />}
                  Toggle {isDark ? 'Light' : 'Dark'} Mode
                </CommandItem>
                <CommandItem onSelect={() => runAction(() => { logout(); navigate('/signin'); })} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground cursor-pointer aria-selected:bg-muted">
                  <LogOut className="h-4 w-4 text-muted-foreground" /> Sign Out
                </CommandItem>
              </CommandGroup>
            </CommandList>
            <div className="border-t border-border px-4 py-2">
              <p className="text-[11px] text-muted-foreground">Press <kbd className="rounded bg-muted px-1 py-0.5 text-[10px] font-mono">ESC</kbd> to close</p>
            </div>
          </Command>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
