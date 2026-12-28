import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { articles } from "@/lib/content";
import { ReviewNotice } from "@/components/ReviewNotice";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";
import { useEffect } from "react";
import { trackImpact } from "@/lib/track-impact";

export const Route = createFileRoute("/learn/$slug")({ staticData: { sitemap: true },
  loader: ({ params }) => {
    const article = articles.find((a) => a.slug === params.slug);
    if (!article) throw notFound();
    return { article };
  },
  head: ({ loaderData }) =>
    loaderData ? seo(loaderData.article.title.en, loaderData.article.summary.en, `/learn/${loaderData.article.slug}`) : { meta: [{ title: "Article | Sauti Salama" }, { name: "robots", content: "noindex" }] },
  component: ArticlePage,
});

function ArticlePage() {
  const { article } = Route.useLoaderData();
  const { t, lang } = useI18n();
  useEffect(() => {
    trackImpact({ event_type: "learn_view", topic: article.topic, language: lang });
  }, [article.slug]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <SiteLayout>
      <article className="container-page max-w-3xl py-14">
        <Link to="/learn" className="inline-flex items-center gap-2 text-sm font-semibold text-primary"><ArrowLeft className="h-4 w-4" /> {t("back")}</Link>
        <h1 className="mt-6 text-4xl font-extrabold text-plum dark:text-foreground">{article.title[lang]}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{article.summary[lang]}</p>
        <ReviewNotice review={article.review} contentKey={{ type: "article", id: article.slug }} variant="banner" className="mt-6" />
        <div className="mt-8 space-y-5 text-lg leading-relaxed">
          {article.body[lang].map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <p className="mt-10 rounded-2xl bg-lavender p-4 text-sm">{t("disclaimer")}</p>
      </article>
    </SiteLayout>
  );
}
