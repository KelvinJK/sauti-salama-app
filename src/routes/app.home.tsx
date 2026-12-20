import { createFileRoute, Link } from '@tanstack/react-router';
import { ShieldCheck } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useAppText } from '@/lib/app-copy';
import { useAppAuth } from '@/components/app/AuthProvider';
import { appSeo as seo } from '@/lib/seo';
import { MoodCheckIn } from '@/components/app/MoodCheckIn';
import reproductive from '@/assets/sauti-icons/feature-reproductive.svg';
import cycle from '@/assets/sauti-icons/feature-cycle.svg';
import pregnancy from '@/assets/sauti-icons/feature-pregnancy.svg';
import child from '@/assets/sauti-icons/feature-child.svg';
import nutrition from '@/assets/sauti-icons/feature-nutrition.svg';
import journal from '@/assets/sauti-icons/feature-journal.svg';
import companion from '@/assets/sauti-icons/companion-ask.svg';
import facility from '@/assets/sauti-icons/facility.svg';
import chevron from '@/assets/sauti-icons/chevron-right.svg';

// Module tiles follow Figma "P04 · Home dashboard": pastel tile per module, embossed icon, bold label.
const modules = [
  { to: '/app/learn', k: 'f1', icon: reproductive, bg: 'bg-pink' },
  { to: '/app/cycle', k: 'f2', icon: cycle, bg: 'bg-lavender' },
  { to: '/app/pregnancy', k: 'f3', icon: pregnancy, bg: 'bg-cream' },
  { to: '/app/growth', k: 'f4', icon: child, bg: 'bg-mint' },
  { to: '/app/nutrition', k: 'f5', icon: nutrition, bg: 'bg-leaf' },
  { to: '/app/journal', k: 'f6', icon: journal, bg: 'bg-lavender' },
] as const;

export const Route = createFileRoute('/app/home')({ staticData: { sitemap: false }, head: () => seo('My wellbeing dashboard', 'Your Sauti Salama health education and private wellbeing tools.'), component: Home });

function Home() {
  const text = useAppText(); const { t } = useI18n(); const { user } = useAppAuth();
  return <div className="mx-auto max-w-4xl">
    <section className="mb-6">
      <h1 className="text-2xl font-bold leading-tight text-plum dark:text-foreground md:text-3xl">{text('Habari, welcome back', 'Habari, karibu tena')}</h1>
      <p className="mt-1.5 text-[15px] text-muted-foreground">{text('What would you like to explore today?', 'Ungependa kuchunguza nini leo?')}</p>
    </section>

    <nav aria-label={text('Your health modules', 'Moduli za afya yako')} className="grid grid-cols-2 gap-2.5 md:grid-cols-3 md:gap-4">
      {modules.map(({ to, k, icon, bg }) => <Link key={to} to={to} className={`flex min-h-[120px] flex-col gap-2.5 rounded-[18px] p-3.5 transition-shadow hover:shadow-emboss focus-visible:shadow-emboss ${bg}`}>
        <img src={icon} alt="" width={44} height={44} className="size-11" />
        <span className="break-words text-[15px] font-bold leading-snug text-plum dark:text-foreground">{t(k)}</span>
      </Link>)}
    </nav>

    <div className="mt-6 grid gap-3 md:grid-cols-2">
      <Link to="/app/assistant" className="flex items-center gap-3.5 rounded-[18px] bg-lavender p-3.5">
        <img src={companion} alt="" width={52} height={52} className="size-[52px] shrink-0" />
        <span className="flex-1 text-[15px] font-bold text-primary dark:text-foreground">{text('Ask a private health question', 'Uliza swali la afya kwa faragha')}</span>
        <img src={chevron} alt="" width={20} height={20} className="size-5 shrink-0" />
      </Link>
      <Link to="/app/find-care" className="flex items-center gap-3.5 rounded-[18px] bg-cream p-3.5">
        <img src={facility} alt="" width={46} height={46} className="size-[46px] shrink-0" />
        <span className="flex-1 text-[15px] font-bold text-plum dark:text-foreground">{text('Find verified healthcare services', 'Tafuta huduma za afya zilizothibitishwa')}</span>
        <img src={chevron} alt="" width={20} height={20} className="size-5 shrink-0" />
      </Link>
    </div>

    <section className="mt-8 rounded-[18px] border bg-card p-4 md:p-6" aria-labelledby="mood-title">
      <h2 id="mood-title" className="text-lg font-bold text-plum dark:text-foreground">{text('How are you feeling today?', 'Unajisikiaje leo?')}</h2>
      <MoodCheckIn />
      <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />{text(user ? 'Saved to your private account' : 'Guest mode · records stay on this device only', user ? 'Imehifadhiwa kwenye akaunti yako binafsi' : 'Hali ya mgeni · kumbukumbu zinabaki kwenye kifaa hiki tu')}</p>
    </section>

    <p className="mt-8 text-sm leading-relaxed text-muted-foreground">{t('disclaimer')}</p>
  </div>;
}
