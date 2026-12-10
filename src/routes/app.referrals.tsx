import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle, Copy, Download, History } from 'lucide-react';
import { toast } from 'sonner';
import { PageTitle } from '@/components/app/AppShell';
import { useAppAuth } from '@/components/app/AuthProvider';
import { usePrivateRecords } from '@/components/app/usePrivateRecords';
import { Button } from '@/components/ui/button';
import { useAppText } from '@/lib/app-copy';
import { fetchPublicFacilities } from '@/lib/facilities';
import { SHOW_EXAMPLE_FACILITIES } from '@/lib/feature-flags';
import { createConsentedReferral, fetchMyReferrals } from '@/lib/sauti-api';
import { appSeo as seo } from '@/lib/seo';

export const Route = createFileRoute('/app/referrals')({
  staticData: { sitemap: false },
  head: () => seo('My referrals', 'Referral status and explicit-consent healthcare sharing.'),
  component: Referrals,
});

function Referrals() {
  const text = useAppText();
  const { user } = useAppAuth();
  const queryClient = useQueryClient();
  const [consented, setConsented] = useState(false);
  const [shared, setShared] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selectedFacility, setSelectedFacility] = useState('');
  const [note, setNote] = useState('');
  const journal = usePrivateRecords('journal');
  const pregnancy = usePrivateRecords('pregnancy');
  const canPersist = Boolean(user && journal.registered);

  const { data: facilities } = useQuery({
    queryKey: ['facilities-for-referral'],
    queryFn: () => fetchPublicFacilities(SHOW_EXAMPLE_FACILITIES),
  });

  const savedReferralsQuery = useQuery({
    queryKey: ['my-referrals', user?.id],
    enabled: canPersist,
    queryFn: () => fetchMyReferrals(),
    retry: false,
  });

  function generateLocalNote() {
    const records = [...(journal.rows || []), ...(pregnancy.rows || [])].slice(0, 5);
    const summary = records
      .map(
        (r) =>
          `- ${r.record_date}: ${r.title}${r.details['notes'] ? ' - ' + String(r.details['notes']).slice(0, 100) : ''}`,
      )
      .join('\n');
    const facilityName =
      facilities?.find((f) => f.id === selectedFacility)?.name || 'selected facility';
    return `Referral note for ${facilityName}\nPrepared on ${new Date().toISOString().slice(0, 10)}\n\nRecent private records (shared with consent):\n${summary || 'No records selected'}\n\nThis note was prepared by the user with explicit consent.`;
  }

  async function prepare() {
    const records = [...(journal.rows || []), ...(pregnancy.rows || [])].slice(0, 5);
    if (canPersist && /^[0-9a-f-]{36}$/i.test(selectedFacility)) {
      setBusy(true);
      try {
        const recordIds = records
          .map((r) => r.id)
          .filter((id) => /^[0-9a-f-]{36}$/i.test(id));
        const created = await createConsentedReferral({
          facilityId: selectedFacility,
          recordIds,
          explicitConsent: true,
        });
        setNote(created.summaryText);
        setShared(true);
        void queryClient.invalidateQueries({ queryKey: ['my-referrals'] });
        return;
      } catch {
        // Fall back to on-device note generation if facility is not in DB yet
      } finally {
        setBusy(false);
      }
    }
    setNote(generateLocalNote());
    setShared(true);
  }

  function copyNote(content = note) {
    void navigator.clipboard.writeText(content);
    toast.success(text('Copied to clipboard', 'Imenakiliwa kwenye clipboard'));
  }

  function downloadNote(content = note) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'referral-note.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  const facilityById = new Map((facilities ?? []).map((f) => [f.id, f]));
  const savedReferrals = savedReferralsQuery.data ?? [];

  return (
    <>
      <PageTitle
        title={text('My referrals', 'Rufaa zangu')}
        sub={text(
          'Share a summary of your private records with a verified facility, only with your consent.',
          'Shiriki muhtasari wa kumbukumbu zako binafsi na kituo kilichothibitishwa, kwa idhini yako tu.',
        )}
      />
      <p className="mb-5 text-muted-foreground">
        {text(
          'Select a facility and consent to generate a shareable note.',
          'Chagua kituo na toa idhini kuzalisha dokezo linaloweza kushirikiwa.',
        )}
      </p>

      {!shared ? (
        <>
          <label className="mb-3 block text-sm font-semibold">
            {text('Facility', 'Kituo')}
            <select
              value={selectedFacility}
              onChange={(e) => setSelectedFacility(e.target.value)}
              className="mt-1 h-11 w-full rounded-md border bg-background px-3"
            >
              <option value="">{text('Choose a facility', 'Chagua kituo')}</option>
              {facilities?.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.district})
                </option>
              ))}
            </select>
          </label>
          <label className="mb-4 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={consented}
              onChange={(e) => setConsented(e.target.checked)}
            />
            {text(
              'I explicitly consent to generate a referral note containing a summary of my recent private records for the selected facility.',
              'Ninatoa idhini wazi ya kuzalisha dokezo la rufaa lenye muhtasari wa kumbukumbu zangu binafsi za hivi karibuni kwa kituo kilichochaguliwa.',
            )}
          </label>
          <Button disabled={!consented || !selectedFacility || busy} onClick={() => void prepare()}>
            {text(
              busy ? 'Preparing…' : 'Generate shareable note',
              busy ? 'Inaandaa…' : 'Zalisha dokezo linaloweza kushirikiwa',
            )}
          </Button>
        </>
      ) : (
        <>
          <div className="mb-5 flex items-center gap-2 text-green-700 dark:text-green-400">
            <CheckCircle className="h-5 w-5" />
            {text(
              'Referral note ready. Copy or download it to share with the facility.',
              'Dokezo la rufaa limeandaliwa. Nakili au pakua ili kushiriki na kituo.',
            )}
          </div>
          <pre className="mb-4 max-h-64 overflow-auto rounded-lg border bg-muted p-4 text-sm whitespace-pre-wrap">
            {note}
          </pre>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={() => copyNote()}>
              <Copy className="h-4 w-4" />
              {text('Copy', 'Nakili')}
            </Button>
            <Button variant="outline" onClick={() => downloadNote()}>
              <Download className="h-4 w-4" />
              {text('Download', 'Pakua')}
            </Button>
            <Button variant="ghost" onClick={() => setShared(false)}>
              {text('Start over', 'Anza upya')}
            </Button>
          </div>
        </>
      )}

      {savedReferrals.length > 0 && (
        <section className="mt-10 border-t pt-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
            <History className="h-5 w-5 text-primary" />
            {text('Previous consented referrals', 'Rufaa zilizotangulia')}
          </h2>
          <ul className="space-y-3">
            {savedReferrals.map((ref) => {
              const fac = facilityById.get(ref.facilityId);
              return (
                <li key={ref.id} className="rounded-xl border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold">
                      {fac ? `${fac.name} (${fac.district})` : text('Verified facility', 'Kituo kilichothibitishwa')}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {ref.createdAt.slice(0, 10)}
                    </span>
                  </div>
                  <pre className="mt-2 max-h-36 overflow-auto rounded-md bg-muted/50 p-3 text-xs whitespace-pre-wrap">
                    {ref.summaryText}
                  </pre>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => copyNote(ref.summaryText)}>
                      <Copy className="h-3.5 w-3.5" />
                      {text('Copy', 'Nakili')}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => downloadNote(ref.summaryText)}>
                      <Download className="h-3.5 w-3.5" />
                      {text('Download', 'Pakua')}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="mt-6">
        <Button asChild variant="outline">
          <Link to="/app/find-care">{text('Browse facilities', 'Tazama vituo')}</Link>
        </Button>
      </div>
    </>
  );
}
