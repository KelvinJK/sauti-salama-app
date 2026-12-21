import { createFileRoute, Link } from '@tanstack/react-router';
import { InfoPage } from '@/components/site/InfoPage';
import { useI18n } from '@/lib/i18n';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/data-protection')({
  staticData: { sitemap: true },
  head: () => seo('Data protection policy', 'How Sauti Salama safeguards personal records, device-only data and offline storage.', '/data-protection'),
  component: DataProtection,
});

function DataProtection() {
  const { lang } = useI18n();
  const text = (en: string, sw: string) => lang === 'en' ? en : sw;
  return <InfoPage title={text('Data protection policy', 'Sera ya ulinzi wa data')} sub={text('Safeguarding your personal health records.', 'Kulinda kumbukumbu zako binafsi za afya.')}>
    <h2>{text('Device-only records', 'Kumbukumbu kwenye kifaa pekee')}</h2>
    <p>{text('Guest personal records are encrypted on your device and protected by a six-digit PIN. The unlock key is kept in memory, not persistent browser storage. If you forget your PIN, these local records cannot be recovered.', 'Kumbukumbu binafsi za mgeni husimbwa kwenye kifaa chako na kulindwa kwa PIN ya tarakimu sita. Ufunguo wa kufungua huhifadhiwa kwenye kumbukumbu ya muda, si hifadhi ya kudumu ya kivinjari. Ukisahau PIN, kumbukumbu hizi haziwezi kurejeshwa.')}</p>
    <h2>{text('Account records and access', 'Kumbukumbu za akaunti na ufikiaji')}</h2>
    <p>{text('Account records are stored through authenticated access controls that restrict personal records to their owner. Adult registration and consent are required before saving personal data. Do not share your account credentials or PIN.', 'Kumbukumbu za akaunti huhifadhiwa kwa udhibiti wa ufikiaji unaohitaji uthibitisho na unaozuia ufikiaji wa kumbukumbu binafsi kwa mwenyewe. Usajili wa mtu mzima na idhini vinahitajika kabla ya kuhifadhi taarifa binafsi. Usishiriki taarifa za kuingia au PIN yako.')}</p>
    <h2>{text('Locking and privacy', 'Kufunga na faragha')}</h2>
    <p>{text('Device-only storage locks after five minutes in the background. Five incorrect PIN attempts trigger a 30-second wait. Quick exit clears the in-memory unlock key; it does not erase browser history or previously downloaded files.', 'Hifadhi ya kifaa hufungwa baada ya dakika tano programu ikiwa chinichini. Majaribio matano ya PIN isiyo sahihi husababisha kusubiri sekunde 30. Kutoka haraka huondoa ufunguo wa muda; hakufuti historia ya kivinjari au faili zilizopakuliwa awali.')}</p>
    <h2>{text('Working offline', 'Kufanya kazi bila mtandao')}</h2>
    <p>{text('So urgent help and guides open without a connection, the app saves its public screens, health guides and nutrition data on your device. It never saves your records, sign-in details, or anything returned for your account in that offline store. Your own records stay in the encrypted, PIN-locked storage or in your account.', 'Ili msaada wa dharura na miongozo vifunguke bila mtandao, programu huhifadhi kurasa zake za umma, miongozo ya afya na data ya lishe kwenye kifaa chako. Haihifadhi kamwe kumbukumbu zako, taarifa za kuingia, wala chochote kinachorudishwa kwa ajili ya akaunti yako kwenye hifadhi hiyo. Kumbukumbu zako hubaki kwenye hifadhi iliyosimbwa na kufungwa kwa PIN au kwenye akaunti yako.')}</p>
    <h2>{text('Calendar reminders', 'Vikumbusho vya kalenda')}</h2>
    <p>{text('Antenatal and vaccination reminders are worked out on your phone and saved to your own calendar as a file. The dates you enter for them are not stored by Sauti Salama. Choose discreet titles if other people can see your calendar.', 'Vikumbusho vya kliniki ya wajawazito na chanjo hutengenezwa kwenye simu yako na kuhifadhiwa kwenye kalenda yako kama faili. Tarehe unazoingiza kwa ajili yake hazihifadhiwi na Sauti Salama. Chagua majina ya siri ikiwa watu wengine wanaweza kuona kalenda yako.')}</p>
    <h2>{text('Your controls', 'Udhibiti wako')}</h2>
    <p>{text('Use the privacy controls in your profile to download or delete your records. Deleting your account also erases the private data on the device you use; guests can delete everything on their device. Downloads are outside the protected app storage, so keep them secure. Referrals remain unavailable until a consent-based sharing process is ready.', 'Tumia udhibiti wa faragha kwenye wasifu kupakua au kufuta kumbukumbu zako. Kufuta akaunti pia kunafuta data binafsi kwenye kifaa unachotumia; wageni wanaweza kufuta kila kitu kwenye kifaa chao. Faili zilizopakuliwa ziko nje ya hifadhi iliyolindwa ya programu, hivyo zilinde. Rufaa bado hazipatikani hadi mchakato wa kushiriki kwa idhini uwe tayari.')}</p>
    <h2>{text('Questions about this policy', 'Maswali kuhusu sera hii')}</h2>
    <p>{text('If a question about how your records are protected is not answered here, contact the team.', 'Ikiwa swali kuhusu jinsi kumbukumbu zako zinavyolindwa halijajibiwa hapa, wasiliana na timu.')}</p>
    <p><Link to="/privacy" className="font-semibold text-primary underline underline-offset-4">{text('Privacy policy', 'Sera ya faragha')}</Link> · <Link to="/contact" className="font-semibold text-primary underline underline-offset-4">{text('Contact the team', 'Wasiliana na timu')}</Link></p>
  </InfoPage>;
}