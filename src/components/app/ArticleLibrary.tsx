import { useId, useMemo, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { articles, isPublishable, type Article } from "@/lib/content";
import { ReviewNotice } from "@/components/ReviewNotice";
import { effectiveReview } from "@/lib/content-reviews";
import { usePublishedReviews } from "@/lib/live-reviews";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import cycle from "@/assets/sauti-icons/feature-cycle.svg";
import reproductive from "@/assets/sauti-icons/feature-reproductive.svg";
import pregnancy from "@/assets/sauti-icons/feature-pregnancy.svg";
import child from "@/assets/sauti-icons/feature-child.svg";
import nutrition from "@/assets/sauti-icons/feature-nutrition.svg";
import { trackImpact } from "@/lib/track-impact";

type Topic = Article["topic"];

// Figma P05 "Learn and browse": search, topic chips, compact rows with icon tiles.
const topics: { id: Topic; en: string; sw: string; icon: string; bg: string }[] = [
  { id: "menstrual", en: "Menstrual", sw: "Hedhi", icon: cycle, bg: "bg-lavender" },
  {
    id: "reproductive",
    en: "Family planning",
    sw: "Uzazi wa mpango",
    icon: reproductive,
    bg: "bg-pink",
  },
  { id: "maternal", en: "Maternal", sw: "Uzazi", icon: pregnancy, bg: "bg-cream" },
  { id: "child", en: "Child health", sw: "Afya ya mtoto", icon: child, bg: "bg-mint" },
  { id: "nutrition", en: "Nutrition", sw: "Lishe", icon: nutrition, bg: "bg-leaf" },
];

const minutes = (a: Article) =>
  Math.max(1, Math.round(a.body.en.join(" ").split(/\s+/).length / 200));

export function ArticleLibrary() {
  const { lang, t } = useI18n();
  const text = (en: string, sw: string) => (lang === "sw" ? sw : en);
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | "all">("all");
  const liveReviews = usePublishedReviews();
  const [open, setOpen] = useState<string | null>(null);
  const searchId = useId();

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter(
      (a) =>
        (topic === "all" || a.topic === topic) &&
        (!q ||
          [a.title[lang], a.summary[lang], ...a.body[lang]].join(" ").toLowerCase().includes(q)),
    );
  }, [query, topic, lang]);
  const present = topics.filter((tp) => articles.some((a) => a.topic === tp.id));
  const chips = [{ id: "all" as const, en: "All", sw: "Zote" }, ...present];

  return (
    <section aria-label={text("Health articles", "Makala za afya")}>
      <label htmlFor={searchId} className="sr-only">
        {text("Search health topics", "Tafuta mada za afya")}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary"
          aria-hidden
        />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={text("Search reproductive health topics", "Tafuta mada za afya ya uzazi")}
          className="h-[52px] w-full rounded-[14px] border-0 bg-lavender/70 pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        />
      </div>

      <div
        className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
        role="group"
        aria-label={text("Filter by topic", "Chuja kwa mada")}
      >
        {chips.map((c) => {
          const on = topic === c.id;
          return (
            <button
              key={c.id}
              type="button"
              aria-pressed={on}
              onClick={() => setTopic(c.id)}
              className={cn(
                "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                on
                  ? "bg-primary text-primary-foreground"
                  : "bg-lavender text-primary hover:bg-accent dark:text-foreground",
              )}
            >
              {on && <Check className="size-4" aria-hidden />}
              {text(c.en, c.sw)}
            </button>
          );
        })}
      </div>

      <p role="status" className="sr-only">
        {text(`${shown.length} articles`, `Makala ${shown.length}`)}
      </p>
      {shown.length === 0 ? (
        <div className="mt-6 rounded-[18px] border bg-card p-6 text-center">
          <p className="font-bold text-plum dark:text-foreground">
            {text("No articles match", "Hakuna makala zinazolingana")}
          </p>
          <p className="mt-1 text-[15px] text-muted-foreground">
            {text("Try another word or topic.", "Jaribu neno au mada nyingine.")}
          </p>
        </div>
      ) : (
        <ul className="mt-5 grid gap-3 md:grid-cols-2 md:items-start">
          {shown.map((a) => {
            const tp = topics.find((x) => x.id === a.topic)!;
            const isOpen = open === a.slug;
            const bodyId = `article-${a.slug}`;
            return (
              <li key={a.slug} className="rounded-[18px] border bg-card">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => {
                    if (!isOpen) trackImpact({ event_type: "learn_view", topic: a.topic, language: lang });
                    setOpen(isOpen ? null : a.slug);
                  }}
                  className="flex w-full items-center gap-3.5 rounded-[18px] p-3.5 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
                >
                  <span
                    className={cn(
                      "grid size-[46px] shrink-0 place-items-center rounded-[13px]",
                      tp.bg,
                    )}
                  >
                    <img src={tp.icon} alt="" width={36} height={36} className="size-9" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-base font-bold leading-snug text-plum dark:text-foreground">
                      {a.title[lang]}
                    </span>
                    <span className="mt-1 block text-[13px] text-muted-foreground">
                      {text(`${minutes(a)} min`, `Dakika ${minutes(a)}`)} ·{" "}
                      {isPublishable(effectiveReview(a.review, { type: "article", id: a.slug }, liveReviews))
                        ? text("Clinically reviewed", "Imekaguliwa kitabibu")
                        : t("review_pending")}
                    </span>
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-5 shrink-0 text-muted-foreground transition-transform",
                      isOpen && "rotate-180",
                    )}
                    aria-hidden
                  />
                </button>
                <div id={bodyId} hidden={!isOpen} className="px-4 pb-5 md:px-5">
                  <ReviewNotice review={a.review} contentKey={{ type: "article", id: a.slug }} variant="banner" className="mb-3" />
                  <p className="text-[15px] font-semibold text-foreground">{a.summary[lang]}</p>
                  <div className="mt-3 space-y-3 text-base leading-relaxed">
                    {a.body[lang].map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
