import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, Stethoscope } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { useI18n } from "@/lib/i18n";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/partners")({ staticData: { sitemap: true },
  head: () => seo("Partners", "Partner with Sauti Salama, or join as a clinical reviewer: TFNC, NGOs, hospitals and corporate health sponsors in Tanzania.", "/partners"),
  component: PartnersPage,
});

function PartnersPage() {
  const { lang } = useI18n();
  const sw = lang === "sw";
  const t = (en: string, s: string) => (sw ? s : en);
  return (
    <SiteLayout>
      <PageHero
        title={t("Partners", "Wadau")}
        sub={t(
          "We are looking for institutions and clinicians to build this with us. No partnerships have been announced yet.",
          "Tunatafuta taasisi na wataalamu wa afya wa kujenga huduma hii pamoja nasi. Bado hakuna ushirikiano uliotangazwa.",
        )}
      />
      <div className="container-page grid max-w-5xl gap-8 py-14 md:grid-cols-2">
        <section className="rounded-2xl border bg-card p-6 md:p-8" aria-labelledby="partner-institutions">
          <Building2 className="size-8 text-primary" aria-hidden />
          <h2 id="partner-institutions" className="mt-4 text-2xl font-extrabold">{t("Institutional partners", "Wadau wa kitaasisi")}</h2>
          <p className="mt-3 text-lg text-muted-foreground">
            {t(
              "For TFNC and public health bodies, NGOs, hospitals and clinics, and companies sponsoring employee or community health.",
              "Kwa TFNC na taasisi za afya ya jamii, mashirika yasiyo ya kiserikali, hospitali na kliniki, na kampuni zinazofadhili afya ya wafanyakazi au jamii.",
            )}
          </p>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-base">
            <li>{t("Co-develop and validate content in English and Kiswahili.", "Kuandaa na kuthibitisha maudhui kwa Kiingereza na Kiswahili.")}</li>
            <li>{t("List and verify your facilities in the care directory.", "Kuorodhesha na kuthibitisha vituo vyenu kwenye orodha ya huduma.")}</li>
            <li>{t("Receive anonymous impact reports: no names, no IP addresses, small counts hidden.", "Kupokea ripoti za matokeo zisizo na utambulisho: hakuna majina, anwani za IP, na hesabu ndogo zimefichwa.")}</li>
            <li>{t("Sponsor the pilot in new regions.", "Kufadhili majaribio katika mikoa mipya.")}</li>
          </ul>
          <Link to="/contact" search={{ topic: "partnership" }} className="btn-primary mt-6">
            {t("Talk to us about partnering", "Zungumza nasi kuhusu ushirikiano")}
          </Link>
        </section>

        <section className="rounded-2xl border bg-card p-6 md:p-8" aria-labelledby="partner-reviewers">
          <Stethoscope className="size-8 text-primary" aria-hidden />
          <h2 id="partner-reviewers" className="mt-4 text-2xl font-extrabold">{t("Clinical reviewers", "Wakaguzi wa kitabibu")}</h2>
          <p className="mt-3 text-lg text-muted-foreground">
            {t(
              "Licensed doctors, nurse-midwives and nutritionists (MCT, TNMC, TFNC) who check what mothers read before it is marked reviewed.",
              "Madaktari, wauguzi-wakunga na wataalamu wa lishe wenye leseni (MCT, TNMC, TFNC) wanaokagua kile ambacho mama wanasoma kabla hakijawekwa alama ya kukaguliwa.",
            )}
          </p>
          <ol className="mt-4 list-decimal space-y-2 pl-6 text-base">
            <li>{t("Tell us your field and registration number.", "Tueleze fani yako na namba ya usajili.")}</li>
            <li>{t("We confirm your registration and give you a reviewer account.", "Tunathibitisha usajili wako na kukupa akaunti ya mkaguzi.")}</li>
            <li>{t("You read each guide in English and Kiswahili side by side, then approve it or send it back with notes.", "Unasoma kila mwongozo kwa Kiingereza na Kiswahili kando kwa kando, kisha unauidhinisha au kuurudisha na maelezo.")}</li>
            <li>{t("Your name and licence are shown with each approval, and every guide is reviewed again within 12 months.", "Jina lako na leseni huonyeshwa kwenye kila idhini, na kila mwongozo hukaguliwa tena ndani ya miezi 12.")}</li>
          </ol>
          <Link to="/contact" search={{ topic: "partnership" }} className="btn-secondary mt-6">
            {t("Apply to review", "Omba kuwa mkaguzi")}
          </Link>
        </section>
      </div>
    </SiteLayout>
  );
}
