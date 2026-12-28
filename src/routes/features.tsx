import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Features } from "@/components/site/sections";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/features")({ staticData: { sitemap: true },
  head: () => seo("Features", "Bilingual health library, child meal planner, private on-device records with Quick Exit, an assistant that shows its sources, and verified care in Dar es Salaam.", "/features"),
  component: FeaturesPage,
});

function FeaturesPage() {
  const { t, lang } = useI18n();
  const sw = lang === "sw";
  const status = sw
    ? [
        "Maudhui ya afya ni ya majaribio hadi mtaalamu wa afya mwenye leseni ayakague. Kila mwongozo unaonyesha hali yake.",
        "Vituo vya huduma kwa sasa ni vya Dar es Salaam pekee.",
        "Msaidizi hautoi utambuzi wala kipimo cha dawa. Kwa dalili za hatari piga 112.",
      ]
    : [
        "Health content is pilot content until a licensed clinician reviews it. Every guide shows its status.",
        "The care directory covers Dar es Salaam for now.",
        "The assistant does not diagnose or give medicine doses. For danger signs, call 112.",
      ];
  return (
    <SiteLayout>
      <PageHero title={t("features_title")} sub={t("features_sub")} />
      <section className="container-page py-14"><Features /></section>
      <section className="container-page max-w-3xl pb-16">
        <h2 className="text-2xl font-extrabold">{sw ? "Hali ya majaribio" : "Where the pilot stands"}</h2>
        <ul className="mt-4 list-disc space-y-2 pl-6 text-lg text-muted-foreground">
          {status.map((s) => <li key={s}>{s}</li>)}
        </ul>
      </section>
    </SiteLayout>
  );
}
