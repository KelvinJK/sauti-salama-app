import { DomainLink } from "@/components/DomainLink";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ArrowRight, Clock } from "lucide-react";
import { ArticleLibrary } from "@/components/app/ArticleLibrary";
import { useI18n } from "@/lib/i18n";
import { PageTitle } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { fetchPublicCourses, isSautiApiConfigured, resolveMediaUrl } from "@/lib/sauti-api";
import { appSeo as seo } from "@/lib/seo";

export const Route = createFileRoute("/app/learn")({
  staticData: { sitemap: false },
  head: () =>
    seo("App health education", "Read bilingual health education freely in the Sauti Salama app."),
  component: Learn,
});

function Learn() {
  const { lang, t } = useI18n();
  const coursesQuery = useQuery({
    queryKey: ["public-courses"],
    queryFn: () => fetchPublicCourses(),
    enabled: isSautiApiConfigured(),
    retry: false,
  });
  const courses = coursesQuery.data ?? [];

  return (
    <>
      <PageTitle
        title={lang === "sw" ? "Pata taarifa za kuaminika" : "Find trustworthy information"}
        sub={t("learn_sub")}
      />

      {courses.length > 0 && (
        <section className="mb-10">
          <h2 className="mb-4 text-lg font-bold">
            {lang === "sw" ? "Kozi za afya" : "Guided courses"}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            {courses.map((c) => {
              const cover = resolveMediaUrl(c.coverImageUrl);
              const title = lang === "sw" ? c.titleSw : c.titleEn;
              const summary = lang === "sw" ? c.summarySw : c.summaryEn;
              return (
                <Link
                  key={c.id}
                  to="/learn/courses/$slug"
                  params={{ slug: c.slug }}
                  className="overflow-hidden rounded-xl border bg-card transition-colors hover:border-primary"
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={title}
                      className="h-40 w-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex h-28 items-center justify-center bg-lavender/60">
                      <BookOpen className="h-9 w-9 text-primary" />
                    </div>
                  )}
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs font-semibold text-secondary-ink">
                      <span className="uppercase">{c.topic}</span>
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

      <ArticleLibrary />

      <Button asChild variant="ghost" className="mt-6">
        <DomainLink destination="site" to="/learn">
          {t("browse_learn")}
          <ArrowRight />
        </DomainLink>
      </Button>
    </>
  );
}
