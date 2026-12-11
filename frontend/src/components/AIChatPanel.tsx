import { useState } from 'react';
import { X, Sparkles, Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useEmailStore } from '@/stores/emailStore';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import type { Email } from '@/stores/emailStore';

interface AIChatPanelProps {
  open: boolean;
  onClose: () => void;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const quickActions = [
  { label: 'Summarize this email', prompt: 'Please summarize this email concisely.' },
  { label: 'Draft a reply', prompt: 'Draft a professional reply to this email.' },
  { label: 'Extract action items', prompt: 'Extract all action items from this email.' },
];

function buildEmailContext(selectedEmail: Email | undefined): string {
  if (!selectedEmail) return '';
  const strip = selectedEmail.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return [
    `Subject: ${selectedEmail.subject}`,
    `From: ${selectedEmail.from.name} <${selectedEmail.from.email}>`,
    `To: ${selectedEmail.to}`,
    `Body: ${strip.slice(0, 8000)}${strip.length > 8000 ? '…' : ''}`,
  ].join('\n');
}

export function AIChatPanel({ open, onClose }: AIChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { emails, selectedId } = useEmailStore();
  const selectedEmail = emails.find((e) => e.id === selectedId);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMsg: Message = { role: 'user', content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    const context = buildEmailContext(selectedEmail);

    try {
      const { reply } = await api.chat.send(text, context || undefined);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'AI request failed');
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Something went wrong. Check your connection and API key, then try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 300 }}
          className="fixed right-0 top-0 z-40 flex h-full w-96 flex-col border-l border-border bg-card shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-sm font-semibold text-foreground">AI Assistant</h2>
            </div>
            <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
          </div>

          {messages.length === 0 && (
            <div className="space-y-2 p-4">
              <p className="text-xs text-muted-foreground mb-3">Quick actions:</p>
              {quickActions.map((a) => (
                <button
                  key={a.label}
                  onClick={() => sendMessage(a.prompt)}
                  className="w-full rounded-lg border border-border p-3 text-left text-sm text-foreground hover:bg-muted/50 transition-colors"
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex-1 overflow-y-auto scrollbar-thin p-4 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={msg.role === 'user' ? 'flex justify-end' : ''}>
                <div
                  className={
                    msg.role === 'user'
                      ? 'max-w-[80%] rounded-xl bg-primary px-3 py-2 text-sm text-primary-foreground'
                      : 'max-w-[90%] rounded-xl bg-muted px-3 py-2 text-sm text-foreground whitespace-pre-wrap'
                  }
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-1 px-3 py-2">
                <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/40" style={{ animationDelay: '0ms' }} />
                <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/40" style={{ animationDelay: '150ms' }} />
                <div className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/40" style={{ animationDelay: '300ms' }} />
              </div>
            )}
          </div>

          <div className="border-t border-border p-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about this email..."
                className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-ring"
              />
              <Button type="submit" size="icon" disabled={!input.trim() || loading} className="shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
