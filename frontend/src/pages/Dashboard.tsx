import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppSidebar } from '@/components/AppSidebar';
import { ThreadList } from '@/components/ThreadList';
import { EmailViewer } from '@/components/EmailViewer';
import { ComposeModal } from '@/components/ComposeModal';
import { AIChatPanel } from '@/components/AIChatPanel';
import { CommandPalette } from '@/components/CommandPalette';
import { useEmailStore, type Email } from '@/stores/emailStore';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { toast } from 'sonner';

export default function Dashboard() {
  const [composeOpen, setComposeOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [emailsReady, setEmailsReady] = useState(false);
  const [mailTick, setMailTick] = useState(0);
  const [gmailActionLoading, setGmailActionLoading] = useState(false);
  const [gmailMeta, setGmailMeta] = useState<{
    configured: boolean;
    connected: boolean;
    googleMailAddress: string | null;
  } | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const setEmails = useEmailStore((s) => s.setEmails);
  const activeFolder = useEmailStore((s) => s.activeFolder);
  const authUserId = useAuthStore((s) => s.user?.id);
  const selectedEmail = useEmailStore((s) => s.emails.find((e) => e.id === s.selectedId));

  const bumpMail = useCallback(() => setMailTick((t) => t + 1), []);

  useEffect(() => {
    const g = searchParams.get('gmail');
    if (g === 'connected') {
      toast.success('Gmail connected — loading your real inbox');
      setSearchParams({}, { replace: true });
      bumpMail();
    }
    if (g === 'error') {
      toast.error(searchParams.get('message') || 'Could not connect Gmail');
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams, bumpMail]);

  useEffect(() => {
    setEmailsReady(false);
    const token = localStorage.getItem('token');
    if (!token) {
      setEmails([]);
      setGmailMeta(null);
      setEmailsReady(true);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const status = await api.mail.google.status();
        if (!cancelled) {
          setGmailMeta({
            configured: status.configured,
            connected: status.connected,
            googleMailAddress: status.googleMailAddress,
          });
        }

        let emails: Email[] = [];
        if (status.connected && status.configured) {
          const g = await api.mail.google.messages(activeFolder);
          emails = Array.isArray(g.emails) ? g.emails : [];
          if (activeFolder === 'sent') {
            const mongo = await api.emails.list();
            const appSent = mongo.emails.filter((e) => e.folder === 'sent');
            emails = [...emails, ...appSent].sort(
              (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
            );
          }
        } else {
          const mongo = await api.emails.list();
          if (!Array.isArray(mongo.emails)) {
            throw new Error('Unexpected response when loading inbox');
          }
          emails = mongo.emails.filter((e) => e.folder === activeFolder);
        }

        if (!cancelled) setEmails(emails);
      } catch (e) {
        if (!cancelled) {
          toast.error(e instanceof Error ? e.message : 'Could not load mail');
          setEmails([]);
        }
      } finally {
        if (!cancelled) setEmailsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [setEmails, authUserId, activeFolder, mailTick]);

  const handleConnectGmail = async () => {
    setGmailActionLoading(true);
    try {
      const { url } = await api.mail.google.authUrl();
      window.location.href = url;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not start Gmail sign-in');
      setGmailActionLoading(false);
    }
  };

  const handleDisconnectGmail = async () => {
    setGmailActionLoading(true);
    try {
      await api.mail.google.disconnect();
      toast.success('Gmail disconnected');
      bumpMail();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Disconnect failed');
    } finally {
      setGmailActionLoading(false);
    }
  };

  if (!emailsReady) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      <AppSidebar
        onCompose={() => setComposeOpen(true)}
        gmailConfigured={gmailMeta?.configured ?? false}
        gmailConnected={gmailMeta?.connected ?? false}
        googleMailAddress={gmailMeta?.googleMailAddress ?? null}
        onConnectGmail={handleConnectGmail}
        onDisconnectGmail={handleDisconnectGmail}
        gmailActionLoading={gmailActionLoading}
      />
      <ThreadList />
      <EmailViewer
        onReply={() => setComposeOpen(true)}
        onAskAI={() => setAiOpen(true)}
      />
      <ComposeModal
        open={composeOpen}
        onClose={() => setComposeOpen(false)}
        initialTo={selectedEmail ? selectedEmail.from.email : ''}
        initialSubject={selectedEmail ? `Re: ${selectedEmail.subject}` : ''}
        gmailConnected={gmailMeta?.connected ?? false}
        gmailConfigured={gmailMeta?.configured ?? false}
        onSent={bumpMail}
      />
      <AIChatPanel open={aiOpen} onClose={() => setAiOpen(false)} />
      <CommandPalette onCompose={() => setComposeOpen(true)} />
    </div>
  );
}
