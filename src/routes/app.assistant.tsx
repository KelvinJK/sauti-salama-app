import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { PageTitle } from '@/components/app/AppShell';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useAppText } from '@/lib/app-copy';
import { appSeo as seo } from '@/lib/seo';
import { MessageCircle, AlertTriangle, Phone } from 'lucide-react';
import { articles } from '@/lib/content';
import { pregnancyWeeks } from '@/lib/pregnancy-content';
import { useI18n, type Lang } from '@/lib/i18n';
import { detectQuestionLang, detectUrgent, urgentResponses, type UrgentKind } from '@/lib/assistant-triage';
import { EMERGENCY_NUMBER } from '@/lib/device-vault';

export const Route = createFileRoute('/app/assistant')({ staticData: { sitemap: false }, head: () => seo('Private health questions', 'Prepare health questions privately and browse educational information.'), component: Assistant });

function Assistant(){ 
  const text = useAppText(); 
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [urgentKind, setUrgentKind] = useState<UrgentKind | null>(null);
  const [answerLang, setAnswerLang] = useState<Lang>('en');
  const { lang: uiLang } = useI18n();

  function ask() {
    // Reply in the language the question was written in, not only the app language.
    const lang = detectQuestionLang(question, uiLang);
    const tr = (en: string, sw: string) => (lang === 'sw' ? sw : en);
    const q = question.toLowerCase();
    const urgent = detectUrgent(question);
    setUrgentKind(urgent);
    setAnswerLang(lang);
    if (urgent) {
      setAnswer(urgentResponses[urgent][lang]);
      return;
    }

    let response = tr('This is educational information only, not diagnosis or treatment. Please speak with a health worker for personal advice.','Hii ni taarifa ya elimu tu, si utambuzi wala matibabu. Tafadhali ongea na mhudumu wa afya kwa ushauri binafsi.');

    // Match articles
    let matched = false;
    for (const a of articles) {
      const keywords = [a.slug.replace(/-/g, ' '), ...a.title.en.toLowerCase().split(' '), ...a.title.sw.toLowerCase().split(' ')];
      if (keywords.some(k => q.includes(k) && k.length > 3)) {
        response += '\n\n' + a.title[lang] + '\n' + a.summary[lang] + '\n' + a.body[lang].join('\n');
        matched = true;
        break;
      }
    }

    // Match pregnancy weeks
    if (!matched) {
      for (const w of pregnancyWeeks) {
        if (q.includes(`week ${w.week}`) || q.includes(`wiki ${w.week}`) || q.includes(w.title.en.toLowerCase().split(':')[0] ?? w.title.en.toLowerCase())) {
          response += '\n\n' + w.title[lang] + '\n' + w.summary[lang] + '\n' + tr('Tips: ', 'Vidokezo: ') + w.tips[lang].join('; ');
          matched = true;
          break;
        }
      }
    }

    if (!matched) {
      response += '\n\n' + tr('I can help with general information about menstrual health, pregnancy, antenatal care, breastfeeding, nutrition, and family planning. Try asking about a specific topic.','Ninaweza kusaidia na taarifa za jumla kuhusu afya ya hedhi, ujauzito, kliniki ya wajawazito, kunyonyesha, lishe, na uzazi wa mpango. Jaribu kuuliza kuhusu mada maalum.');
    }

    setAnswer(response);
  }

  return <>
    <PageTitle title={text('Private assistant','Msaidizi binafsi')} sub={text('Ask health questions privately. Answers are educational only.','Uliza maswali ya afya kwa faragha. Majibu ni ya elimu tu.')} />
    <div className="mb-4 flex items-start gap-3">
      <MessageCircle className="mt-1 h-5 w-5 text-primary" />
      <p className="text-sm text-muted-foreground">{text('Your questions stay on this device. Nothing is sent to a server.','Maswali yako yanabaki kwenye kifaa hiki. Hakuna kinachotumwa kwenye seva.')}</p>
    </div>
    <Textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder={text('e.g. What happens in week 12 of pregnancy? or Antenatal care visits','mf. Kinachotokea wiki 12 ya ujauzito? au Kliniki ya wajawazito')} rows={3} className="mb-3" />
    <Button onClick={ask} disabled={!question.trim()}>{text('Ask privately','Uliza kwa faragha')}</Button>
    {answer && (
      <div lang={answerLang} role={urgentKind ? 'alert' : undefined} className={`mt-6 rounded-lg border p-5 ${urgentKind ? 'border-destructive bg-destructive/5' : 'bg-card'}`}>
        {urgentKind && <AlertTriangle className="mb-2 h-5 w-5 text-destructive" aria-hidden />}
        <p className="whitespace-pre-wrap text-base">{answer}</p>
        {urgentKind && (
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button asChild className="min-h-11"><a href={`tel:${EMERGENCY_NUMBER}`}><Phone />{answerLang === 'sw' ? 'Piga' : 'Call'} {EMERGENCY_NUMBER}</a></Button>
            <Button asChild variant="outline" className="min-h-11"><Link to="/app/urgent">{answerLang === 'sw' ? 'Msaada wa dharura na namba za msaada' : 'Urgent help and helplines'}</Link></Button>
          </div>
        )}
      </div>
    )}
    <p className="mt-6 text-xs text-muted-foreground">{text('Always consult a qualified health worker for decisions about your health. In an emergency, go to the nearest facility.','Daima wasiliana na mhudumu wa afya aliyehitimu kwa maamuzi kuhusu afya yako. Katika dharura, nenda kituo kilicho karibu.')}</p>
  </>;
}
