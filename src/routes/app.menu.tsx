import { DomainLink } from '@/components/DomainLink';
import { createFileRoute, Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeProvider';
import { useI18n } from '@/lib/i18n';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import sectionProfile from '@/assets/sauti-icons/section-profile.svg';
import sectionPrivacy from '@/assets/sauti-icons/section-privacy.svg';
import sectionCare from '@/assets/sauti-icons/section-care.svg';
import sectionSettings from '@/assets/sauti-icons/section-settings.svg';
import iLanguage from '@/assets/sauti-icons/item-language.svg';
import iGlobe from '@/assets/sauti-icons/item-globe.svg';
import iJournal from '@/assets/sauti-icons/item-journal.svg';
import iChild from '@/assets/sauti-icons/item-child.svg';
import iPrivacy from '@/assets/sauti-icons/item-privacy.svg';
import iExport from '@/assets/sauti-icons/item-export.svg';
import iReferral from '@/assets/sauti-icons/item-referral.svg';
import iAssistant from '@/assets/sauti-icons/item-assistant.svg';
import chevron from '@/assets/sauti-icons/chevron.svg';
import { useStaffRoles } from '@/components/app/StaffGate';

type AppPath = '/app/profile' | '/app/journal' | '/app/children' | '/app/growth' | '/app/referrals' | '/app/assistant' | '/app/pregnancy' | '/app/antenatal' | '/app/nutrition' | '/app/admin-facilities';
type Item = { to: AppPath | '/privacy'; en: [string, string]; sub: [string, string]; icon: string; tile: string };
// Sections follow Figma "P30 · Menu". Only screens that exist today are listed.
const sections: { icon: string; title: [string, string]; items: Item[] }[] = [
  { icon: sectionProfile, title: ['Your space', 'Nafasi yako'], items: [
    { to: '/app/profile', en: ['Language & profile', 'Lugha na wasifu'], sub: ['Your name, language and account', 'Jina lako, lugha na akaunti'], icon: iLanguage, tile: 'bg-lavender' },
    { to: '/app/journal', en: ['Private journal', 'Shajara binafsi'], sub: ['Notes, questions and check-ins', 'Maandishi, maswali na hali ya moyo'], icon: iJournal, tile: 'bg-lavender' },
    { to: '/app/children', en: ['Child profiles', 'Wasifu wa watoto'], sub: ['Growth, visits and nutrition', 'Ukuaji, kliniki na lishe'], icon: iChild, tile: 'bg-cream' },
    { to: '/app/growth', en: ['Growth measurements', 'Vipimo vya ukuaji'], sub: ['Record weight and height over time', 'Rekodi uzito na urefu kwa muda'], icon: iChild, tile: 'bg-mint' },
  ] },
  { icon: sectionPrivacy, title: ['Privacy & data', 'Faragha na data'], items: [
    { to: '/app/profile', en: ['Export or delete my data', 'Pakua au futa data yangu'], sub: ['Download your records or close your account', 'Pakua kumbukumbu zako au funga akaunti'], icon: iExport, tile: 'bg-lavender' },
    { to: '/privacy', en: ['Privacy policy', 'Sera ya faragha'], sub: ['How your information is kept safe', 'Jinsi taarifa zako zinavyolindwa'], icon: iPrivacy, tile: 'bg-lavender' },
  ] },
  { icon: sectionCare, title: ['Care & support', 'Huduma na msaada'], items: [
    { to: '/app/referrals', en: ['My referrals', 'Rufaa zangu'], sub: ['Share a summary only with your consent', 'Shiriki muhtasari kwa ridhaa yako tu'], icon: iReferral, tile: 'bg-cream' },
    { to: '/app/assistant', en: ['Private assistant', 'Msaidizi binafsi'], sub: ['General health information, not diagnosis', 'Taarifa za jumla za afya, si utambuzi'], icon: iAssistant, tile: 'bg-lavender' },
  ] },
];

export const Route = createFileRoute('/app/menu')({ staticData: { sitemap: false }, head: () => seo('App menu', 'All Sauti Salama wellbeing tools and personal settings.'), component: Menu });

function Row({ item }: { item: Item }) {
  const text = useAppText();
  const body: ReactNode = <>
    <span className={`grid size-[46px] shrink-0 place-items-center rounded-[13px] ${item.tile}`}><img src={item.icon} alt="" width={36} height={36} className="size-9" /></span>
    <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold text-plum dark:text-foreground">{text(...item.en)}</span><span className="mt-1 block text-sm text-muted-foreground">{text(...item.sub)}</span></span>
    <img src={chevron} alt="" width={20} height={20} className="size-5 shrink-0" />
  </>;
  const cls = 'flex min-h-[74px] items-center gap-3.5 rounded-[18px] border bg-card py-3.5 pl-3.5 pr-3 transition-colors hover:border-primary';
  return item.to === '/privacy' ? <DomainLink destination="site" to="/privacy" className={cls}>{body}</DomainLink> : <Link to={item.to} className={cls}>{body}</Link>;
}

function Menu() {
  const text = useAppText(); const { lang, setLang } = useI18n();
  return <div className="mx-auto max-w-2xl">
    <PageTitle title={text('Menu', 'Menyu')} />
    <div className="space-y-6">
      {sections.map(section => <section key={section.title[0]} aria-labelledby={`menu-${section.title[0]}`}>
        <h2 id={`menu-${section.title[0]}`} className="mb-3 flex items-center gap-2.5 text-[19px] font-bold text-plum dark:text-foreground"><img src={section.icon} alt="" width={30} height={30} className="size-[30px]" />{text(...section.title)}</h2>
        <div className="space-y-3">{section.items.map(item => <Row key={item.en[0]} item={item} />)}</div>
      </section>)}
      <section aria-labelledby="menu-app">
        <h2 id="menu-app" className="mb-3 flex items-center gap-2.5 text-[19px] font-bold text-plum dark:text-foreground"><img src={sectionSettings} alt="" width={30} height={30} className="size-[30px]" />{text('App', 'Programu')}</h2>
        <div className="space-y-3 rounded-[18px] border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-3"><span className="flex items-center gap-3.5"><span className="grid size-[46px] place-items-center rounded-[13px] bg-lavender"><img src={iGlobe} alt="" width={36} height={36} className="size-9" /></span><span className="text-[15px] font-bold text-plum dark:text-foreground">{text('Language', 'Lugha')}</span></span>
            <div role="group" aria-label={text('Language', 'Lugha')} className="flex gap-2"><Button type="button" variant={lang === 'sw' ? 'default' : 'outline'} className="min-h-11" onClick={() => setLang('sw')}>Kiswahili</Button><Button type="button" variant={lang === 'en' ? 'default' : 'outline'} className="min-h-11" onClick={() => setLang('en')}>English</Button></div></div>
          <div className="flex items-center justify-between gap-3 border-t pt-3"><span className="text-[15px] font-bold text-plum dark:text-foreground">{text('Light or dark theme', 'Mandhari angavu au giza')}</span><ThemeToggle className="min-h-11 min-w-11 rounded-lg" /></div>
        </div>
      </section>
      <StaffLinks />
    </div>
  </div>;
}

/** Links to staff pages, shown only to accounts with the admin or clinician role. */
function StaffLinks() {
  const text = useAppText();
  const { data: roles } = useStaffRoles();
  if (!roles || (!roles.admin && !roles.clinician)) return null;
  const links: { to: '/app/admin-review' | '/app/admin-impact' | '/app/admin-facilities'; label: string }[] = [
    { to: '/app/admin-review', label: text('Clinical review', 'Ukaguzi wa kitabibu') },
    ...(roles.admin ? [
      { to: '/app/admin-impact' as const, label: text('Impact report', 'Ripoti ya matokeo') },
      { to: '/app/admin-facilities' as const, label: text('Manage facilities', 'Simamia vituo') },
    ] : []),
  ];
  return <section aria-labelledby="menu-staff" className="rounded-[18px] border bg-card p-4">
    <h2 id="menu-staff" className="text-[15px] font-bold text-plum dark:text-foreground">{text('Review team', 'Timu ya ukaguzi')}</h2>
    <ul className="mt-2">{links.map(l => <li key={l.to}><Link to={l.to} className="flex min-h-11 items-center text-base font-semibold text-primary underline-offset-2 hover:underline">{l.label}</Link></li>)}</ul>
  </section>;
}
