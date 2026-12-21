import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { FacilityDirectory } from "@/components/care/FacilityDirectory";
import { seo } from "@/lib/seo";

const sub = "Maternal and child health facilities in Dar es Salaam, by district and service.";

// Same source as /app/find-care, so the public site and the app never disagree.
export const Route = createFileRoute("/find-care")({
  staticData: { sitemap: true },
  head: () => seo("Find care", sub, "/find-care"),
  component: () => (
    <SiteLayout>
      <PageHero title="Find care" sub={sub} />
      <section className="container-page max-w-3xl py-14">
        <p className="mb-8 rounded-2xl bg-mint p-4 text-base font-semibold">
          In an emergency, call 112 or go to the nearest health facility.
        </p>
        <FacilityDirectory />
      </section>
    </SiteLayout>
  ),
});
