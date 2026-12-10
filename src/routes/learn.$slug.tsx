import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Clock, ExternalLink } from 'lucide-react';
import { ArticleBodyRenderer } from '@/components/editor/ArticleBodyRenderer';
import { SiteLayout } from '@/components/site/SiteLayout';
import { articles as bundledArticles } from '@/lib/content';
import { useI18n } from '@/lib/i18n';
import {
  TOPIC_LABELS,
  fallbackArticleToPublic,
  topicCoverUrl,
} from '@/lib/learning';
import { fetchPublicArticle } from '@/lib/sauti-api';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/learn/$slug')({
  staticData: { sitemap: true },
  head: ({ params }) => {
    const match = bundledArticles.find((a) => a.slug === params.slug);
    return match
      ? seo(match.title.en, match.summary.en, `/learn/${match.slug}`)
      : seo(
          'Health education article',
          'Bilingual health education on Sauti Salama.',
          `/learn/${params.slug}`,
        );
  },
  component: ArticlePage,
});

function ArticlePage() {
  const { slug } = Route.useParams();
  const { t, lang } = useI18n();
  const [heroFailed, setHeroFailed] = useState(false);

  const bundledMatch = bundledArticles.find((a) => a.slug === slug);
  const articleQuery = useQuery({
    queryKey: ['public-article', slug],
    queryFn: () => fetchPublicArticle(slug),
    retry: false,
  });

  const article =
    articleQuery.data ?? (bundledMatch ? fallbackArticleToPublic(bundledMatch) : null);

  if (articleQuery.isLoading && !article) {
    return (
      <SiteLayout>
        <div className="container-page max-w-3xl py-16 text-muted-foreground">
          {lang === 'sw' ? 'Inapakia makala…' : 'Loading article…'}
        </div>
      </SiteLayout>
    );
  }

  if (!article) {
    return (
      <SiteLayout>
        <div className="container-page max-w-3xl py-16">
          <Link
            to="/learn"
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> {t('back')}
          </Link>
          <p className="mt-6 text-muted-foreground">
            {lang === 'sw' ? 'Makala haikupatikana.' : 'Article not found.'}
          </p>
        </div>
      </SiteLayout>
    );
  }

  const title = lang === 'sw' ? article.titleSw : article.titleEn;
  const summary = lang === 'sw' ? article.summarySw : article.summaryEn;
  const alt = lang === 'sw' ? article.imageAltSw || title : article.imageAltEn || title;
  const coverUrl = topicCoverUrl(article.topic, article.coverImageUrl);
  const richOrMd = lang === 'sw' ? article.contentMarkdownSw : article.contentMarkdownEn;
  const paragraphs = lang === 'sw' ? article.bodySw : article.bodyEn;
  const disclaimer =
    (lang === 'sw' ? article.disclaimerSw : article.disclaimerEn) || t('disclaimer');
  const references = Array.isArray(article.references) ? article.references : [];

  return (
    <SiteLayout>
      <article className="container-page max-w-3xl py-12">
        <Link
          to="/learn"
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> {t('back')}
        </Link>

        <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider text-secondary">
          <span>{article.subcategory || TOPIC_LABELS[article.topic]?.[lang] || article.topic}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <Clock className="h-3.5 w-3.5" /> {article.readingTimeMinutes || 2} min
          </span>
          <span>·</span>
          {article.reviewStatus === 'reviewed' ? (
            <span className="inline-flex items-center gap-1 text-teal">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {lang === 'sw' ? 'Imekaguliwa kitabibu' : 'Clinically reviewed'}
            </span>
          ) : (
            <span className="text-amber-700 dark:text-amber-400">⚠ {t('review_pending')}</span>
          )}
        </div>

        <h1 className="mt-3 font-display text-3xl font-extrabold text-plum dark:text-foreground md:text-4xl">
          {title}
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">{summary}</p>

        {coverUrl && !heroFailed && (
          <figure className="mt-7 overflow-hidden rounded-3xl border bg-card shadow-soft">
            <img
              src={coverUrl}
              alt={alt}
              onError={() => setHeroFailed(true)}
              className="max-h-[420px] w-full object-cover"
            />
            {article.imageProvider && article.imageProvider !== 'Sauti Salama' && (
              <figcaption className="border-t bg-muted/30 px-4 py-2 text-xs text-muted-foreground">
                {lang === 'sw' ? 'Chanzo cha picha' : 'Photo source'}:{' '}
                {article.imageSourceUrl ? (
                  <a
                    href={article.imageSourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-foreground"
                  >
                    {article.imageProvider}
                  </a>
                ) : (
                  article.imageProvider
                )}
                {article.imageLicense ? ` (${article.imageLicense})` : ''}
              </figcaption>
            )}
          </figure>
        )}

        {article.reviewStatus !== 'reviewed' && (
          <p className="mt-6 rounded-2xl bg-peach p-4 text-sm font-semibold">
            ⚠ {t('review_pending')}
          </p>
        )}

        <div className="mt-8">
          <ArticleBodyRenderer contentRichOrMarkdown={richOrMd} paragraphs={paragraphs} />
        </div>

        {references.length > 0 && (
          <section className="mt-10 rounded-2xl border bg-card p-6">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-muted-foreground">
              {lang === 'sw' ? 'Marejeo ya kitabibu' : 'Clinical & public-health references'}
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {references.map((ref, idx) => (
                <li key={`${ref.url}-${idx}`}>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-primary underline underline-offset-4 hover:opacity-80"
                  >
                    <span>
                      {ref.organization}: {ref.title}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-8 rounded-2xl bg-lavender p-4 text-sm">{disclaimer}</p>
      </article>
    </SiteLayout>
  );
}
