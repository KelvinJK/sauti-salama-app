import { Link } from '@tanstack/react-router';
import { EyeOff, Phone, ChevronDown, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useAppText } from '@/lib/app-copy';
import { EMERGENCY_NUMBER } from '@/lib/device-vault';
import { crisisLines, dangerSignGroups, formatDialNumber, type CrisisLine } from '@/lib/urgent-help';
import { useVault } from './VaultProvider';
import { trackImpact } from '@/lib/track-impact';

export function QuickExit() {
  const { lock } = useVault(); const text = useAppText();
  return <Button variant="outline" aria-label={text('Quick exit', 'Ondoka haraka')} className="min-h-11 min-w-11 rounded-full px-3 sm:px-4" onClick={() => { lock(); window.location.replace('https://www.google.com'); }}><EyeOff className="size-4" /><span className="hidden sm:inline">{text('Quick exit', 'Ondoka haraka')}</span></Button>;
}

function LineRow({ line }: { line: CrisisLine }) {
  const text = useAppText();
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4">
      <div className="min-w-0">
        <p className="font-bold">{text(line.name.en, line.name.sw)}</p>
        <p className="text-sm text-muted-foreground">{text(line.detail.en, line.detail.sw)}</p>
        {!line.number && line.noNumber && <p className="mt-1 text-sm font-semibold">{text(line.noNumber.en, line.noNumber.sw)}</p>}
      </div>
      {line.number && (
        <Button asChild variant="outline" className="min-h-11 shrink-0">
          <a href={`tel:${line.number}`} aria-label={`${text('Call', 'Piga')} ${text(line.name.en, line.name.sw)}, ${formatDialNumber(line.number)}`}><Phone />{formatDialNumber(line.number)}</a>
        </Button>
      )}
    </li>
  );
}

/** Everything the urgent help sheet and the /app/urgent page show: call buttons, danger signs, and where to get help. */
export function UrgentHelpContent({ onNavigate, headingLevel = 'h3' }: { onNavigate?: () => void; headingLevel?: 'h2' | 'h3' }) {
  const text = useAppText();
  const H = headingLevel;
  const lineById = (id: CrisisLine['id']) => crisisLines.find((l) => l.id === id);
  const { lang } = useI18n();
  useEffect(() => { trackImpact({ event_type: 'urgent_help_opened', language: lang }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild className="min-h-12 text-base"><a href={`tel:${EMERGENCY_NUMBER}`}><Phone />{text('Call', 'Piga')} {EMERGENCY_NUMBER}</a></Button>
        <Button asChild variant="outline" className="min-h-12 text-base"><Link to="/app/find-care" onClick={onNavigate}>{text('Find the nearest facility', 'Tafuta kituo kilicho karibu')}</Link></Button>
      </div>

      <H className="mb-3 mt-7 text-lg font-bold">{text('Danger signs', 'Dalili za hatari')}</H>
      <div className="grid gap-3">
        {dangerSignGroups.map((g, i) => (
          <details key={g.id} open={i === 0} className="group rounded-lg border bg-card">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-bold [&::-webkit-details-marker]:hidden">
              {text(g.title.en, g.title.sw)}
              <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="border-t px-4 pb-4 pt-3">
              <ul className="list-disc space-y-1.5 pl-5">{g.signs.map((s) => <li key={s.en}>{text(s.en, s.sw)}</li>)}</ul>
              <p className="mt-3 rounded-lg bg-pink p-3 font-semibold">{text(g.action.en, g.action.sw)}</p>
              {g.lines.length > 0 && <ul className="mt-2 divide-y">{g.lines.map((id) => { const l = lineById(id); return l ? <LineRow key={id} line={l} /> : null; })}</ul>}
            </div>
          </details>
        ))}
      </div>

      <H className="mb-1 mt-7 text-lg font-bold">{text('Where to get help in Tanzania', 'Mahali pa kupata msaada Tanzania')}</H>
      <ul className="divide-y">{crisisLines.map((l) => <LineRow key={l.id} line={l} />)}</ul>

      <p className="mt-4 text-sm font-semibold text-muted-foreground">{text('General information. Clinical review pending.', 'Taarifa za jumla. Inasubiri ukaguzi wa kitabibu.')}</p>
    </div>
  );
}

export function UrgentHelpBanner() {
  const text = useAppText(); const [open, setOpen] = useState(false);
  return <><Button variant="ghost" className="mb-6 h-auto w-full justify-start gap-4 whitespace-normal rounded-lg bg-pink p-4 text-left" onClick={() => setOpen(true)}><span className="grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-secondary-foreground"><Phone /></span><span><span className="block font-bold">{text('Urgent help','Msaada wa dharura')}</span><span className="block text-sm font-normal">{text('Danger signs, emergency call, nearest care','Dalili hatari, simu ya dharura, huduma karibu')}</span></span></Button><Sheet open={open} onOpenChange={setOpen}><SheetContent side="bottom" className="mx-auto max-h-[90dvh] max-w-2xl overflow-y-auto rounded-t-lg p-6"><SheetHeader className="mb-5"><SheetTitle>{text('Urgent help','Msaada wa dharura')}</SheetTitle><SheetDescription>{text('If you, your baby or a child may be in danger, get help now.','Ikiwa wewe, mtoto wako au mtoto yeyote mko hatarini, pata msaada sasa.')}</SheetDescription></SheetHeader><UrgentHelpContent onNavigate={() => setOpen(false)} /><div className="mt-6 flex flex-col gap-3"><Button asChild variant="outline"><Link to="/app/urgent" onClick={() => setOpen(false)}>{text('Open as a full page','Fungua kama ukurasa kamili')}<ArrowRight /></Link></Button><Button variant="ghost" onClick={() => setOpen(false)}>{text('Close','Funga')}</Button></div></SheetContent></Sheet></>;
}
