import { createFileRoute, Link } from '@tanstack/react-router';
import iPregnancy from '@/assets/sauti-icons/feature-pregnancy.svg';
import iAntenatal from '@/assets/sauti-icons/header-cycle.svg';
import iPostnatal from '@/assets/sauti-icons/tab-care.svg';
import iChild from '@/assets/sauti-icons/item-child.svg';
import iNutrition from '@/assets/sauti-icons/feature-nutrition.svg';
import iReferral from '@/assets/sauti-icons/item-referral.svg';
import iAssistant from '@/assets/sauti-icons/item-assistant.svg';
import chevron from '@/assets/sauti-icons/chevron.svg';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import iFacility from '@/assets/sauti-icons/facility.svg';
import { FacilityDirectory } from '@/components/care/FacilityDirectory';
import { UrgentHelpBanner } from '@/components/app/Safety';

export const Route = createFileRoute('/app/care')({ staticData: { sitemap: false },
  head: () => seo('Find care in Tanzania', 'Browse verified health facilities and filter by district and services.'),
  component: CareHub,
});


type HubRow = { to?: '/app/pregnancy' | '/app/antenatal' | '/app/postnatal' | '/app/children' | '/app/growth' | '/app/nutrition' | '/app/find-care' | '/app/referrals' | '/app/assistant'; icon: string; bg: string; t: [string, string]; s: [string, string]; soon?: boolean };
const hubSections: Array<{ t: [string, string]; rows: HubRow[] }> = [
  { t: ['Maternal care', 'Huduma ya mama'], rows: [
    { to: '/app/pregnancy', icon: iPregnancy, bg: 'bg-cream', t: ['Pregnancy journey', 'Safari ya ujauzito'], s: ['Week-by-week information for you and baby', 'Taarifa za kila wiki kwako na mtoto'] },
    { to: '/app/antenatal', icon: iAntenatal, bg: 'bg-lavender', t: ['Antenatal planner', 'Mpango wa kliniki'], s: ['Plan and remember clinic visits', 'Panga na kumbuka mahudhurio ya kliniki'] },
    { to: '/app/postnatal', icon: iPostnatal, bg: 'bg-pink', t: ['Postnatal support', 'Msaada baada ya kujifungua'], s: ['Care for you after birth', 'Huduma kwako baada ya kujifungua'] },
  ] },
  { t: ['Child health', 'Afya ya mtoto'], rows: [
    { to: '/app/children', icon: iChild, bg: 'bg-mint', t: ['Child profiles', 'Wasifu wa watoto'], s: ['Private profiles for each child', 'Wasifu binafsi kwa kila mtoto'] },
    { to: '/app/growth', icon: iChild, bg: 'bg-lavender', t: ['Growth measurements', 'Vipimo vya ukuaji'], s: ['Record weight and height over time', 'Rekodi uzito na urefu kwa muda'] },
    { to: '/app/nutrition', icon: iNutrition, bg: 'bg-leaf', t: ['Nutrition library', 'Maktaba ya lishe'], s: ['Healthy meals for the family', 'Milo bora kwa familia'] },
  ] },
  { t: ['Get support', 'Pata msaada'], rows: [
    { to: '/app/find-care', icon: iFacility, bg: 'bg-cream', t: ['Find care', 'Tafuta huduma'], s: ['Search facilities by district and service', 'Tafuta vituo kwa wilaya na huduma'] },
    { to: '/app/referrals', icon: iReferral, bg: 'bg-lavender', t: ['My referrals', 'Rufaa zangu'], s: ['Share details only with your consent', 'Shiriki taarifa kwa idhini yako tu'] },
    { to: '/app/assistant', icon: iAssistant, bg: 'bg-pink', t: ['Private assistant', 'Msaidizi binafsi'], s: ['Ask health questions privately', 'Uliza maswali ya afya kwa faragha'] },
  ] },
];
function CareHub() {
  const text = useAppText();
  return <><UrgentHelpBanner /><PageTitle title={text('Care', 'Huduma')} />{hubSections.map((section) => <section key={section.t[0]} className="mb-7" aria-labelledby={`care-${section.t[0]}`}><h2 id={`care-${section.t[0]}`} className="mb-3 text-[19px] font-bold text-plum dark:text-foreground">{text(...section.t)}</h2><ul className="grid gap-3 md:grid-cols-2">{section.rows.map((row) => { const inner = <><span className={`grid size-[46px] shrink-0 place-items-center rounded-[13px] ${row.bg}`}><img src={row.icon} alt="" width={36} height={36} className="size-9" /></span><span className="min-w-0 flex-1"><span className="block text-[15px] font-bold text-plum dark:text-foreground">{text(...row.t)}</span><span className="mt-1 block text-sm text-muted-foreground">{text(...row.s)}</span>{row.soon && <span className="mt-1 inline-block rounded-full bg-peach px-2 py-0.5 text-xs font-bold text-secondary-ink">{text('Coming soon', 'Inakuja hivi karibuni')}</span>}</span><img src={chevron} alt="" width={20} height={20} className="size-5 shrink-0" /></>; const cls = 'flex min-h-[74px] items-center gap-3.5 rounded-[18px] border bg-card py-3.5 pl-3.5 pr-3'; return <li key={row.t[0]}>{row.soon || !row.to ? <div aria-disabled="true" className={`${cls} cursor-not-allowed opacity-60`}>{inner}</div> : <Link to={row.to} className={`${cls} transition-colors hover:border-primary`}>{inner}</Link>}</li>; })}</ul></section>)}</>;
}
export function CareDirectory() {
  const text = useAppText();
  return (
    <>
      <PageTitle title={text('Find care', 'Tafuta huduma')} sub={text('Maternal and child health facilities, filtered by where you are and what you need.', 'Vituo vya afya ya mama na mtoto, kulingana na mahali ulipo na huduma unayohitaji.')} />
      <FacilityDirectory />

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button asChild variant="outline" className="h-11"><Link to="/app/referrals">{text('My referrals', 'Rufaa zangu')}</Link></Button>
      </div>
      <p className="mt-6 font-semibold">{text('In an emergency, go to the nearest health facility.', 'Katika dharura, nenda kituo cha afya kilicho karibu.')}</p>
    </>
  );
}
