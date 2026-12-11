import { useEffect, useState } from 'react';
import { Reply, Forward, Trash2, Sparkles, Star, Loader2 } from 'lucide-react';
import { useEmailStore } from '@/stores/emailStore';
import { Button } from '@/components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface EmailViewerProps {
  onReply?: () => void;
  onAskAI?: () => void;
}

export function EmailViewer({ onReply, onAskAI }: EmailViewerProps) {
  const { emails, selectedId, deleteEmail, updateEmail, activeFolder } = useEmailStore();
  const email = emails.find((e) => e.id === selectedId);
  const [bodyLoading, setBodyLoading] = useState(false);

  useEffect(() => {
    if (!email || email.source !== 'gmail' || !email.gmailId || email.bodyLoaded !== false) {
      setBodyLoading(false);
      return;
    }
    let cancelled = false;
    setBodyLoading(true);
    (async () => {
      try {
        const { email: full } = await api.mail.google.getMessage(email.gmailId!, activeFolder);
        if (!cancelled) {
          updateEmail(email.id, {
            body: full.body,
            bodyLoaded: true,
            preview: full.preview || email.preview,
          });
        }
      } catch (e) {
        if (!cancelled) {
          toast.error(e instanceof Error ? e.message : 'Could not load message');
          updateEmail(email.id, { bodyLoaded: true });
        }
      } finally {
        if (!cancelled) setBodyLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [email?.id, email?.source, email?.gmailId, email?.bodyLoaded, activeFolder, updateEmail]);

  const handleDelete = async () => {
    if (!email) return;
    try {
      if (email.source === 'gmail' && email.gmailId) {
        await api.mail.google.trash(email.gmailId);
      } else {
        await api.emails.delete(email.id);
      }
      deleteEmail(email.id);
      toast.success('Email moved to trash');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  if (!email) {
    return (
      <div className="flex flex-1 items-center justify-center bg-background">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
            <Star className="h-8 w-8 text-muted-foreground/40" />
          </div>
          <p className="text-sm text-muted-foreground">Select an email to read</p>
        </div>
      </div>
    );
  }

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const fromInitial = email.from.name?.charAt(0) || email.from.email?.charAt(0) || '?';

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={email.id}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="flex flex-1 flex-col bg-background"
      >
        <div className="flex items-center justify-between border-b border-border px-6 py-3">
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={onReply}>
              <Reply className="h-4 w-4" /> Reply
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground">
              <Forward className="h-4 w-4" /> Forward
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5 text-muted-foreground" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={onAskAI}>
            <Sparkles className="h-4 w-4" /> Ask AI
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-thin p-6">
          <h1 className="text-xl font-semibold text-foreground">{email.subject}</h1>

          <div className="mt-4 flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
              {fromInitial}
            </div>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="font-medium text-foreground">{email.from.name}</span>
                <span className="text-xs text-muted-foreground">&lt;{email.from.email}&gt;</span>
              </div>
              <p className="text-xs text-muted-foreground">to {email.to}</p>
              <p className="text-xs text-muted-foreground">{formatDate(email.date)}</p>
              {email.source === 'gmail' && (
                <p className="mt-1 text-[10px] text-muted-foreground">via Gmail</p>
              )}
            </div>
          </div>

          {bodyLoading ? (
            <div className="mt-10 flex justify-center text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : (
            <div
              className="mt-6 prose prose-sm max-w-none text-foreground"
              dangerouslySetInnerHTML={{ __html: email.body }}
            />
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
