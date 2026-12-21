import { createFileRoute, Link } from '@tanstack/react-router';
import { MapPin, Ruler, Baby, CalendarCheck, HeartHandshake, Sprout, Salad, Send, MessageCircle, ChevronRight, type LucideIcon } from 'lucide-react';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import { FacilityDirectory } from '@/components/care/FacilityDirectory';
import { UrgentHelpBanner } from '@/components/app/Safety';

export const Route = createFileRoute('/app/care')({ staticData: { sitemap: false },
  head: () => seo('Find care in Tanzania', 'Browse verified health facilities and filter by district and services.'),
  component: CareHub,
});



type HubRow = { to?: '/app/pregnancy' | '/app/antenatal' | '/app/postnatal' | '/app/children' | '/app/growth' | '/app/nutrition' | '/app/find-care' | '/app/referrals' | '/app/assistant'; icon: LucideIcon; bg: string; t: [string, string]; s: [string, string]; soon?: boolean };
const hubSections: Array<{ t: [string, string]; rows: HubRow[] }> = [
  { t: ['Maternal care', 'Huduma ya mama'], rows: [
    { to: '/app/pregnancy', icon: Baby, bg: 'bg-peach', t: ['Pregnancy journey', 'Safari ya ujauzito'], s: ['Week-by-week information for you and baby', 'Taarifa za kila wiki kwako na mtoto'] },
    { to: '/app/antenatal', icon: CalendarCheck, bg: 'bg-lavender', t: ['Antenatal planner', 'Mpango wa kliniki'], s: ['Plan and remember clinic visits', 'Panga na kumbuka mahudhurio ya kliniki'] },
    { to: '/app/postnatal', icon: HeartHandshake, bg: 'bg-pink', t: ['Postnatal support', 'Msaada baada ya kujifungua'], s: ['Care for you after birth', 'Huduma kwako baada ya kujifungua'] },
  ] },
  { t: ['Child health', 'Afya ya mtoto'], rows: [
    { to: '/app/children', icon: Sprout, bg: 'bg-mint', t: ['Child profiles', 'Wasifu wa watoto'], s: ['Private profiles for each child', 'Wasifu binafsi kwa kila mtoto'] },
    { to: '/app/growth', icon: Ruler, bg: 'bg-lavender', t: ['Growth measurements', 'Vipimo vya ukuaji'], s: ['Record weight and height over time', 'Rekodi uzito na urefu kwa muda'] },
    { to: '/app/nutrition', icon: Salad, bg: 'bg-peach', t: ['Nutrition library', 'Maktaba ya lishe'], s: ['Healthy meals for the family', 'Milo bora kwa familia'] },
  ] },
  { t: ['Get support', 'Pata msaada'], rows: [
    { to: '/app/find-care', icon: MapPin, bg: 'bg-mint', t: ['Find care', 'Tafuta huduma'], s: ['Search facilities by district and service', 'Tafuta vituo kwa wilaya na huduma'] },
    { to: '/app/referrals', icon: Send, bg: 'bg-lavender', t: ['My referrals', 'Rufaa zangu'], s: ['Share details only with your consent', 'Shiriki taarifa kwa idhini yako tu'] },
    { to: '/app/assistant', icon: MessageCircle, bg: 'bg-pink', t: ['Private assistant', 'Msaidizi binafsi'], s: ['Ask health questions privately', 'Uliza maswali ya afya kwa faragha'] },
  ] },
];
function CareHub() {
  const text = useAppText();
  return <><UrgentHelpBanner /><PageTitle title={text('Care', 'Huduma')} />{hubSections.map((section) => <section key={section.t[0]} className="mb-8"><h2 className="mb-3 text-lg font-bold">{text(...section.t)}</h2><ul className="divide-y overflow-hidden rounded-lg border bg-card">{section.rows.map((row) => { const Icon = row.icon; const inner = <><span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${row.bg}`}><Icon className="h-5 w-5 text-primary" /></span><span className="min-w-0 flex-1"><span className="block font-bold">{text(...row.t)}</span><span className="block truncate text-sm text-muted-foreground">{text(...row.s)}</span>{row.soon && <span className="mt-1 inline-block rounded-full bg-peach px-2 py-0.5 text-xs font-bold text-secondary-ink">{text('Coming soon', 'Inakuja hivi karibuni')}</span>}</span><ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" /></>; return <li key={row.t[0]}>{row.soon || !row.to ? <div aria-disabled="true" className="flex min-h-16 cursor-not-allowed items-center gap-4 p-4 opacity-60">{inner}</div> : <Link to={row.to} className="flex min-h-16 items-center gap-4 p-4 transition-colors hover:bg-muted">{inner}</Link>}</li>; })}</ul></section>)}</>;
}
export function CareDirectory() {
  const text = useAppText();
  return (
    <>
      <PageTitle title={text('Find care', 'Tafuta huduma')} sub={text('Maternal and child health facilities, filtered by where you are and what you need.', 'Vituo vya afya ya mama na mtoto, kulingana na mahali ulipo na huduma unayohitaji.')} />
      <FacilityDirectory />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button asChild variant="outline"><Link to="/app/referrals">{text('My referrals', 'Rufaa zangu')}</Link></Button>
      </div>
      <p className="mt-6 font-semibold">{text('In an emergency, go to the nearest health facility.', 'Katika dharura, nenda kituo cha afya kilicho karibu.')}</p>
    </>
  );
}
