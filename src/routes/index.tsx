import { createFileRoute, Link } from "@tanstack/react-router";
import { MapPin, Languages } from "lucide-react";
import mascot from "@/assets/mascot.png";
import phonePreview from "@/assets/phone-preview.png";
import santaSleigh from "@/assets/santa-sleigh.png";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Features, HowSteps, PrivacyPoints, FaqList, SectionHead } from "@/components/site/sections";
import { useI18n } from "@/lib/i18n";
import { SITE_URL } from '@/lib/domains';
import { DomainLink } from '@/components/DomainLink';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute("/")({ staticData: { sitemap: true },
  head: () => ({
    links: [{ rel: "canonical", href: `${SITE_URL}/` }],
    meta: [
      { title: "Sauti Salama — Your health. Your voice. Your choice." },
      { name: "description", content: "Women's health, motherhood and family wellbeing in Kiswahili and English. Learn, track and find care in Tanzania." },
      { property: "og:title", content: "Sauti Salama — Your health. Your voice. Your choice." },
      { property: "og:description", content: "Women's health, motherhood and family wellbeing in Kiswahili and English." },
      { property: "og:url", content: `${SITE_URL}/` },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function PhonePreview() {
  return (
    <div className="relative mx-auto w-[270px] md:w-[300px]">
      <img
        src={phonePreview}
        alt="Sauti Salama app home screen preview"
        className="h-auto w-full rounded-[2.5rem] drop-shadow-2xl"
      />
    </div>
  );
}

function Home() {
  const { t, lang } = useI18n();
  return (
    <SiteLayout>
      <section className="relative overflow-hidden bg-gradient-soft">
        <div aria-hidden="true" className="pointer-events-none relative h-28 w-full overflow-hidden sm:h-32 md:h-36">
          <div className="santa-sleigh-flight santa-sleigh-flight-hero absolute left-0 top-2 sm:top-3">
            <img
              src={santaSleigh}
              alt=""
              width={728}
              height={320}
              className="santa-sleigh-bob h-24 w-auto max-w-none select-none drop-shadow-[0_12px_20px_rgba(32,12,64,0.18)] sm:h-28 md:h-32"
            />
          </div>
        </div>
        <div className="container-page grid items-center gap-10 pb-16 pt-2 md:grid-cols-2 md:gap-12 md:pb-24 md:pt-4">
          <div>
            <p className="mb-4 inline-block rounded-full bg-card px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-secondary-ink shadow-emboss">{t("positioning")}</p>
            <h1 className="text-5xl font-extrabold leading-[1.05] text-plum dark:text-foreground md:text-6xl">
              {t("hero_l1")}<br /><span className="text-gradient-brand">{t("hero_l2")}</span><br />{t("hero_l3")}
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted-foreground">{t("hero_sub")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <DomainLink destination="app" to="/app" className="btn-primary">{t("hero_cta")}</DomainLink>
              <Link to="/how-it-works" className="btn-secondary">{t("hero_cta2")}</Link>
            </div>
          </div>
          <div className="relative flex justify-center">
            <div className="relative">
              <PhonePreview />
              <img src={mascot} alt="Sauti Salama companion" width={1024} height={1024} className="absolute -bottom-6 -left-10 w-28 sm:-left-12 sm:w-32 md:-left-16 md:w-40" />
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="container-page py-20">
        <SectionHead title={t("features_title")} sub={t("features_sub")} />
        <Features />
      </section>

      <section id="how" className="bg-cream py-20 dark:bg-muted/40">
        <div className="container-page">
          <SectionHead title={t("how_title")} />
          <HowSteps />
        </div>
      </section>

      <section className="container-page grid gap-8 py-20 md:grid-cols-2">
        <div className="border-t-2 border-teal bg-mint p-8 dark:bg-mint/30">
          <MapPin className="h-8 w-8 text-teal" />
          <h2 className="mt-4 text-2xl font-extrabold">{t("care_title")}</h2>
          <p className="mt-2 text-muted-foreground">{t("care_sub")}</p>
          <Link to="/find-care" className="btn-secondary mt-6">{t("nav_care")}</Link>
        </div>
        <div className="border-t-2 border-primary bg-lavender p-8 dark:bg-lavender/30">
          <Languages className="h-8 w-8 text-primary" />
          <h2 className="mt-4 text-2xl font-extrabold">{t("lang_title")}</h2>
          <p className="mt-2 text-muted-foreground">{t("lang_sub")}</p>
          <Link to="/learn" className="btn-secondary mt-6">{t("browse_learn")}</Link>
        </div>
      </section>

      <section className="bg-plum py-20 text-plum-foreground dark:bg-card dark:text-card-foreground">
        <div className="container-page">
          <h2 className="text-3xl font-extrabold md:text-4xl">{t("privacy_title")}</h2>
          <p className="mt-3 max-w-2xl opacity-85">{t("privacy_sub")}</p>
          <div className="mt-8"><PrivacyPoints /></div>
        </div>
      </section>

      <section className="container-page py-20">
        <SectionHead title={t("partners_title")} sub={t("partners_sub")} />
        <Button asChild variant="outline"><Link to="/contact" search={{ topic: 'partnership' }}>{lang === 'en' ? 'Partner with us' : 'Shirikiana nasi'}</Link></Button>
      </section>

      <section id="faq" className="container-page max-w-3xl pb-8">
        <SectionHead title={t("faq_title")} />
        <FaqList />
      </section>

      <section className="mt-16 bg-primary text-primary-foreground">
        <div className="container-page relative overflow-hidden py-12 md:py-16">
          <h2 className="max-w-xl text-3xl font-extrabold md:text-4xl">{t("cta_title")}</h2>
          <p className="mt-3 max-w-lg opacity-90">{t("cta_sub")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/learn" className="btn-secondary">{t("browse_learn")}</Link>
            <DomainLink destination="app" to="/app" className="btn-secondary">{t("open_app")}</DomainLink>
          </div>
          <img src={mascot} alt="" loading="lazy" width={1024} height={1024} className="absolute -bottom-6 right-4 hidden w-40 md:block" />
        </div>
      </section>
    </SiteLayout>
  );
}
