import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Clock } from 'lucide-react';
import { RichContentRenderer } from '@/components/editor/RichContentRenderer';
import { SiteLayout } from '@/components/site/SiteLayout';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';
import { fetchPublicLesson, isSautiApiConfigured } from '@/lib/sauti-api';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/learn/courses/$slug/$lessonSlug')({
  staticData: { sitemap: false },
  head: () => seo('Lesson', 'Read bilingual health lessons on Sauti Salama.'),
  component: LessonReaderPage,
});

function LessonReaderPage() {
  const { slug, lessonSlug } = Route.useParams();
  const { lang, t } = useI18n();

  const lessonQuery = useQuery({
    queryKey: ['public-lesson', slug, lessonSlug],
    queryFn: () => fetchPublicLesson(slug, lessonSlug),
    enabled: isSautiApiConfigured(),
  });

  if (lessonQuery.isLoading) {
    return (
      <SiteLayout>
        <div className="container-page max-w-3xl py-16 text-muted-foreground">
          {lang === 'sw' ? 'Inapakia somo…' : 'Loading lesson…'}
        </div>
      </SiteLayout>
    );
  }

  const data = lessonQuery.data;
  if (!data) {
    return (
      <SiteLayout>
        <div className="container-page max-w-3xl py-16">
          <Link
            to="/learn/courses/$slug"
            params={{ slug }}
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
          >
            <ArrowLeft className="h-4 w-4" /> {t('back')}
          </Link>
          <p className="mt-6 text-muted-foreground">
            {lang === 'sw' ? 'Somo halikupatikana.' : 'Lesson not found.'}
          </p>
        </div>
      </SiteLayout>
    );
  }

  const { course, lesson, prevLesson, nextLesson } = data;
  const lessonTitle = lang === 'sw' ? lesson.titleSw : lesson.titleEn;
  const courseTitle = lang === 'sw' ? course.titleSw : course.titleEn;
  const doc = lang === 'sw' ? lesson.contentSw : lesson.contentEn;

  return (
    <SiteLayout>
      <article className="container-page max-w-3xl py-12">
        <Link
          to="/learn/courses/$slug"
          params={{ slug: course.slug }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="h-4 w-4" /> {courseTitle}
        </Link>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-semibold text-muted-foreground">
          <span className="uppercase tracking-wider text-secondary-ink">{course.topic}</span>
          <span>·</span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" /> {lesson.estimatedMinutes} min
          </span>
        </div>

        <h1 className="mt-3 font-display text-3xl font-extrabold text-plum dark:text-foreground md:text-4xl">
          {lessonTitle}
        </h1>

        {course.reviewStatus === 'pending' && (
          <p className="mt-5 rounded-2xl bg-peach p-4 text-sm font-semibold">
            ⚠ {t('review_pending')}
          </p>
        )}

        <div className="mt-8">
          <RichContentRenderer doc={doc} />
        </div>

        <nav className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t pt-6">
          {prevLesson ? (
            <Button asChild variant="outline">
              <Link
                to="/learn/courses/$slug/$lessonSlug"
                params={{ slug: course.slug, lessonSlug: prevLesson.slug }}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                {lang === 'sw' ? prevLesson.titleSw : prevLesson.titleEn}
              </Link>
            </Button>
          ) : (
            <span />
          )}

          {nextLesson && (
            <Button asChild>
              <Link
                to="/learn/courses/$slug/$lessonSlug"
                params={{ slug: course.slug, lessonSlug: nextLesson.slug }}
              >
                {lang === 'sw' ? nextLesson.titleSw : nextLesson.titleEn}
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          )}
        </nav>

        <p className="mt-10 rounded-2xl bg-lavender p-4 text-sm">{t('disclaimer')}</p>
      </article>
    </SiteLayout>
  );
}
