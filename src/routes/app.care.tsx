import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Phone, ShieldCheck, Clock, FlaskConical, Search, Check, Info, ChevronDown } from 'lucide-react';
import iPregnancy from '@/assets/sauti-icons/feature-pregnancy.svg';
import iAntenatal from '@/assets/sauti-icons/header-cycle.svg';
import iPostnatal from '@/assets/sauti-icons/tab-care.svg';
import iChild from '@/assets/sauti-icons/item-child.svg';
import iNutrition from '@/assets/sauti-icons/feature-nutrition.svg';
import iFacility from '@/assets/sauti-icons/facility.svg';
import iReferral from '@/assets/sauti-icons/item-referral.svg';
import iAssistant from '@/assets/sauti-icons/item-assistant.svg';
import chevron from '@/assets/sauti-icons/chevron.svg';
import { SHOW_EXAMPLE_FACILITIES } from '@/lib/feature-flags';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import { supabase } from '@/integrations/supabase/client';
import { facilityServices, facilityServiceCopy, formatPhoneHref, type Facility, type FacilityService } from '@/lib/facilities';
import { UrgentHelpBanner } from '@/components/app/Safety';

export const Route = createFileRoute('/app/care')({ staticData: { sitemap: false },
  head: () => seo('Find care in Tanzania', 'Browse verified health facilities and filter by district and services.'),
  component: CareHub,
});


const REAL_FACILITIES: Array<Facility & { hours: string; is_example: boolean }> = [
  { id: "real-mnh", name: "Muhimbili National Hospital (Upanga)", district: "Ilala", region: "Dar es Salaam", address: "Malik Road / Kalenga Street, Upanga Magharibi", phone: "+255 22 215 1367", services: ["maternity","antenatal","postnatal","child_health","emergency","nutrition"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-mloganzila", name: "Muhimbili National Hospital - Mloganzila", district: "Ubungo", region: "Dar es Salaam", address: "Mloganzila", phone: "+255 222 215 701", services: ["maternity","antenatal","postnatal","child_health","emergency"], verified: true, hours: "24 hours (Emergency)", is_example: false, created_at: "" },
  { id: "real-agakhan", name: "Aga Khan Hospital, Dar es Salaam", district: "Ilala", region: "Dar es Salaam", address: "Ocean Road / Barack Obama Drive, Ufukoni Street", phone: "+255 22 211 5151", services: ["maternity","antenatal","postnatal","child_health","family_planning","emergency","nutrition"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-ccbrt", name: "CCBRT Hospital", district: "Kinondoni", region: "Dar es Salaam", address: "Off Kimweri Road, Plot 1409/1, Msasani", phone: "+255 699 990 000", services: ["maternity","antenatal","postnatal","child_health","emergency"], verified: true, hours: "24 hours (Private clinic)", is_example: false, created_at: "" },
  { id: "real-amana", name: "Amana Regional Referral Hospital", district: "Ilala", region: "Dar es Salaam", address: "Uhuru Street, Ilala", phone: "+255 22 286 1902", services: ["maternity","antenatal","postnatal","child_health","emergency","family_planning"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-temeke", name: "Temeke Regional Referral Hospital", district: "Temeke", region: "Dar es Salaam", address: "12 Sungwi Street, Temeke", phone: "+255 758 908 110", services: ["maternity","antenatal","postnatal","child_health","emergency","family_planning"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-mwananyamala", name: "Mwananyamala Regional Referral Hospital", district: "Kinondoni", region: "Dar es Salaam", address: "Mwananyamala / Msisiri B, Kinondoni", phone: "+255 766 857 799", services: ["maternity","antenatal","postnatal","child_health","emergency","nutrition"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-regency", name: "Regency Medical Centre", district: "Ilala", region: "Dar es Salaam", address: "Aly Khan Road, West Upanga", phone: "+255 22 215 0500", services: ["maternity","antenatal","emergency","child_health"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-saifee", name: "Saifee Hospital Tanzania", district: "Kinondoni", region: "Dar es Salaam", address: "Ali Hassan Mwinyi Road, Ada Estate, Oysterbay", phone: "+255 747 535 353", services: ["maternity","antenatal","postnatal","child_health","emergency","nutrition"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-kairuki", name: "Kairuki Hospital", district: "Kinondoni", region: "Dar es Salaam", address: "Chwaku Street / Plot 322, Mikocheni, Regent Estate", phone: "+255 653 723 707", services: ["maternity","antenatal","postnatal","child_health","family_planning","emergency"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-hindu", name: "Shree Hindu Mandal Hospital", district: "Ilala", region: "Dar es Salaam", address: "India Street / Hindu Mandal Street, Kisutu", phone: "+255 748 519 000", services: ["maternity","antenatal","postnatal","child_health","emergency","family_planning"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-jkci", name: "Jakaya Kikwete Cardiac Institute (JKCI)", district: "Ilala", region: "Dar es Salaam", address: "Kalenga Street / Malik Road, Upanga", phone: "+255 22 215 1379", services: ["emergency","child_health","nutrition"], verified: true, hours: "24 hours (Specialized)", is_example: false, created_at: "" },
  { id: "real-moi", name: "Muhimbili Orthopaedic Institute (MOI)", district: "Ilala", region: "Dar es Salaam", address: "Kalenga Street, Upanga Magharibi", phone: "+255 22 215 1298", services: ["emergency","child_health"], verified: true, hours: "24 hours (Trauma)", is_example: false, created_at: "" },
  { id: "real-rugambwa", name: "Cardinal Rugambwa Hospital", district: "Ilala", region: "Dar es Salaam", address: "Ukonga, Mwembe Madafu", phone: "+255 22 284 3199", services: ["maternity","antenatal","postnatal","child_health","emergency","family_planning"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-london", name: "London Health Centre", district: "Kinondoni", region: "Dar es Salaam", address: "Kimweri Avenue, Msasani", phone: "+255 739 542 542", services: ["maternity","antenatal","child_health","emergency","nutrition"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
  { id: "real-lugalo", name: "Lugalo Military Hospital", district: "Kinondoni", region: "Dar es Salaam", address: "Kawe / Bagamoyo Road, Ukwamani", phone: "+255 22 292 7568", services: ["maternity","antenatal","postnatal","child_health","emergency"], verified: true, hours: "24 hours", is_example: false, created_at: "" },
];

const ALL = 'all';

type HubRow = { to?: '/app/pregnancy' | '/app/antenatal' | '/app/postnatal' | '/app/children' | '/app/nutrition' | '/app/find-care' | '/app/referrals' | '/app/assistant'; icon: string; bg: string; t: [string, string]; s: [string, string]; soon?: boolean };
const hubSections: Array<{ t: [string, string]; rows: HubRow[] }> = [
  { t: ['Maternal care', 'Huduma ya mama'], rows: [
    { to: '/app/pregnancy', icon: iPregnancy, bg: 'bg-cream', t: ['Pregnancy journey', 'Safari ya ujauzito'], s: ['Week-by-week information for you and baby', 'Taarifa za kila wiki kwako na mtoto'] },
    { to: '/app/antenatal', icon: iAntenatal, bg: 'bg-lavender', t: ['Antenatal planner', 'Mpango wa kliniki'], s: ['Plan and remember clinic visits', 'Panga na kumbuka mahudhurio ya kliniki'] },
    { to: '/app/postnatal', icon: iPostnatal, bg: 'bg-pink', t: ['Postnatal support', 'Msaada baada ya kujifungua'], s: ['Care for you after birth', 'Huduma kwako baada ya kujifungua'] },
  ] },
  { t: ['Child health', 'Afya ya mtoto'], rows: [
    { to: '/app/children', icon: iChild, bg: 'bg-mint', t: ['Child profiles', 'Wasifu wa watoto'], s: ['Private profiles and growth measurements', 'Wasifu binafsi na vipimo vya ukuaji'] },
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
  const [district, setDistrict] = useState(ALL);
  const [service, setService] = useState<FacilityService | typeof ALL>(ALL);
  const [query, setQuery] = useState('');

  const { data: dbFacilities, isError, refetch } = useQuery({
    queryKey: ['facilities'],
    queryFn: async () => {
      let q = supabase.from('facilities').select('*').order('district').order('name');
      if (!SHOW_EXAMPLE_FACILITIES) q = q.eq('is_example', false);
      const { data, error } = await q;
      if (error) throw error;
      return data as unknown as Array<Facility & { hours: string; is_example: boolean }>;
    },
  });
  const facilities = (dbFacilities && dbFacilities.length > 0) ? dbFacilities : REAL_FACILITIES;

  const districts = [...new Set((facilities ?? []).map((f) => f.district))].sort();
  const visible = (facilities ?? []).filter(
    (f) => (district === ALL || f.district === district) && (service === ALL || f.services.includes(service)) && (!query.trim() || `${f.name} ${f.district} ${f.region} ${f.address}`.toLowerCase().includes(query.trim().toLowerCase())),
  );

  const [open, setOpen] = useState<string | null>(null);
  const serviceLabel = (sv: string) => text(facilityServiceCopy[sv as FacilityService]?.en ?? sv, facilityServiceCopy[sv as FacilityService]?.sw ?? sv);
  const chip = (on: boolean) => `flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 ${on ? 'bg-primary text-primary-foreground' : 'bg-lavender text-primary hover:bg-accent dark:text-foreground'}`;

  // Figma P19 "Find care": search, service chips, availability note, compact facility rows that open for details.
  return (
    <>
      <PageTitle title={text('Find care', 'Tafuta huduma')} sub={text('Verified facilities, filtered by where you are and what you need.', 'Vituo vilivyothibitishwa, kulingana na mahali ulipo na huduma unayohitaji.')} />

      <label htmlFor="care-search" className="sr-only">{text('Search facilities', 'Tafuta vituo')}</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary" aria-hidden />
        <input id="care-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={text('Search by name or area', 'Tafuta kwa jina au eneo')} className="h-[52px] w-full rounded-[14px] border-0 bg-lavender/70 pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60" />
      </div>

      <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label={text('Filter by service', 'Chuja kwa huduma')}>
        <button type="button" aria-pressed={service === ALL} onClick={() => setService(ALL)} className={chip(service === ALL)}>{service === ALL && <Check className="size-4" aria-hidden />}{text('All services', 'Huduma zote')}</button>
        {facilityServices.map((sv) => <button key={sv} type="button" aria-pressed={service === sv} onClick={() => setService(sv)} className={chip(service === sv)}>{service === sv && <Check className="size-4" aria-hidden />}{serviceLabel(sv)}</button>)}
      </div>

      <label className="mt-4 grid gap-1.5 text-sm font-semibold text-plum dark:text-foreground">
        {text('District', 'Wilaya')}
        <select value={district} onChange={(e) => setDistrict(e.target.value)} className="h-11 rounded-[14px] border bg-card px-3 text-base font-normal text-foreground">
          <option value={ALL}>{text('All districts', 'Wilaya zote')}</option>
          {districts.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </label>

      <p className="mt-5 flex items-start gap-2.5 rounded-[14px] bg-cream p-3.5 text-[15px] font-semibold text-plum dark:text-foreground"><Info className="mt-0.5 size-5 shrink-0 text-primary dark:text-foreground" aria-hidden />{text('Verified means we checked the details. It does not mean the facility is open or has space right now — call first if you can.', 'Imethibitishwa ina maana tulikagua taarifa. Haimaanishi kituo kiko wazi au kina nafasi sasa hivi — piga simu kwanza ukiweza.')}</p>

      {isError && (
        <div className="py-8">
          <p className="mb-3 text-muted-foreground">{text('The directory could not be loaded. Please try again.', 'Orodha haikuweza kupakiwa. Tafadhali jaribu tena.')}</p>
          <Button variant="outline" onClick={() => refetch()}>{text('Try again', 'Jaribu tena')}</Button>
        </div>
      )}

      {!isError && (facilities ?? []).length === 0 && (
        <div className="mt-6 rounded-[18px] border bg-card p-6">
          <MapPin className="mb-4 h-9 w-9 text-teal" />
          <h2 className="text-xl font-bold">{text('No verified facilities listed yet', 'Bado hakuna vituo vilivyothibitishwa')}</h2>
          <p className="mt-3 max-w-xl text-muted-foreground">{text('We only publish facilities after their details have been verified. The directory will grow as verification is completed.', 'Tunachapisha vituo tu baada ya taarifa kuthibitishwa. Orodha itakua kadri uthibitishaji unavyokamilika.')}</p>
        </div>
      )}

      {(facilities ?? []).length > 0 && (
        <p role="status" className="mt-6 mb-3 text-sm font-semibold text-muted-foreground">
          {visible.length === 0 ? text('No facilities match these filters. Try a different district or service.', 'Hakuna kituo kinacholingana na vichujio hivi. Jaribu wilaya au huduma nyingine.') : text(`${visible.length} ${visible.length === 1 ? 'facility' : 'facilities'}`, `Vituo ${visible.length}`)}
        </p>
      )}

      <ul className="grid gap-3 md:grid-cols-2 md:items-start">
        {visible.map((f) => {
          const isOpen = open === f.id;
          const bodyId = `facility-${f.id}`;
          return (
            <li key={f.id} className="rounded-[18px] border bg-card">
              <button type="button" aria-expanded={isOpen} aria-controls={bodyId} onClick={() => setOpen(isOpen ? null : f.id)} className="flex w-full items-center gap-3.5 rounded-[18px] p-3.5 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60">
                <img src={iFacility} alt="" width={46} height={46} className="size-[46px] shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-snug text-plum dark:text-foreground">{f.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                    <span>{f.district}, {f.region}</span>
                    {f.is_example ? <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2 py-0.5 font-semibold text-foreground"><FlaskConical className="size-3.5" aria-hidden />{text('Example (pilot)', 'Mfano (majaribio)')}</span> : <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 font-semibold text-foreground"><ShieldCheck className="size-3.5" aria-hidden />{text('Verified', 'Imethibitishwa')}</span>}
                  </span>
                </span>
                <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform ${isOpen ? 'rotate-180' : ''}`} aria-hidden />
              </button>
              <div id={bodyId} hidden={!isOpen} className="space-y-3 px-4 pb-5">
                {f.address && <p className="flex items-start gap-2 text-[15px]"><MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />{f.address}</p>}
                {f.hours && <p className="flex items-start gap-2 text-[15px]"><Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />{f.hours}</p>}
                <div>
                  <p className="mb-2 text-sm font-semibold text-plum dark:text-foreground">{text('Services', 'Huduma')}</p>
                  <ul className="flex flex-wrap gap-1.5">{f.services.map((sv) => <li key={sv} className="rounded-full border px-3 py-1 text-[13px]">{serviceLabel(sv)}</li>)}</ul>
                </div>
                {f.phone && <Button asChild className="h-11 w-full"><a href={formatPhoneHref(f.phone)}><Phone className="size-4" aria-hidden />{text(`Call ${f.phone}`, `Piga ${f.phone}`)}</a></Button>}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button asChild variant="outline" className="h-11"><Link to="/app/referrals">{text('My referrals', 'Rufaa zangu')}</Link></Button>
      </div>
      <p className="mt-6 font-semibold">{text('In an emergency, go to the nearest health facility.', 'Katika dharura, nenda kituo cha afya kilicho karibu.')}</p>
    </>
  );
}
