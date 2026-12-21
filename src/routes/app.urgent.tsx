import { createFileRoute } from "@tanstack/react-router";
import { PageTitle } from "@/components/app/AppShell";
import { UrgentHelpContent } from "@/components/app/Safety";
import { useAppText } from "@/lib/app-copy";
import { appSeo as seo } from "@/lib/seo";

export const Route = createFileRoute("/app/urgent")({
  staticData: { sitemap: false },
  head: () =>
    seo("Urgent help", "Danger signs, emergency numbers and where to get help in Tanzania."),
  component: UrgentPage,
});

function UrgentPage() {
  const text = useAppText();
  return (
    <div className="max-w-2xl">
      <PageTitle
        title={text("Urgent help", "Msaada wa dharura")}
        sub={text(
          "If you, your baby or a child may be in danger, get help now.",
          "Ikiwa wewe, mtoto wako au mtoto yeyote mko hatarini, pata msaada sasa.",
        )}
      />
      <UrgentHelpContent headingLevel="h2" />
    </div>
  );
}
