import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ImagePlus,
  Search,
} from 'lucide-react';
import { DomainLink } from '@/components/DomainLink';
import { PageTitle } from '@/components/app/AppShell';
import { useAppAuth } from '@/components/app/AuthProvider';
import { ArticleBodyRenderer } from '@/components/editor/ArticleBodyRenderer';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useI18n } from '@/lib/i18n';
import {
  LEARNING_TOPICS,
  TOPIC_LABELS,
  TOPIC_TONES,
  mergePublicArticles,
  topicCoverUrl,
} from '@/lib/learning';
import {
  fetchMyApiRoles,
  fetchPublicArticles,
  fetchPublicCourses,
  type CourseTopic,
} from '@/lib/sauti-api';
import { appSeo as seo } from '@/lib/seo';

export const Route = createFileRoute('/app/learn')({
  staticData: { sitemap: false },
  head: () =>
    seo('App health education', 'Read bilingual health education freely in the Sauti Salama app.'),
  component: AppLearn,
});

function CardPhoto({ src, alt, topic }: { src: string; alt: string; topic: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex h-40 items-center justify-center ${TOPIC_TONES[topic] ?? 'bg-lavender/60'}`}
      >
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

function AppLearn() {
  const { lang, t } = useI18n();
  const { accessToken } = useAppAuth();
  const [activeTopic, setActiveTopic] = useState<CourseTopic | 'all'>('all');
  const [query, setQuery] = useState('');

  const rolesQuery = useQuery({
    queryKey: ['sauti-api-roles', accessToken],
    enabled: Boolean(accessToken),
    queryFn: () => fetchMyApiRoles(),
    retry: false,
  });
  const canAuthor = Boolean(
    rolesQuery.data?.roles.some((r) => r === 'admin' || r === 'clinician'),
  );

  const coursesQuery = useQuery({
    queryKey: ['public-courses'],
    queryFn: () => fetchPublicCourses(),
    retry: false,
  });

  const articlesQuery = useQuery({
    queryKey: ['public-articles'],
    queryFn: () => fetchPublicArticles(),
    retry: false,
  });

  const qLower = query.trim().toLowerCase();

  const courses = (coursesQuery.data ?? []).filter((c) => {
    if (activeTopic !== 'all' && c.topic !== activeTopic) return false;
    if (!qLower) return true;
    return (
      c.titleEn.toLowerCase().includes(qLower) ||
      c.titleSw.toLowerCase().includes(qLower) ||
      c.summaryEn.toLowerCase().includes(qLower) ||
      c.summarySw.toLowerCase().includes(qLower)
    );
  });

  const articles = mergePublicArticles(articlesQuery.data).filter((a) => {
    if (activeTopic !== 'all' && a.topic !== activeTopic) return false;
    if (!qLower) return true;
    return (
      a.titleEn.toLowerCase().includes(qLower) ||
      a.titleSw.toLowerCase().includes(qLower) ||
      a.summaryEn.toLowerCase().includes(qLower) ||
      a.summarySw.toLowerCase().includes(qLower) ||
      (a.subcategory ?? '').toLowerCase().includes(qLower)
    );
  });

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageTitle title={t('learn_title')} sub={t('learn_sub')} />
        {canAuthor && (
          <Button asChild variant="outline" size="sm">
            <Link to="/app/admin-courses">
              <ImagePlus className="mr-1.5 h-4 w-4" />
              {lang === 'sw' ? 'Studio ya elimu na picha' : 'Author & upload photos'}
            </Link>
          </Button>
        )}
      </div>

      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', ...LEARNING_TOPICS] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setActiveTopic(tp)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activeTopic === tp
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'bg-card hover:border-primary/60'
              }`}
            >
              {TOPIC_LABELS[tp][lang]}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={lang === 'sw' ? 'Tafuta mada…' : 'Search topics…'}
            className="h-10 pl-9 text-sm"
          />
        </div>
      </div>

      {courses.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-bold">
            {lang === 'sw' ? 'Kozi za afya' : 'Guided courses'}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {courses.map((c) => {
              const title = lang === 'sw' ? c.titleSw : c.titleEn;
              const summary = lang === 'sw' ? c.summarySw : c.summaryEn;
              const alt = lang === 'sw' ? c.coverAltSw || title : c.coverAltEn || title;
              const cover = topicCoverUrl(c.topic, c.coverImageUrl);
              return (
                <Link
                  key={c.id}
                  to="/learn/courses/$slug"
                  params={{ slug: c.slug }}
                  className="overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary"
                >
                  <CardPhoto src={cover} alt={alt} topic={c.topic} />
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-secondary">
                      <span className="uppercase">{TOPIC_LABELS[c.topic]?.[lang] ?? c.topic}</span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" /> {c.estimatedMinutes} min
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold">{title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{summary}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 text-lg font-bold">
          {lang === 'sw' ? 'Makala zenye picha' : 'Illustrated health articles'}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2">
          {articles.map((a) => {
            const title = lang === 'sw' ? a.titleSw : a.titleEn;
            const summary = lang === 'sw' ? a.summarySw : a.summaryEn;
            const alt = lang === 'sw' ? a.imageAltSw || title : a.imageAltEn || title;
            const cover = topicCoverUrl(a.topic, a.coverImageUrl);
            const richOrMd = lang === 'sw' ? a.contentMarkdownSw : a.contentMarkdownEn;
            const paragraphs = lang === 'sw' ? a.bodySw : a.bodyEn;

            return (
              <article key={a.slug} className="overflow-hidden rounded-xl border bg-card">
                <CardPhoto src={cover} alt={alt} topic={a.topic} />
                <div className="p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                    <span className="uppercase text-secondary">
                      {a.subcategory || TOPIC_LABELS[a.topic]?.[lang] || a.topic}
                    </span>
                    {a.reviewStatus === 'reviewed' ? (
                      <span className="inline-flex items-center gap-1 text-teal">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {lang === 'sw' ? 'Imekaguliwa' : 'Reviewed'}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{t('review_pending')}</span>
                    )}
                  </div>
                  <h3 className="mt-2 text-xl font-bold">{title}</h3>
                  <p className="my-3 text-sm text-muted-foreground">{summary}</p>
                  <details className="group">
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
                          {lang === 'sw' ? 'Fungua ukurasa kamili' : 'Open full article page'}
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
      </section>

      <Button asChild variant="ghost" className="mt-6">
        <DomainLink destination="site" to="/learn">
          {t('browse_learn')}
          <ArrowRight />
        </DomainLink>
      </Button>
    </>
  );
}
