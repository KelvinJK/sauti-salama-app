import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clock } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { articles } from "@/lib/content";
import { ReviewNotice } from "@/components/ReviewNotice";
import { useI18n } from "@/lib/i18n";
import { fetchPublicCourses, isSautiApiConfigured, resolveMediaUrl } from "@/lib/sauti-api";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/learn/")({ staticData: { sitemap: true },
  head: () => seo("Health education library", "Free reproductive, maternal and child health articles and courses in Kiswahili and English.", "/learn"),
  component: Learn,
});

const tone: Record<string, string> = { reproductive: "bg-lavender", menstrual: "bg-pink", maternal: "bg-peach", child: "bg-mint", nutrition: "bg-peach" };

function Learn() {
  const { t, lang } = useI18n();
  const coursesQuery = useQuery({
    queryKey: ["public-courses"],
    queryFn: () => fetchPublicCourses(),
    enabled: isSautiApiConfigured(),
    retry: false,
  });
  const courses = coursesQuery.data ?? [];

  return (
    <SiteLayout>
      <PageHero title={t("learn_title")} sub={t("learn_sub")} />

      {courses.length > 0 && (
        <section className="container-page pt-14">
          <h2 className="mb-6 font-display text-2xl font-extrabold text-plum dark:text-foreground">
            {lang === "sw" ? "Kozi za afya" : "Guided courses"}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((c) => {
              const cover = resolveMediaUrl(c.coverImageUrl);
              const title = lang === "sw" ? c.titleSw : c.titleEn;
              const summary = lang === "sw" ? c.summarySw : c.summaryEn;
              return (
                <Link
                  key={c.id}
                  to="/learn/courses/$slug"
                  params={{ slug: c.slug }}
                  className="card-soft flex flex-col overflow-hidden transition-colors hover:border-primary"
                >
                  {cover ? (
                    <img src={cover} alt={lang === "sw" ? c.coverAltSw || title : c.coverAltEn || title} className="h-44 w-full object-cover" loading="lazy" />
                  ) : (
                    <div className={`flex h-36 items-center justify-center ${tone[c.topic] ?? "bg-lavender"}`}>
                      <BookOpen className="h-10 w-10 text-primary/70" />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-secondary-ink">
                      <span>{c.topic}</span>
                      <span className="inline-flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3.5 w-3.5" /> {c.estimatedMinutes} min
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold">{title}</h3>
                    <p className="mt-2 flex-1 text-sm text-muted-foreground">{summary}</p>
                    <p className="mt-4 text-xs font-semibold text-primary">
                      {c.lessonCount ?? 0} {lang === "sw" ? "masomo" : "lessons"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="container-page py-14">
        <h2 className="mb-6 font-display text-2xl font-extrabold text-plum dark:text-foreground">
          {lang === "sw" ? "Makala fupi" : "Quick-read articles"}
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a) => (
            <Link key={a.slug} to="/learn/$slug" params={{ slug: a.slug }} className="card-soft overflow-hidden transition-colors hover:border-primary">
              <div className={`h-3 ${tone[a.topic]}`} />
              <div className="p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-secondary-ink">{a.topic}</p>
                <h3 className="mt-2 text-lg font-bold">{a.title[lang]}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{a.summary[lang]}</p>
                <ReviewNotice review={a.review} contentKey={{ type: "article", id: a.slug }} className="mt-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </SiteLayout>
  );
}
