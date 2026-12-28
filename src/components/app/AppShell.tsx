import { DomainLink } from '@/components/DomainLink';
import { Link, useLocation } from '@tanstack/react-router';
import { Shield, UserRound, Heart, Search, WifiOff } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { registerServiceWorker, useOffline } from '@/lib/register-sw';
import logo from '@/assets/logo-mark.png';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { useAppText } from '@/lib/app-copy';
import { useAppAuth } from './AuthProvider';
import { ThemeToggle } from '@/components/ThemeProvider';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { QuickExit } from './Safety';
import tabHome from '@/assets/sauti-icons/tab-home.svg';
import tabLearn from '@/assets/sauti-icons/tab-learn.svg';
import tabCycle from '@/assets/sauti-icons/tab-cycle.svg';
import tabCycleActive from '@/assets/sauti-icons/tab-cycle-active.svg';
import tabCare from '@/assets/sauti-icons/tab-care.svg';
import tabMenu from '@/assets/sauti-icons/tab-menu.svg';
import tabMenuActive from '@/assets/sauti-icons/tab-menu-active.svg';

const tabs = [
  { to: '/app/home', en: 'Home', sw: 'Nyumbani', icon: tabHome, active: tabHome },
  { to: '/app/learn', en: 'Learn', sw: 'Jifunze', icon: tabLearn, active: tabLearn },
  { to: '/app/cycle', en: 'Cycle', sw: 'Mzunguko', icon: tabCycle, active: tabCycleActive },
  { to: '/app/care', en: 'Care', sw: 'Huduma', icon: tabCare, active: tabCare },
  { to: '/app/menu', en: 'Menu', sw: 'Menyu', icon: tabMenu, active: tabMenuActive },
] as const;
// Sub-pages light up the tab they belong to, so people always see where they are.
const tabSections: Record<(typeof tabs)[number]['to'], string[]> = {
  '/app/home': ['/app/home'],
  '/app/learn': ['/app/learn'],
  '/app/cycle': ['/app/cycle', '/app/journal', '/app/check-ins'],
  '/app/care': ['/app/care', '/app/urgent', '/app/pregnancy', '/app/antenatal', '/app/postnatal', '/app/children', '/app/growth', '/app/nutrition', '/app/find-care', '/app/referrals', '/app/assistant'],
  '/app/menu': ['/app/menu', '/app/profile', '/app/admin-contact', '/app/admin-courses', '/app/admin-facilities', '/app/admin-review', '/app/admin-impact'],
};
export function activeTab(pathname: string) {
  return tabs.find(t => tabSections[t.to].some(p => pathname === p || pathname.startsWith(`${p}/`)))?.to;
}
export function AppShell({ children }: { children: ReactNode }) {
  const text = useAppText();
  const { user } = useAppAuth();
  const { pathname } = useLocation();
  const welcome = pathname === '/app' || pathname === '/app/';
  const tracking = ['/app/cycle', '/app/journal', '/app/check-ins'].some(p => pathname.startsWith(p));
  const current = activeTab(pathname);
  const quickExit = tracking || pathname === '/app/assistant' || pathname === '/app/home';
  const offline = useOffline();
  useEffect(() => { registerServiceWorker(); }, []);
  return <div className="min-h-screen bg-background">
    <a href="#app-main" className="sr-only focus:not-sr-only">{text('Skip to content', 'Ruka kwenda maudhui')}</a>
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b bg-card px-4 md:h-20 md:px-8">
      <Link to="/app/home" className="flex min-w-0 items-center gap-2"><img src={logo} alt="" className="h-9 w-9 shrink-0 object-contain md:h-11 md:w-11" /><span className="truncate text-lg font-bold text-plum dark:text-foreground md:font-display md:text-xl md:font-extrabold md:text-primary">SautiSalama</span></Link>
      <div className="flex shrink-0 items-center gap-2">
        {!welcome && quickExit && <QuickExit />}
        {!welcome && <IconLink to="/app/search" label={text('Search', 'Tafuta')}><Search /></IconLink>}
        <ThemeToggle className={`min-h-11 min-w-11 rounded-lg ${welcome ? '' : 'hidden md:inline-flex'}`} />
        {!welcome && <IconLink to="/app/profile" label={user ? text('Profile', 'Wasifu') : text('Sign in', 'Ingia')}><UserRound /></IconLink>}
      </div>
    </header>
    {offline && <div role="status" className="sticky top-16 z-20 flex items-start gap-2 border-b bg-muted px-4 py-2.5 text-[14px] text-foreground md:top-20 md:px-8"><WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{text('Offline · Urgent help, saved guides, and your local records still work', 'Nje ya mtandao · Msaada wa dharura, miongozo na kumbukumbu zako bado zinafanya kazi')}</span></div>}
    {!welcome && <aside className="fixed bottom-0 left-0 top-20 hidden w-60 flex-col border-r bg-card p-5 md:flex">
      <p className="mb-5 px-3 text-xs font-bold uppercase text-muted-foreground">{text('My wellbeing', 'Ustawi wangu')}</p>
      <nav aria-label={text('App navigation', 'Urambazaji wa programu')} className="space-y-1">{tabs.map(tab => { const on = current === tab.to; return <Link key={tab.to} to={tab.to} aria-current={on ? 'page' : undefined} className={`flex h-12 items-center gap-3 rounded-[13px] px-3 text-base transition-colors ${on ? 'bg-accent font-bold text-primary' : 'text-muted-foreground hover:bg-muted'}`}><img src={on ? tab.active : tab.icon} alt="" width={28} height={28} className="size-7" />{text(tab.en, tab.sw)}</Link>; })}</nav>
      <div className="mt-auto space-y-4 px-3"><Heart className="text-secondary" /><p className="text-sm font-semibold">{text('Your health. Your voice.', 'Afya yako. Sauti yako.')}</p><DomainLink destination="site" to="/privacy" className="flex items-center gap-2 text-xs text-muted-foreground"><Shield className="h-4 w-4" />{text('Privacy & safety', 'Faragha na usalama')}</DomainLink><DomainLink destination="site" to="/" className="block text-xs text-primary">{text('Sauti Salama website', 'Tovuti ya Sauti Salama')}</DomainLink></div>
    </aside>}
    <main id="app-main" className={`mx-auto max-w-7xl px-[22px] pt-6 md:pt-8 md:px-10 ${welcome ? 'pb-10' : 'pb-28 md:ml-60 md:pb-10'}`}>{children}</main>
    {!welcome && <nav aria-label={text('Main tabs', 'Vichupo vikuu')} className="fixed inset-x-0 bottom-0 z-40 flex justify-between border-t bg-card px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">{tabs.map(tab => { const on = current === tab.to; return <Link key={tab.to} to={tab.to} aria-current={on ? 'page' : undefined} className={`flex h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[13px] text-xs ${on ? 'bg-accent font-bold text-primary' : 'text-muted-foreground'}`}><img src={on ? tab.active : tab.icon} alt="" width={28} height={28} className="size-7" /><span className="max-w-full truncate px-1">{text(tab.en, tab.sw)}</span></Link>; })}</nav>}
  </div>;
}
function IconLink({ to, label, children }: { to: '/app/search' | '/app/profile'; label: string; children: ReactNode }) {
  return <TooltipProvider><Tooltip><TooltipTrigger asChild><Button asChild variant="outline" size="icon" className="min-h-11 min-w-11"><Link to={to} aria-label={label}>{children}</Link></Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip></TooltipProvider>;
}
export function PageTitle({ title, sub }: { title: string; sub?: string }) {
  return <div className="mb-8"><h1 className="font-display text-3xl font-extrabold text-plum dark:text-foreground">{title}</h1>{sub && <p className="mt-3 max-w-2xl text-muted-foreground">{sub}</p>}</div>;
}
