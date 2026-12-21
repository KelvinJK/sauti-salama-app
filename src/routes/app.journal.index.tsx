import { createFileRoute } from '@tanstack/react-router';
import { RecordPage } from '@/components/app/RecordPage';
import { appSeo as seo } from '@/lib/seo';
export const Route = createFileRoute('/app/journal/')({ staticData: { sitemap: false }, head: () => seo('Private health journal', 'A private journal for feelings, notes and questions for your clinician.'), component: () => <RecordPage kind="journal" view="list" title={['Your private health journal','Shajara yako binafsi ya afya']} subtitle={['Only you decide which entries to share.','Ni wewe tu unayeamua maingizo gani ya kushiriki.']} /> });
