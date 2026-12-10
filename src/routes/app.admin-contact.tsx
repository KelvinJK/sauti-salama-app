import { useState, type FormEvent } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, CheckCircle2, LogOut, Mail, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useAppAuth } from '@/components/app/AuthProvider';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import {
  fetchAdminContactMessages,
  fetchMyApiRoles,
  loginSautiApi,
  replyAdminContactMessage,
  signOut,
  startSession,
  updateAdminContactStatus,
} from '@/lib/sauti-api';

export const Route = createFileRoute('/app/admin-contact')({
  staticData: { sitemap: false },
  head: () => seo('Contact Inbox', 'Admin inbox for Sauti Salama website contact submissions.'),
  component: AdminContactInbox,
});

function AdminContactInbox() {
  const text = useAppText();
  const queryClient = useQueryClient();
  // One sign-in for the whole app: the shared API session carries the token.
  const { accessToken: token, loading: authLoading } = useAppAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [filter, setFilter] = useState<'all' | 'new' | 'reviewed' | 'archived'>('all');
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  const rolesQuery = useQuery({
    queryKey: ['sauti-api-roles', token],
    enabled: Boolean(token),
    queryFn: () => fetchMyApiRoles(),
    retry: false,
  });

  const isAdmin = Boolean(rolesQuery.data?.roles.includes('admin'));

  const messagesQuery = useQuery({
    queryKey: ['admin-contact', token, filter],
    enabled: Boolean(token && isAdmin),
    queryFn: () =>
      fetchAdminContactMessages(token, filter === 'all' ? undefined : filter),
  });

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await loginSautiApi(email.trim(), password);
      startSession(res);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  }

  function handleLogout() {
    signOut();
  }

  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['admin-contact'] });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'new' | 'reviewed' | 'archived' }) =>
      updateAdminContactStatus(token, id, status),
    onSuccess: () => {
      refresh();
      toast.success(text('Status updated.', 'Hali imesasishwa.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Update failed.'),
  });

  const replyMutation = useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) =>
      replyAdminContactMessage(token, id, message),
    onSuccess: () => {
      setReplyOpenId(null);
      setReplyText('');
      refresh();
      toast.success(text('Reply email sent via Resend.', 'Barua pepe ya jibu imetumwa kupitia Resend.'));
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Could not send reply.'),
  });

  if (authLoading) {
    return <p className="py-8 text-muted-foreground">{text('Loading…', 'Inapakia…')}</p>;
  }

  if (!token) {
    return (
      <div className="max-w-md">
        <PageTitle
          title={text('Contact Inbox', 'Sanduku la Ujumbe')}
          sub={text(
            'Sign in with a Sauti Salama admin account to view and reply to website contact messages.',
            'Ingia na akaunti ya msimamizi wa Sauti Salama kuona na kujibu ujumbe wa tovuti.',
          )}
        />
        <form onSubmit={handleLogin} className="space-y-4 rounded-xl border bg-card p-6">
          <Input
            type="email"
            required
            placeholder="admin@sautisalama.health"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {authError && <p className="text-sm text-destructive">{authError}</p>}
          <Button type="submit" className="w-full">
            {text('Sign in', 'Ingia')}
          </Button>
        </form>
      </div>
    );
  }

  if (rolesQuery.isLoading) {
    return <p className="py-8 text-muted-foreground">{text('Checking permissions…', 'Inakagua ruhusa…')}</p>;
  }

  if (!isAdmin) {
    return (
      <div className="space-y-4">
        <PageTitle title={text('Contact Inbox', 'Sanduku la Ujumbe')} />
        <p className="text-muted-foreground">
          {text('Admin role is required to view contact submissions.', 'Jukumu la msimamizi linahitajika.')}
        </p>
        <Button variant="outline" onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          {text('Sign out', 'Toka')}
        </Button>
      </div>
    );
  }

  const messages = messagesQuery.data ?? [];

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageTitle
          title={text('Contact Inbox', 'Sanduku la Ujumbe')}
          sub={text(
            'Review incoming messages from /contact and send direct replies via Resend.',
            'Pitia ujumbe unaoingia kutoka /contact na tuma majibu kupitia Resend.',
          )}
        />
        <Button variant="ghost" onClick={handleLogout}>
          <LogOut className="mr-1.5 h-4 w-4" />
          {text('Sign out', 'Toka')}
        </Button>
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {(['all', 'new', 'reviewed', 'archived'] as const).map((tab) => (
          <Button
            key={tab}
            size="sm"
            variant={filter === tab ? 'default' : 'outline'}
            onClick={() => setFilter(tab)}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </Button>
        ))}
      </div>

      {messagesQuery.isLoading ? (
        <p className="text-muted-foreground">{text('Loading messages…', 'Inapakia ujumbe…')}</p>
      ) : messages.length === 0 ? (
        <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
          {text('No contact messages in this view yet.', 'Hakuna ujumbe katika sehemu hii bado.')}
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((m) => (
            <article key={m.id} className="rounded-xl border bg-card p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-bold text-foreground">{m.name}</h2>
                    <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-semibold text-primary">
                      {m.topic}
                    </span>
                    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold uppercase text-muted-foreground">
                      {m.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {m.email}
                    {m.organization ? ` · ${m.organization}` : ''} · {m.language.toUpperCase()} ·{' '}
                    {new Date(m.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setReplyOpenId(replyOpenId === m.id ? null : m.id);
                      setReplyText('');
                    }}
                  >
                    <Mail className="mr-1.5 h-3.5 w-3.5" />
                    Reply
                  </Button>
                  {m.status !== 'reviewed' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => statusMutation.mutate({ id: m.id, status: 'reviewed' })}
                    >
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-teal" />
                      Mark reviewed
                    </Button>
                  )}
                  {m.status !== 'archived' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => statusMutation.mutate({ id: m.id, status: 'archived' })}
                    >
                      <Archive className="mr-1.5 h-3.5 w-3.5" />
                      Archive
                    </Button>
                  )}
                </div>
              </div>

              <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                {m.message}
              </p>

              {replyOpenId === m.id && (
                <div className="mt-4 space-y-3 border-t pt-4">
                  <Textarea
                    rows={3}
                    placeholder={`Write an email reply to ${m.name} (${m.email})…`}
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={replyMutation.isPending || replyText.trim().length < 2}
                      onClick={() => replyMutation.mutate({ id: m.id, message: replyText.trim() })}
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5" />
                      Send reply via Resend
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setReplyOpenId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
