import { useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Clock, Search } from 'lucide-react';
import { SiteLayout, PageHero } from '@/components/site/SiteLayout';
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
  fetchPublicArticles,
  fetchPublicCourses,
  type CourseTopic,
} from '@/lib/sauti-api';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/learn/')({
  staticData: { sitemap: true },
  head: () =>
    seo(
      'Health education library',
      'Free reproductive, maternal and child health articles and courses in Kiswahili and English.',
      '/learn',
    ),
  component: Learn,
});

function CoverThumb({
  src,
  alt,
  topic,
  heightClass = 'h-48',
}: {
  src: string;
  alt: string;
  topic: string;
  heightClass?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div
        className={`flex ${heightClass} items-center justify-center ${TOPIC_TONES[topic] ?? 'bg-lavender'}`}
      >
        <BookOpen className="h-10 w-10 text-primary/70" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={`${heightClass} w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]`}
      loading="lazy"
    />
  );
}

function Learn() {
  const { t, lang } = useI18n();
  const [activeTopic, setActiveTopic] = useState<CourseTopic | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');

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

  const qLower = searchTerm.trim().toLowerCase();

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

  const allArticles = mergePublicArticles(articlesQuery.data);
  const visibleArticles = allArticles.filter((a) => {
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
    <SiteLayout>
      <PageHero title={t('learn_title')} sub={t('learn_sub')} />

      {/* Topic & Search Controls */}
      <section className="container-page pt-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label={lang === 'sw' ? 'Chuja kwa mada' : 'Filter by topic'}
            className="flex flex-wrap gap-2"
          >
            {(['all', ...LEARNING_TOPICS] as const).map((tp) => {
              const selected = activeTopic === tp;
              return (
                <button
                  key={tp}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTopic(tp)}
                  className={`rounded-full border px-4 py-2 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'bg-card text-foreground hover:border-primary/60'
                  }`}
                >
                  {TOPIC_LABELS[tp][lang]}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                lang === 'sw' ? 'Tafuta kozi au makala…' : 'Search courses or articles…'
              }
              className="h-10 pl-9 text-sm"
            />
          </div>
        </div>
      </section>

      {courses.length > 0 && (
        <section className="container-page pt-12">
          <h2 className="mb-6 font-display text-2xl font-extrabold text-plum dark:text-foreground">
            {lang === 'sw' ? 'Kozi za afya zenye picha' : 'Guided visual courses'}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const cover = topicCoverUrl(c.topic, c.coverImageUrl);
              const title = lang === 'sw' ? c.titleSw : c.titleEn;
              const summary = lang === 'sw' ? c.summarySw : c.summaryEn;
              const alt = lang === 'sw' ? c.coverAltSw || title : c.coverAltEn || title;
              return (
                <Link
                  key={c.id}
                  to="/learn/courses/$slug"
                  params={{ slug: c.slug }}
                  className="group card-soft flex flex-col overflow-hidden transition-colors hover:border-primary"
                >
                  <div className="overflow-hidden">
                    <CoverThumb src={cover} alt={alt} topic={c.topic} heightClass="h-48" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-secondary">
                      <span>{TOPIC_LABELS[c.topic]?.[lang] ?? c.topic}</span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" /> {c.estimatedMinutes} min
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold">{title}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{summary}</p>
                    <div className="mt-4 flex items-center justify-between text-xs font-semibold">
                      <span className="text-primary">
                        {c.lessonCount ?? 0} {lang === 'sw' ? 'masomo' : 'lessons'}
                      </span>
                      {c.reviewStatus === 'reviewed' ? (
                        <span className="inline-flex items-center gap-1 text-teal">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {lang === 'sw' ? 'Imekaguliwa' : 'Reviewed'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">⚠ {t('review_pending')}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="container-page py-14">
        <h2 className="mb-6 font-display text-2xl font-extrabold text-plum dark:text-foreground">
          {lang === 'sw' ? 'Makala za afya' : 'Health education articles'}
        </h2>
        {visibleArticles.length === 0 ? (
          <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">
            {lang === 'sw'
              ? 'Hakuna makala zinazolingana na utafutaji huu.'
              : 'No articles match your current filter.'}
          </p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleArticles.map((a) => {
              const title = lang === 'sw' ? a.titleSw : a.titleEn;
              const summary = lang === 'sw' ? a.summarySw : a.summaryEn;
              const alt = lang === 'sw' ? a.imageAltSw || title : a.imageAltEn || title;
              const cover = topicCoverUrl(a.topic, a.coverImageUrl);
              return (
                <Link
                  key={a.slug}
                  to="/learn/$slug"
                  params={{ slug: a.slug }}
                  className="group card-soft flex flex-col overflow-hidden transition-colors hover:border-primary"
                >
                  <div className="overflow-hidden">
                    <CoverThumb src={cover} alt={alt} topic={a.topic} heightClass="h-48" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-secondary">
                      <span className="truncate">
                        {a.subcategory || TOPIC_LABELS[a.topic]?.[lang] || a.topic}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" /> {a.readingTimeMinutes || 2} min
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold leading-snug">{title}</h3>
                    <p className="mt-2 flex-1 line-clamp-3 text-sm text-muted-foreground">
                      {summary}
                    </p>
                    <div className="mt-4 text-xs font-semibold">
                      {a.reviewStatus === 'reviewed' ? (
                        <span className="inline-flex items-center gap-1 text-teal">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {lang === 'sw' ? 'Imekaguliwa kitabibu' : 'Clinically reviewed'}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">⚠ {t('review_pending')}</span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </SiteLayout>
  );
}
