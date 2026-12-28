import { useMemo, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "@/components/app/AppShell";
import { StaffGate } from "@/components/app/StaffGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppText } from "@/lib/app-copy";
import { isPublishable, type ContentReview, type ReviewStatus } from "@/lib/content";
import {
  defaultNextReviewDate,
  effectiveReview,
  reviewKey,
  type ContentType,
} from "@/lib/content-reviews";
import { useI18n } from "@/lib/i18n";
import { PUBLISHED_REVIEWS_KEY, usePublishedReviews } from "@/lib/live-reviews";
import { facilitiesRepo } from "@/lib/repositories";
import {
  buildReviewQueue,
  filterQueue,
  type QueueFilter,
  type QueueItem,
} from "@/lib/review-queue";
import { recordReview, reviewHistory } from "@/lib/reviews.functions";
import { appSeo as seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/admin-review")({
  staticData: { sitemap: false },
  head: () => seo("Clinical review", "Sign-off queue for clinicians and the editorial team."),
  component: () => (
    <StaffGate allow={(r) => r.admin || r.clinician}>{() => <ReviewQueuePage />}</StaffGate>
  ),
});

const statusCopy: Record<ReviewStatus, { en: string; sw: string }> = {
  draft: { en: "Draft", sw: "Rasimu" },
  in_review: { en: "In review", sw: "Inakaguliwa" },
  approved: { en: "Approved", sw: "Imeidhinishwa" },
};

function StatusBadge({ review }: { review: ContentReview }) {
  const text = useAppText();
  const live = isPublishable(review);
  const label = live
    ? text("Approved", "Imeidhinishwa")
    : review.review_status === "approved"
      ? text("Approval incomplete or expired", "Idhini haijakamilika au imeisha muda")
      : text(statusCopy[review.review_status].en, statusCopy[review.review_status].sw);
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
        live
          ? "bg-mint text-foreground"
          : review.review_status === "in_review"
            ? "bg-lavender text-foreground"
            : "bg-peach text-foreground",
      )}
    >
      {label}
    </span>
  );
}

function ReviewQueuePage() {
  const text = useAppText();
  const { lang } = useI18n();
  const reviews = usePublishedReviews();
  const [filter, setFilter] = useState<QueueFilter>("needs_review");
  const [type, setType] = useState<ContentType | "all">("all");
  const [selected, setSelected] = useState<string | null>(null);

  const facilities = useQuery({
    queryKey: ["admin-review-facilities"],
    queryFn: () => facilitiesRepo.listAll(),
    retry: false,
  });
  const queue = useMemo(() => buildReviewQueue(facilities.data ?? []), [facilities.data]);
  const visible = filterQueue(queue, filter, reviews).filter(
    (i) => type === "all" || i.key.type === type,
  );
  const current = queue.find((i) => reviewKey(i.key) === selected);

  if (current) {
    return (
      <ReviewDetail
        item={current}
        review={effectiveReview(current.codeReview, current.key, reviews)}
        onBack={() => setSelected(null)}
      />
    );
  }

  const filters: [QueueFilter, string][] = [
    ["needs_review", text("Needs review", "Inahitaji ukaguzi")],
    ["approved", text("Approved", "Imeidhinishwa")],
    ["all", text("All", "Zote")],
  ];
  const types: [ContentType | "all", string][] = [
    ["all", text("Everything", "Kila kitu")],
    ["article", text("Articles", "Makala")],
    ["knowledge", text("Knowledge base", "Hazina ya maarifa")],
    ["nutrition", text("Nutrition", "Lishe")],
    ["facility", text("Facilities", "Vituo")],
  ];

  return (
    <div className="max-w-3xl">
      <PageTitle
        title={text("Clinical review", "Ukaguzi wa kitabibu")}
        sub={text(
          "Read each item in English and Kiswahili, then record your decision. An approval shows as clinically reviewed across the app straight away.",
          "Soma kila kipengele kwa Kiingereza na Kiswahili, kisha rekodi uamuzi wako. Idhini inaonekana kama imekaguliwa kitabibu kwenye programu mara moja.",
        )}
      />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label={text("Show", "Onyesha")}>
        {filters.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
            className={cn(
              "min-h-11 rounded-full border px-4 text-[15px] font-semibold",
              filter === value ? "border-primary bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <label className="mb-6 block max-w-xs text-sm font-semibold">
        {text("Type", "Aina")}
        <select
          value={type}
          onChange={(e) => setType(e.target.value as ContentType | "all")}
          className="mt-1.5 block h-11 w-full rounded-md border bg-background px-3 text-base"
        >
          {types.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>

      {facilities.isError && (
        <p className="mb-4 text-sm text-muted-foreground">
          {text(
            "Facilities could not be loaded; the other items are listed.",
            "Vituo havikuweza kupakiwa; vipengele vingine vimeorodheshwa.",
          )}
        </p>
      )}
      <p className="mb-3 text-sm text-muted-foreground" role="status">
        {text(`${visible.length} items`, `Vipengele ${visible.length}`)}
      </p>
      {visible.length === 0 ? (
        <p className="rounded-2xl border bg-card p-5 text-base">
          {text("Nothing here.", "Hakuna kitu hapa.")}
        </p>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {visible.map((item) => (
            <li key={reviewKey(item.key)}>
              <button
                type="button"
                onClick={() => setSelected(reviewKey(item.key))}
                className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/60"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-snug">{item.title[lang]}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
                    {item.kind[lang]}{" "}
                    <StatusBadge review={effectiveReview(item.codeReview, item.key, reviews)} />
                  </span>
                </span>
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewDetail({
  item,
  review,
  onBack,
}: {
  item: QueueItem;
  review: ContentReview;
  onBack: () => void;
}) {
  const text = useAppText();
  const { lang } = useI18n();
  const queryClient = useQueryClient();
  const save = useServerFn(recordReview);
  const readHistory = useServerFn(reviewHistory);
  const history = useQuery({
    queryKey: ["review-history", item.key.type, item.key.id],
    queryFn: () => readHistory({ data: { content_type: item.key.type, content_id: item.key.id } }),
  });

  const [status, setStatus] = useState<ReviewStatus | "">("");
  const [name, setName] = useState(review.reviewer_name ?? "");
  const [license, setLicense] = useState("");
  const [citation, setCitation] = useState(review.source_citation ?? item.source_citation);
  const [notes, setNotes] = useState("");
  const [nextDate, setNextDate] = useState(defaultNextReviewDate());
  const [error, setError] = useState("");

  const submit = useMutation({
    mutationFn: () =>
      save({
        data: {
          content_type: item.key.type,
          content_id: item.key.id,
          review_status: status as ReviewStatus,
          reviewer_name: name,
          reviewer_license: license,
          source_citation: citation,
          review_notes: notes || undefined,
          next_review_date: status === "approved" ? nextDate : undefined,
        },
      }),
    onSuccess: (res) => {
      void queryClient.invalidateQueries({ queryKey: PUBLISHED_REVIEWS_KEY });
      void queryClient.invalidateQueries({
        queryKey: ["review-history", item.key.type, item.key.id],
      });
      if (item.key.type === "facility") {
        void queryClient.invalidateQueries({ queryKey: ["admin-review-facilities"] });
        void queryClient.invalidateQueries({ queryKey: ["facilities"] });
      }
      setNotes("");
      setStatus("");
      toast.success(text("Decision recorded.", "Uamuzi umerekodiwa."));
      if (item.key.type === "facility" && status === "approved" && !res.facilityVerified) {
        toast(
          text(
            "An admin still needs to mark this facility verified.",
            "Msimamizi bado anahitaji kuthibitisha kituo hiki.",
          ),
        );
      }
    },
    onError: (e) =>
      setError(
        e instanceof Error
          ? e.message
          : text("The decision was not saved.", "Uamuzi haukuhifadhiwa."),
      ),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!status) return setError(text("Choose a decision.", "Chagua uamuzi."));
    if (name.trim().length < 2 || license.trim().length < 2 || citation.trim().length < 2)
      return setError(
        text("Fill in your name, licence and the source.", "Jaza jina lako, leseni na chanzo."),
      );
    submit.mutate();
  }

  const statuses: [ReviewStatus, string, string][] = [
    [
      "approved",
      text("Approve", "Idhinisha"),
      text(
        "Accurate and safe to show as clinically reviewed.",
        "Sahihi na salama kuonyeshwa kama imekaguliwa kitabibu.",
      ),
    ],
    [
      "in_review",
      text("In review", "Inakaguliwa"),
      text(
        "Started; changes or a second opinion needed.",
        "Imeanza; inahitaji mabadiliko au maoni ya pili.",
      ),
    ],
    [
      "draft",
      text("Back to draft", "Rudisha rasimu"),
      text(
        "Not ready. It shows as pilot content.",
        "Haijawa tayari. Inaonyeshwa kama maudhui ya majaribio.",
      ),
    ],
  ];

  return (
    <div className="max-w-5xl">
      <Button variant="ghost" className="mb-4 min-h-11 gap-2 px-2" onClick={onBack}>
        <ArrowLeft className="size-4" aria-hidden />
        {text("Back to the queue", "Rudi kwenye orodha")}
      </Button>
      <p className="text-sm font-semibold text-muted-foreground">{item.kind[lang]}</p>
      <h1 className="mt-1 font-display text-3xl font-extrabold text-plum dark:text-foreground">
        {item.title[lang]}
      </h1>
      <div className="mt-3">
        <StatusBadge review={review} />
        {isPublishable(review) && (
          <p className="mt-2 text-sm text-muted-foreground">
            {review.reviewer_name} ({review.reviewer_license}), {review.reviewed_at}
            {review.next_review_date
              ? ` · ${text("next review", "ukaguzi ujao")} ${review.next_review_date}`
              : ""}
          </p>
        )}
      </div>

      <section aria-label={text("Content", "Maudhui")} className="mt-8">
        <div className="hidden grid-cols-2 gap-6 border-b pb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground md:grid">
          <span>English</span>
          <span>Kiswahili</span>
        </div>
        <div className="divide-y">
          {item.sections.map((s, i) => (
            <div key={i} className="grid gap-4 py-5 md:grid-cols-2 md:gap-6">
              {(["en", "sw"] as const).map((l) => (
                <div key={l} lang={l}>
                  <p className="mb-1 text-xs font-bold uppercase tracking-wide text-muted-foreground md:hidden">
                    {l === "en" ? "English" : "Kiswahili"}
                  </p>
                  {s.title && <h2 className="text-base font-bold">{s.title[l]}</h2>}
                  <p className="mt-1 whitespace-pre-line text-base leading-relaxed">{s.body[l]}</p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <form
        onSubmit={onSubmit}
        className="mt-10 max-w-2xl rounded-2xl border bg-card p-5"
        noValidate
      >
        <h2 className="text-xl font-extrabold">
          {text("Record your decision", "Rekodi uamuzi wako")}
        </h2>
        <fieldset className="mt-4">
          <legend className="text-[15px] font-semibold">{text("Decision", "Uamuzi")}</legend>
          <div className="mt-2 grid gap-2">
            {statuses.map(([value, label, hint]) => (
              <label
                key={value}
                className={cn(
                  "flex min-h-11 cursor-pointer gap-3 rounded-xl border p-3",
                  status === value && "border-primary bg-lavender/40",
                )}
              >
                <input
                  type="radio"
                  name="decision"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  className="mt-1 size-4 accent-primary"
                />
                <span>
                  <span className="block text-base font-semibold">{label}</span>
                  <span className="block text-sm text-muted-foreground">{hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-[15px] font-semibold">
            {text("Your full name", "Jina lako kamili")}
            <Input
              className="mt-1.5"
              required
              maxLength={120}
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="block text-[15px] font-semibold">
            {text("Licence or registration", "Leseni au usajili")}
            <Input
              className="mt-1.5"
              required
              maxLength={120}
              placeholder={text("e.g. MCT reg. 12345, TFNC", "mf. MCT reg. 12345, TFNC")}
              value={license}
              onChange={(e) => setLicense(e.target.value)}
            />
          </label>
        </div>
        <label className="mt-4 block text-[15px] font-semibold">
          {text("Source the content follows", "Chanzo kinachofuatwa")}
          <Textarea
            className="mt-1.5"
            required
            maxLength={1000}
            rows={2}
            value={citation}
            onChange={(e) => setCitation(e.target.value)}
          />
        </label>
        <label className="mt-4 block text-[15px] font-semibold">
          {text(
            "Notes for the team (optional, not shown publicly)",
            "Maelezo kwa timu (si lazima, hayaonyeshwi hadharani)",
          )}
          <Textarea
            className="mt-1.5"
            maxLength={4000}
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
        {status === "approved" && (
          <label className="mt-4 block max-w-xs text-[15px] font-semibold">
            {text("Next review by", "Ukaguzi ujao kabla ya")}
            <Input
              className="mt-1.5"
              type="date"
              required
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
            />
          </label>
        )}
        {error && (
          <p role="alert" className="mt-4 text-[15px] font-semibold text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="mt-5 min-h-11" disabled={submit.isPending}>
          {submit.isPending
            ? text("Saving…", "Inahifadhi…")
            : text("Record decision", "Rekodi uamuzi")}
        </Button>
        <p className="mt-3 text-sm text-muted-foreground">
          {text(
            "Decisions are kept as a permanent record. To change one, record a new decision.",
            "Maamuzi huhifadhiwa kama kumbukumbu ya kudumu. Kubadilisha, rekodi uamuzi mpya.",
          )}
        </p>
      </form>

      <section className="mt-10 max-w-2xl">
        <h2 className="text-xl font-extrabold">{text("History", "Historia")}</h2>
        {history.isLoading ? (
          <p className="mt-2 text-muted-foreground">{text("Loading…", "Inapakia…")}</p>
        ) : !history.data || history.data.length === 0 ? (
          <p className="mt-2 text-muted-foreground">
            {text("No decisions recorded yet.", "Bado hakuna uamuzi uliorekodiwa.")}
          </p>
        ) : (
          <ol className="mt-3 space-y-3">
            {history.data.map((h) => (
              <li key={h.id} className="rounded-xl border p-3 text-sm">
                <p className="text-base font-semibold">
                  {text(
                    statusCopy[h.review_status as ReviewStatus]?.en ?? h.review_status,
                    statusCopy[h.review_status as ReviewStatus]?.sw ?? h.review_status,
                  )}{" "}
                  · {h.reviewed_at}
                </p>
                <p className="text-muted-foreground">
                  {h.reviewer_name} ({h.reviewer_license})
                </p>
                <p className="text-muted-foreground">{h.source_citation}</p>
                {h.review_notes && <p className="mt-1 whitespace-pre-line">{h.review_notes}</p>}
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
