import { Search } from 'lucide-react';
import { useEmailStore } from '@/stores/emailStore';
import { cn } from '@/lib/utils';

export function ThreadList() {
  const { emails, selectedId, selectEmail, activeFolder, searchQuery, setSearch } = useEmailStore();

  const filtered = emails
    .filter((e) => e.folder === activeFolder)
    .filter((e) =>
      !searchQuery ||
      e.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.from.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.preview.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex h-full w-80 flex-col border-r border-border bg-card">
      <div className="border-b border-border p-3">
        <div className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search emails..."
            value={searchQuery}
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Search className="mb-2 h-8 w-8 opacity-40" />
            <p className="text-sm">No emails found</p>
          </div>
        ) : (
          filtered.map((email) => (
            <button
              key={email.id}
              onClick={() => selectEmail(email.id)}
              className={cn(
                'w-full border-b border-border px-4 py-3 text-left transition-colors',
                selectedId === email.id ? 'bg-primary/5' : 'hover:bg-muted/50',
                !email.read && 'bg-primary/[0.02]'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <span className={cn('text-sm truncate', !email.read ? 'font-semibold text-foreground' : 'text-foreground')}>
                  {email.from.name}
                </span>
                <span className="shrink-0 text-[11px] text-muted-foreground">{formatDate(email.date)}</span>
              </div>
              <p className={cn('mt-0.5 truncate text-sm', !email.read ? 'font-medium text-foreground' : 'text-foreground/80')}>
                {email.subject}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{email.preview}</p>
              {!email.read && (
                <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
