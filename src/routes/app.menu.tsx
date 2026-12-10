import { DomainLink } from '@/components/DomainLink';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Baby,
  BookOpenCheck,
  Building2,
  CalendarCheck,
  Inbox,
  MessageCircle,
  NotebookPen,
  Salad,
  Shield,
  Sprout,
  UserRound,
} from 'lucide-react';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { useAppText } from '@/lib/app-copy';
import { useI18n } from '@/lib/i18n';
import { appSeo as seo } from '@/lib/seo';

const items = [
  ['/app/profile', 'Profile & settings', 'Wasifu na mipangilio', UserRound],
  ['/app/pregnancy', 'Pregnancy & postnatal', 'Ujauzito na baada ya kujifungua', Baby],
  ['/app/antenatal', 'Antenatal planner', 'Mpango wa kliniki', CalendarCheck],
  ['/app/children', 'Child profiles', 'Wasifu wa watoto', Sprout],
  ['/app/nutrition', 'Nutrition & recipes', 'Lishe na mapishi', Salad],
  ['/app/journal', 'Private journal', 'Shajara binafsi', NotebookPen],
  ['/app/assistant', 'Health questions', 'Maswali ya afya', MessageCircle],
  ['/app/admin-courses', 'Learning & photo studio', 'Studio ya elimu na picha', BookOpenCheck],
  ['/app/admin-facilities', 'Facility review team', 'Timu ya ukaguzi wa vituo', Building2],
  ['/app/admin-contact', 'Contact inbox', 'Sanduku la ujumbe', Inbox],
  ['/privacy', 'Privacy', 'Faragha', Shield],
] as const;

export const Route = createFileRoute('/app/menu')({
  staticData: { sitemap: false },
  head: () => seo('App menu', 'All Sauti Salama wellbeing tools and personal settings.'),
  component: Menu,
});

function Menu() {
  const text = useAppText();
  const { lang, setLang } = useI18n();
  return (
    <>
      <PageTitle title={text('Your Sauti Salama', 'Sauti Salama yako')} />
      <div className="max-w-2xl divide-y">
        {items.map(([to, en, sw, Icon]) =>
          to === '/privacy' ? (
            <DomainLink
              destination="site"
              key={to}
              to={to}
              className="flex items-center gap-4 py-5 font-semibold"
            >
              <Icon className="h-5 w-5 shrink-0 text-primary" />
              <span>{text(en, sw)}</span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0" />
            </DomainLink>
          ) : (
            <Link key={to} to={to} className="flex items-center gap-4 py-5 font-semibold">
              <Icon className="h-5 w-5 shrink-0 text-primary" />
              <span>{text(en, sw)}</span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0" />
            </Link>
          ),
        )}
      </div>
      <div className="mt-8 max-w-2xl">
        <p className="mb-2 text-sm font-semibold">{text('Language', 'Lugha')}</p>
        <div role="group" aria-label={text('Language', 'Lugha')} className="flex gap-3">
          <Button
            type="button"
            variant={lang === 'sw' ? 'default' : 'outline'}
            onClick={() => setLang('sw')}
          >
            Kiswahili
          </Button>
          <Button
            type="button"
            variant={lang === 'en' ? 'default' : 'outline'}
            onClick={() => setLang('en')}
          >
            English
          </Button>
        </div>
      </div>
    </>
  );
}
