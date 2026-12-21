import { createFileRoute } from '@tanstack/react-router';
import { RecordPage } from '@/components/app/RecordPage';
import { PregnancyIntro } from '@/components/app/MaternalIntro';
import { appSeo as seo } from '@/lib/seo';

export const Route = createFileRoute('/app/pregnancy')({ staticData: { sitemap: false }, head: () => seo('Pregnancy journey', 'Record your pregnancy journey and questions for your care provider.'), component: PregnancyPage });

// Figma P09: urgent help, hero, week guide, resources, then private notes.
function PregnancyPage() {
  return <RecordPage kind="pregnancy" intro={<PregnancyIntro />} title={['Pregnancy journey','Safari ya ujauzito']} subtitle={['Information for each stage, and your private notes.','Taarifa kwa kila hatua, na maelezo yako binafsi.']} />;
}
