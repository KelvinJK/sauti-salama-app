import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Baby } from 'lucide-react';
import { RecordPage } from '@/components/app/RecordPage';
import { useAppText } from '@/lib/app-copy';
import { useI18n } from '@/lib/i18n';
import { pregnancyWeeks } from '@/lib/pregnancy-content';
import { fetchPregnancyWeeks } from '@/lib/sauti-api';
import { appSeo as seo } from '@/lib/seo';

export const Route = createFileRoute('/app/pregnancy')({
  staticData: { sitemap: false },
  head: () =>
    seo(
      'Pregnancy journey',
      'Record your pregnancy journey and questions for your care provider.',
    ),
  component: PregnancyPage,
});

function PregnancyPage() {
  const { lang } = useI18n();
  const text = useAppText();
  const weeksQuery = useQuery({
    queryKey: ['pregnancy-weeks'],
    queryFn: () => fetchPregnancyWeeks(),
    retry: false,
  });

  const weeks =
    weeksQuery.data && weeksQuery.data.length > 0
      ? weeksQuery.data.map((w) => ({
          week: w.week,
          title: lang === 'sw' ? w.titleSw : w.titleEn,
          summary: lang === 'sw' ? w.summarySw : w.summaryEn,
          tips: lang === 'sw' ? w.tipsSw : w.tipsEn,
        }))
      : pregnancyWeeks.map((w) => ({
          week: w.week,
          title: w.title[lang],
          summary: w.summary[lang],
          tips: w.tips[lang],
        }));

  return (
    <>
      <div className="mb-8">
        <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
          <Baby className="h-5 w-5" />
          {text('Week-by-week guide', 'Mwongozo wa kila wiki')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {weeks.map((w) => (
            <details key={w.week} className="rounded-lg border bg-card p-4">
              <summary className="cursor-pointer font-semibold">{w.title}</summary>
              <p className="mt-2 text-sm text-muted-foreground">{w.summary}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                {w.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>
      <RecordPage
        kind="pregnancy"
        title={['Pregnancy journey', 'Safari ya ujauzito']}
        subtitle={['Your private notes and questions.', 'Maelezo yako binafsi na maswali.']}
      />
    </>
  );
}
