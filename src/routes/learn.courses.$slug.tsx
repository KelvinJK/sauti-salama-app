import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, Clock, PlayCircle } from 'lucide-react';
import { SiteLayout } from '@/components/site/SiteLayout';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { fetchPublicCourse, resolveMediaUrl, isSautiApiConfigured } from '@/lib/sauti-api';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/learn/courses/$slug')({
  staticData: { sitemap: false },
  head: () => seo('Course overview', 'Bilingual health course on Sauti Salama.'),
  component: CourseCoverPage,
});

function CourseCoverPage() {
  const { slug } = Route.useParams();
  const { lang, t } = useI18n();

  const courseQuery = useQuery({
    queryKey: ['public-course', slug],
    queryFn: () => fetchPublicCourse(slug),
    enabled: isSautiApiConfigured(),
  });

  if (courseQuery.isLoading) {
    return (
      <SiteLayout>
        <div className="container-page max-w-4xl py-16 text-muted-foreground">
          {lang === 'sw' ? 'Inapakia kozi…' : 'Loading course…'}
        </div>
      </SiteLayout>
    );
  }

  const course = courseQuery.data;
  if (!course) {
    return (
      <SiteLayout>
        <div className="container-page max-w-3xl py-16">
          <Link to="/learn" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
            <ArrowLeft className="h-4 w-4" /> {t('back')}
          </Link>
          <p className="mt-6 text-muted-foreground">
            {lang === 'sw' ? 'Kozi haikupatikana.' : 'Course not found.'}
          </p>
        </div>
      </SiteLayout>
    );
  }

  const title = lang === 'sw' ? course.titleSw : course.titleEn;
  const summary = lang === 'sw' ? course.summarySw : course.summaryEn;
  const coverUrl = resolveMediaUrl(course.coverImageUrl);
  const firstLesson = course.lessons[0];

  return (
    <SiteLayout>
      <div className="container-page max-w-4xl py-12">
        <Link to="/learn" className="inline-flex items-center gap-2 text-sm font-semibold text-primary">
          <ArrowLeft className="h-4 w-4" /> {t('back')}
        </Link>

        {/* Course Cover Hero */}
        <div className="mt-6 overflow-hidden rounded-3xl border bg-card shadow-soft">
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={lang === 'sw' ? course.coverAltSw || title : course.coverAltEn || title}
              className="max-h-[380px] w-full object-cover"
            />
          ) : (
            <div className="flex h-48 items-center justify-center bg-gradient-soft">
              <BookOpen className="h-14 w-14 text-primary/60" />
            </div>
          )}

          <div className="p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider text-secondary-ink">
              <span>{course.topic}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" /> {course.estimatedMinutes} min
              </span>
              {course.reviewStatus === 'pending' && (
                <>
                  <span>·</span>
                  <span className="text-amber-700 dark:text-amber-400">⚠ {t('review_pending')}</span>
                </>
              )}
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold text-plum dark:text-foreground md:text-4xl">
              {title}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">{summary}</p>

            {firstLesson && (
              <div className="mt-6">
                <Button asChild size="lg">
                  <Link
                    to="/learn/courses/$slug/$lessonSlug"
                    params={{ slug: course.slug, lessonSlug: firstLesson.slug }}
                  >
                    <PlayCircle className="mr-2 h-5 w-5" />
                    {lang === 'sw' ? 'Anza kozi' : 'Start course'}
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Lesson Syllabus */}
        <section className="mt-10">
          <h2 className="text-xl font-extrabold text-plum dark:text-foreground">
            {lang === 'sw' ? 'Masomo ya kozi' : 'Course lessons'} ({course.lessons.length})
          </h2>
          <ol className="mt-4 space-y-3">
            {course.lessons.map((lesson, idx) => (
              <li key={lesson.id}>
                <Link
                  to="/learn/courses/$slug/$lessonSlug"
                  params={{ slug: course.slug, lessonSlug: lesson.slug }}
                  className="flex items-start gap-4 rounded-2xl border bg-card p-5 transition-colors hover:border-primary"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-lavender text-sm font-extrabold text-primary">
                    {idx + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-foreground">
                      {lang === 'sw' ? lesson.titleSw : lesson.titleEn}
                    </h3>
                    {(lang === 'sw' ? lesson.summarySw : lesson.summaryEn) && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        {lang === 'sw' ? lesson.summarySw : lesson.summaryEn}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-muted-foreground">
                    {lesson.estimatedMinutes} min
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        <p className="mt-10 rounded-2xl bg-lavender p-4 text-sm">{t('disclaimer')}</p>
      </div>
    </SiteLayout>
  );
}
