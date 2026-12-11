import { useEffect, useState } from 'react';
import { X, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion, AnimatePresence } from 'framer-motion';
import { useEmailStore } from '@/stores/emailStore';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface ComposeModalProps {
  open: boolean;
  onClose: () => void;
  initialTo?: string;
  initialSubject?: string;
  gmailConnected?: boolean;
  gmailConfigured?: boolean;
  onSent?: () => void;
}

export function ComposeModal({
  open,
  onClose,
  initialTo = '',
  initialSubject = '',
  gmailConnected = false,
  gmailConfigured = false,
  onSent,
}: ComposeModalProps) {
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const addEmail = useEmailStore((s) => s.addEmail);
  const setFolder = useEmailStore((s) => s.setFolder);

  useEffect(() => {
    if (open) {
      setTo(initialTo);
      setSubject(initialSubject);
      setBody('');
    }
  }, [open, initialTo, initialSubject]);

  const handleSend = async () => {
    if (!to || !subject) return;
    setSending(true);
    try {
      if (gmailConnected && gmailConfigured) {
        await api.mail.google.send({ to: to.trim(), subject: subject.trim(), body });
        setFolder('sent');
        toast.success('Message sent from your Gmail');
        onSent?.();
      } else {
        const { email } = await api.emails.send({ to: to.trim(), subject: subject.trim(), body });
        addEmail(email);
        setFolder('sent');
        toast.success('Message sent');
        onSent?.();
      }
      onClose();
      setTo('');
      setSubject('');
      setBody('');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Send failed');
    } finally {
      setSending(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end justify-end p-4 sm:items-center sm:justify-center"
        >
          <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative z-10 flex w-full max-w-lg flex-col rounded-xl border border-border bg-card shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold text-foreground">New Message</h2>
              <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              {gmailConnected && gmailConfigured && (
                <p className="text-[11px] text-muted-foreground">Sending via your connected Gmail account.</p>
              )}
              <div className="space-y-1">
                <Label className="text-xs">To</Label>
                <Input placeholder="recipient@example.com" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Subject</Label>
                <Input placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Message</Label>
                <textarea
                  rows={8}
                  placeholder="Write your message..."
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-ring resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end border-t border-border px-4 py-3">
              <Button onClick={handleSend} disabled={sending || !to || !subject} size="sm" className="gap-2">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
