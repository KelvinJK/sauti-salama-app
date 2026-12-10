import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { PageTitle } from '@/components/app/AppShell';
import { ArticleBodyRenderer } from '@/components/editor/ArticleBodyRenderer';
import { useAppText } from '@/lib/app-copy';
import { useI18n } from '@/lib/i18n';
import { mergePublicArticles, topicCoverUrl } from '@/lib/learning';
import { fetchPublicArticles } from '@/lib/sauti-api';
import { appSeo as seo } from '@/lib/seo';

export const Route = createFileRoute('/app/nutrition')({
  staticData: { sitemap: false },
  head: () =>
    seo(
      'Nutrition & first foods',
      'Read nutrition information with photos and prepare questions for a health worker.',
    ),
  component: Nutrition,
});

function NutritionThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="flex h-40 items-center justify-center bg-peach">
        <BookOpen className="h-9 w-9 text-primary" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className="h-44 w-full object-cover"
      loading="lazy"
    />
  );
}

function Nutrition() {
  const { lang, t } = useI18n();
  const text = useAppText();

  const articlesQuery = useQuery({
    queryKey: ['public-articles', 'nutrition'],
    queryFn: () => fetchPublicArticles({ topic: 'nutrition' }),
    retry: false,
  });

  const nutritionArticles = mergePublicArticles(articlesQuery.data).filter(
    (a) => a.topic === 'nutrition',
  );

  return (
    <>
      <PageTitle
        title={text('Nutrition library', 'Maktaba ya lishe')}
        sub={text(
          'Healthy meals and practical nutrition guidance for pregnancy, breastfeeding, and growing children.',
          'Milo bora na mwongozo wa lishe kwa ujauzito, kunyonyesha, na watoto wanaokua.',
        )}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        {nutritionArticles.map((a) => {
          const title = lang === 'sw' ? a.titleSw : a.titleEn;
          const summary = lang === 'sw' ? a.summarySw : a.summaryEn;
          const alt = lang === 'sw' ? a.imageAltSw || title : a.imageAltEn || title;
          const cover = topicCoverUrl('nutrition', a.coverImageUrl);
          const richOrMd = lang === 'sw' ? a.contentMarkdownSw : a.contentMarkdownEn;
          const paragraphs = lang === 'sw' ? a.bodySw : a.bodyEn;

          return (
            <article key={a.slug} className="overflow-hidden rounded-xl border bg-card">
              <NutritionThumb src={cover} alt={alt} />
              <div className="p-6">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5" /> {a.readingTimeMinutes || 2} min
                  </span>
                  {a.reviewStatus === 'reviewed' ? (
                    <span className="inline-flex items-center gap-1 text-teal">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {lang === 'sw' ? 'Imekaguliwa' : 'Reviewed'}
                    </span>
                  ) : (
                    <span className="text-secondary">{t('review_pending')}</span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-bold">{title}</h2>
                <p className="my-3 text-sm text-muted-foreground">{summary}</p>
                <details>
                  <summary className="cursor-pointer text-sm font-semibold text-primary">
                    {t('read_more')}
                  </summary>
                  <div className="mt-4 border-t pt-4">
                    <ArticleBodyRenderer
                      contentRichOrMarkdown={richOrMd}
                      paragraphs={paragraphs}
                    />
                    <div className="mt-4">
                      <Link
                        to="/learn/$slug"
                        params={{ slug: a.slug }}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary underline underline-offset-4"
                      >
                        {lang === 'sw' ? 'Fungua ukurasa kamili' : 'Open full article'}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                </details>
              </div>
            </article>
          );
        })}
      </div>
      {nutritionArticles.length === 0 && (
        <p className="py-8 text-muted-foreground">
          {text(
            'More nutrition information is being prepared.',
            'Taarifa zaidi za lishe zinaandaliwa.',
          )}
        </p>
      )}
    </>
  );
}
