import { createFileRoute } from "@tanstack/react-router";
import { articles } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { useAppText } from "@/lib/app-copy";
import { PageTitle } from "@/components/app/AppShell";
import { appSeo as seo } from "@/lib/seo";
import { BookOpen } from "lucide-react";
import { NutritionPlanner } from "@/components/app/NutritionPlanner";
import { ReviewNotice } from "@/components/ReviewNotice";

export const Route = createFileRoute("/app/nutrition")({
  staticData: { sitemap: false },
  head: () =>
    seo(
      "Nutrition & child meal planner",
      "Plan a week of affordable Tanzanian meals for a young child, with a market list and prep-ahead guide.",
    ),
  component: Nutrition,
});

function Nutrition() {
  const { lang, t } = useI18n();
  const text = useAppText();
  const nutritionArticles = articles.filter((a) => a.topic === "nutrition");
  return (
    <>
      <PageTitle
        title={text("Nutrition", "Lishe")}
        sub={text(
          "Plan a week of child meals, then read more in the library.",
          "Panga milo ya mtoto kwa wiki, kisha soma zaidi kwenye maktaba.",
        )}
      />
      <NutritionPlanner />
      <h2 className="mb-4 text-2xl font-bold" data-print-hide>
        {text("Nutrition library", "Maktaba ya lishe")}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2" data-print-hide>
        {nutritionArticles.map((a) => (
          <article key={a.slug} className="rounded-lg border bg-card p-6">
            <BookOpen className="mb-5 text-primary" />
            <ReviewNotice review={a.review} contentKey={{ type: "article", id: a.slug }} />
            <h2 className="mt-2 text-xl font-bold">{a.title[lang]}</h2>
            <p className="my-4 text-sm text-muted-foreground">{a.summary[lang]}</p>
            <details>
              <summary className="cursor-pointer font-semibold text-primary">
                {t("read_more")}
              </summary>
              <div className="mt-4 space-y-3 text-sm leading-relaxed">
                {a.body[lang].map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </details>
          </article>
        ))}
      </div>
      {nutritionArticles.length === 0 && (
        <p className="py-8 text-muted-foreground">
          {text(
            "More nutrition information is being prepared.",
            "Taarifa zaidi za lishe zinaandaliwa.",
          )}
        </p>
      )}
    </>
  );
}
