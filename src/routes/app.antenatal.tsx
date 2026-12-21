import { createFileRoute } from '@tanstack/react-router';
import { RecordPage } from '@/components/app/RecordPage';
import { AntenatalIntro } from '@/components/app/MaternalIntro';
import { AntenatalReminders } from '@/components/app/CareReminders';
import { appSeo as seo } from '@/lib/seo';
export const Route = createFileRoute('/app/antenatal')({ staticData: { sitemap: false }, head: () => seo('Antenatal visit planner', 'Keep your planned antenatal visits and questions in one private place.'), component: () => <RecordPage intro={<><AntenatalIntro /><AntenatalReminders /></>} kind="antenatal" title={['Antenatal planner','Mpango wa kliniki ya wajawazito']} subtitle={['Record appointments agreed with your health worker.','Rekodi miadi uliyopanga na mhudumu wa afya.']} /> });