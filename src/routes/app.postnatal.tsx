import { createFileRoute } from '@tanstack/react-router';
import { RecordPage } from '@/components/app/RecordPage';
import { PostnatalIntro } from '@/components/app/MaternalIntro';
import { appSeo as seo } from '@/lib/seo';
export const Route = createFileRoute('/app/postnatal')({ staticData: { sitemap: false }, head: () => seo('Postnatal care notes', 'Record recovery notes and follow-up appointments after birth.'), component: () => <RecordPage intro={<PostnatalIntro />} kind="postnatal" title={['Postnatal care','Huduma baada ya kujifungua']} subtitle={['Your recovery notes and follow-up appointments.','Maelezo ya kupona na miadi ya ufuatiliaji.']} /> });