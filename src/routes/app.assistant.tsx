import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  HelpCircle,
  LoaderCircle,
  Lock,
  Phone,
  Server,
  ShieldAlert,
} from "lucide-react";
import { PageTitle } from "@/components/app/AppShell";
import { QuickExit } from "@/components/app/Safety";
import { useAppAuth } from "@/components/app/AuthProvider";
import { ReviewNotice } from "@/components/ReviewNotice";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAppText } from "@/lib/app-copy";
import { appSeo as seo } from "@/lib/seo";
import { useI18n, type Lang } from "@/lib/i18n";
import { isPublishable, type ContentReview } from "@/lib/content";
import { chunkReviewKey, effectiveReview } from "@/lib/content-reviews";
import { usePublishedReviews } from "@/lib/live-reviews";
import { formatDialNumber } from "@/lib/urgent-help";
import {
  answerQuestion,
  quickStarts,
  type AssistantReply,
  type Citation,
} from "@/lib/assistant-engine";
import { askAssistantServer, assistantServerStatus } from "@/lib/assistant.functions";
import { assistantTopic, trackImpact } from "@/lib/track-impact";

/** The sign-off item a cited section belongs to: its article, the nutrition guide or its document. */
function citationKey(c: { doc_id: string; chunk_id: string }) {
  return chunkReviewKey({ doc_id: c.doc_id, section_id: c.chunk_id.split("#")[1] ?? "" });
}
export const Route = createFileRoute("/app/assistant")({
  staticData: { sitemap: false },
  head: () =>
    seo(
      "Private health questions",
      "Ask health questions privately and get answers from cited, educational sources.",
    ),
  component: Assistant,
});

// The server tier is shown only when the deployment opts in and the server has a key.
const SERVER_TIER_ENABLED = import.meta.env["VITE_ASSISTANT_SERVER_RAG"] === "true";

function Assistant() {
  const text = useAppText();
  const { lang: uiLang } = useI18n();
  const { user } = useAppAuth();
  const askServer = useServerFn(askAssistantServer);
  const serverStatus = useServerFn(assistantServerStatus);
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [serverAvailable, setServerAvailable] = useState(false);
  const [useServer, setUseServer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fellBack, setFellBack] = useState(false);
  const answerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!SERVER_TIER_ENABLED || !user) {
      setServerAvailable(false);
      setUseServer(false);
      return;
    }
    let live = true;
    serverStatus()
      .then((s) => live && setServerAvailable(s.available))
      .catch(() => live && setServerAvailable(false));
    return () => {
      live = false;
    };
  }, [user, serverStatus]);

  const serverOn = serverAvailable && useServer;

  async function ask(q: string) {
    const trimmed = q.trim();
    if (!trimmed) return;
    setAsked(trimmed);
    setFellBack(false);
    // Layers 1–3A always run on the device first; crisis and refusal answers never wait for a server.
    const local = answerQuestion(trimmed, uiLang);
    if (!serverOn || local.kind === "crisis" || local.kind === "refusal") {
      setReply(local);
      trackImpact({
        event_type: "assistant_query_topic",
        topic: assistantTopic(local),
        language: local.lang,
      });
    } else {
      setBusy(true);
      try {
        const result = await askServer({ data: { question: trimmed, uiLang } });
        setReply(result.reply);
        trackImpact({
          event_type: "assistant_query_topic",
          topic: assistantTopic(result.reply),
          language: result.reply.lang,
        });
        setFellBack(result.served === "on_device" && result.reason !== "safety_layer");
      } catch {
        setReply(local);
        trackImpact({
          event_type: "assistant_query_topic",
          topic: assistantTopic(local),
          language: local.lang,
        });
        setFellBack(true);
      } finally {
        setBusy(false);
      }
    }
    requestAnimationFrame(() => answerRef.current?.focus());
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    void ask(question);
  }

  return (
    <>
      <PageTitle
        title={text("Private assistant", "Msaidizi binafsi")}
        sub={text(
          "Ask about periods, family planning, pregnancy, babies, child nutrition, wellbeing or safety. Answers come from cited health guidance and are educational only.",
          "Uliza kuhusu hedhi, uzazi wa mpango, ujauzito, watoto, lishe ya mtoto, afya ya akili au usalama. Majibu yanatoka kwenye miongozo ya afya yenye vyanzo na ni ya elimu tu.",
        )}
      />

      <PrivacyBadge serverOn={serverOn} />
      {serverAvailable && (
        <div className="mb-6 flex items-start justify-between gap-4 rounded-2xl border bg-card p-4">
          <div>
            <label htmlFor="server-answers" className="text-[15px] font-semibold">
              {text("Use server answers", "Tumia majibu ya seva")}
            </label>
            <p id="server-answers-note" className="mt-1 text-sm text-muted-foreground">
              {text(
                "Off by default. When on, questions that are not urgent are sent to the Sauti Salama server and to Anthropic's Claude, which writes an answer only from the same cited sources. Urgent and medicine questions are always answered on this device. Turns off when you leave this page.",
                "Imezimwa kwa kawaida. Ikiwashwa, maswali yasiyo ya dharura hutumwa kwenye seva ya Sauti Salama na kwa Claude ya Anthropic, inayoandika jibu kutoka kwenye vyanzo vilevile pekee. Maswali ya dharura na ya dawa hujibiwa kwenye kifaa hiki kila wakati. Huzimika ukiondoka kwenye ukurasa huu.",
              )}
            </p>
          </div>
          <Switch
            id="server-answers"
            aria-describedby="server-answers-note"
            checked={useServer}
            onCheckedChange={setUseServer}
            className="mt-1 shrink-0"
          />
        </div>
      )}

      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="assistant-question" className="block text-[15px] font-semibold">
          {text("Your question", "Swali lako")}
        </label>
        <Textarea
          id="assistant-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void ask(question);
          }}
          maxLength={500}
          rows={3}
          className="text-base"
          placeholder={text(
            "e.g. How often should my 9 month old eat?",
            "mf. Mtoto wa miezi 9 anapaswa kula mara ngapi?",
          )}
        />
        <Button type="submit" className="min-h-11" disabled={!question.trim() || busy}>
          {busy && <LoaderCircle className="animate-spin" aria-hidden />}
          {text("Ask privately", "Uliza kwa faragha")}
        </Button>
      </form>

      <section aria-labelledby="quick-start" className="mt-6">
        <h2 id="quick-start" className="text-[15px] font-semibold">
          {text("Or start with a topic", "Au anza na mada")}
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {quickStarts.map((q) => (
            <li key={q.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const value = q.question[uiLang];
                  setQuestion(value);
                  void ask(value);
                }}
                className="min-h-11 rounded-full border bg-card px-4 text-sm font-semibold text-plum transition-colors hover:bg-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 dark:text-foreground"
              >
                {q.label[uiLang]}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div ref={answerRef} tabIndex={-1} aria-live="polite" className="mt-8 outline-none">
        {busy && (
          <p className="flex items-center gap-2 text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden />
            {text("Finding an answer in the sources…", "Natafuta jibu kwenye vyanzo…")}
          </p>
        )}
        {!busy && reply && (
          <>
            <p className="mb-3 text-sm text-muted-foreground">
              <span className="font-semibold">{text("You asked:", "Uliuliza:")}</span> {asked}
            </p>
            {fellBack && (
              <p className="mb-3 text-sm text-muted-foreground">
                {text(
                  "Server answers were not available for this question, so this answer was made on your device.",
                  "Majibu ya seva hayakupatikana kwa swali hili, kwa hiyo jibu hili limetengenezwa kwenye kifaa chako.",
                )}
              </p>
            )}
            <ReplyView reply={reply} />
          </>
        )}
      </div>

      <p className="mt-8 text-xs text-muted-foreground">
        {text(
          "Always consult a qualified health worker for decisions about your health. In an emergency, go to the nearest facility or call 112.",
          "Daima wasiliana na mhudumu wa afya aliyehitimu kwa maamuzi kuhusu afya yako. Katika dharura, nenda kituo kilicho karibu au piga 112.",
        )}
      </p>
    </>
  );
}

function PrivacyBadge({ serverOn }: { serverOn: boolean }) {
  const text = useAppText();
  return (
    <p
      className={`mb-4 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${serverOn ? "bg-peach text-secondary-ink" : "bg-mint text-plum dark:text-foreground"}`}
    >
      {serverOn ? (
        <Server className="size-4" aria-hidden />
      ) : (
        <Lock className="size-4" aria-hidden />
      )}
      {serverOn
        ? text(
            "Server answers on · non-urgent questions are sent to answer",
            "Majibu ya seva yamewashwa · maswali yasiyo ya dharura hutumwa",
          )
        : text(
            "On-device only · nothing sent to a server",
            "Kwenye kifaa tu · hakuna kinachotumwa kwenye seva",
          )}
    </p>
  );
}

const tr = (lang: Lang, en: string, sw: string) => (lang === "sw" ? sw : en);

function ReplyView({ reply }: { reply: AssistantReply }) {
  const liveReviews = usePublishedReviews();
  const { lang } = reply;
  if (reply.kind === "crisis") {
    return (
      <div
        lang={lang}
        role="alert"
        className="rounded-2xl border-2 border-destructive bg-destructive/5 p-5"
      >
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-foreground">
          <AlertTriangle className="size-5 shrink-0 text-destructive" aria-hidden />
          {tr(lang, "This may be urgent", "Hili linaweza kuwa la dharura")}
        </h2>
        <p className="mt-3 text-base">{reply.message}</p>
        {reply.action && <p className="mt-3 text-base font-semibold">{reply.action}</p>}
        {reply.signs.length > 0 && (
          <>
            <h3 className="mt-4 text-[15px] font-semibold">
              {tr(lang, "Go now if you notice:", "Nenda sasa ukiona:")}
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-base">
              {reply.signs.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </>
        )}
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {reply.lines.map((line) => (
            <li key={line.id} className="rounded-xl bg-card p-3">
              <p className="font-semibold">{line.name}</p>
              <p className="text-sm text-muted-foreground">{line.detail}</p>
              {line.number ? (
                <Button
                  asChild
                  className="mt-2 min-h-11"
                  variant={line.id === "emergency" ? "default" : "outline"}
                >
                  <a href={`tel:${line.number}`}>
                    <Phone aria-hidden />
                    {tr(lang, "Call", "Piga")} {formatDialNumber(line.number)}
                  </a>
                </Button>
              ) : (
                line.note && <p className="mt-2 text-sm">{line.note}</p>
              )}
            </li>
          ))}
        </ul>
        {reply.quickExit && (
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <QuickExit />
            <span>
              {tr(
                lang,
                "Quick exit leaves this app at once and locks your private records.",
                "Ondoka haraka hufunga programu mara moja na kufunga kumbukumbu zako binafsi.",
              )}
            </span>
          </div>
        )}
        <ActionLinks links={reply.links} />
      </div>
    );
  }
  if (reply.kind === "refusal") {
    return (
      <div lang={lang} className="rounded-2xl border bg-card p-5">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <ShieldAlert className="size-5 shrink-0 text-secondary-ink" aria-hidden />
          {reply.reason === "medication"
            ? tr(lang, "Medicines need a health worker", "Dawa zinahitaji mhudumu wa afya")
            : tr(lang, "A diagnosis needs a health worker", "Utambuzi unahitaji mhudumu wa afya")}
        </h2>
        <p className="mt-3 text-base">{reply.message}</p>
        <ActionLinks links={reply.links} />
      </div>
    );
  }
  if (reply.kind === "uncertain") {
    return (
      <div lang={lang} className="rounded-2xl border bg-card p-5">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <HelpCircle className="size-5 shrink-0 text-secondary-ink" aria-hidden />
          {tr(lang, "I'm not sure", "Sina uhakika")}
        </h2>
        <p className="mt-3 text-base">{reply.message}</p>
        <ActionLinks links={reply.links} />
      </div>
    );
  }
  const reviewOf = (c: Citation) => effectiveReview(c.review, citationKey(c), liveReviews);
  const leastReviewed =
    reply.citations.find((c) => !isPublishable(reviewOf(c))) ?? reply.citations[0];
  return (
    <article lang={lang} className="rounded-2xl border bg-card p-5">
      {leastReviewed && (
        <ReviewNotice review={reviewOf(leastReviewed)} variant="banner" className="mb-4" />
      )}
      <div className="space-y-4">
        {reply.sections.map((s, i) => (
          <div key={i}>
            {s.title && <h2 className="text-lg font-extrabold">{s.title}</h2>}
            <p className="mt-1 text-base">
              {s.body}{" "}
              {s.cites.map((n) => (
                <a
                  key={n}
                  href={`#source-${n}`}
                  className="ml-0.5 align-super text-xs font-semibold text-plum underline underline-offset-2 dark:text-foreground"
                  aria-label={tr(lang, `Source ${n}`, `Chanzo ${n}`)}
                >
                  [{n}]
                </a>
              ))}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{reply.disclaimer}</p>
      <Sources citations={reply.citations} lang={lang} mode={reply.mode} reviewOf={reviewOf} />
      <ActionLinks links={reply.links} />
    </article>
  );
}

function Sources({
  citations,
  lang,
  mode,
  reviewOf,
}: {
  citations: Citation[];
  lang: Lang;
  mode: "on_device" | "server";
  reviewOf: (c: Citation) => ContentReview;
}) {
  return (
    <section className="mt-5 border-t pt-4">
      <h3 className="flex items-center gap-2 text-[15px] font-semibold">
        <BookOpen className="size-4" aria-hidden />
        {tr(lang, "Sources", "Vyanzo")}
        <span className="text-xs font-normal text-muted-foreground">
          {mode === "server"
            ? tr(
                lang,
                "· written by Claude from these sources",
                "· imeandikwa na Claude kutoka vyanzo hivi",
              )
            : tr(lang, "· answered on this device", "· imejibiwa kwenye kifaa hiki")}
        </span>
      </h3>
      <ol className="mt-2 space-y-2">
        {citations.map((c) => (
          <li key={c.chunk_id} id={`source-${c.n}`} className="text-sm">
            <span className="font-semibold">
              [{c.n}] {c.title}
            </span>{" "}
            <span className="text-muted-foreground">({c.doc_id})</span>
            <p className="text-xs text-muted-foreground">
              {c.source_citation} ·{" "}
              {isPublishable(reviewOf(c))
                ? tr(lang, "Clinically reviewed", "Imekaguliwa kitabibu")
                : tr(
                    lang,
                    "Draft: not yet clinically reviewed",
                    "Rasimu: bado haijakaguliwa kitabibu",
                  )}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ActionLinks({ links }: { links: AssistantReply["links"] }) {
  if (links.length === 0) return null;
  return (
    <ul className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      {links.map((l) => (
        <li key={l.to}>
          <Button asChild variant="outline" className="min-h-11 w-full sm:w-auto">
            <Link to={l.to}>
              {l.label}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}
