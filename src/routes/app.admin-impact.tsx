import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download } from "lucide-react";
import { PageTitle } from "@/components/app/AppShell";
import { StaffGate } from "@/components/app/StaffGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppText } from "@/lib/app-copy";
import {
  impactCsv,
  impactJson,
  totalsBy,
  SUPPRESS_BELOW,
  type ImpactEventType,
  type ImpactRow,
} from "@/lib/impact";
import { impactSummary } from "@/lib/impact.functions";
import { appSeo as seo } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/admin-impact")({
  staticData: { sitemap: false },
  head: () => seo("Impact report", "Anonymous usage counts for partner and Ministry reporting."),
  component: () => <StaffGate allow={(r) => r.admin}>{() => <ImpactPage />}</StaffGate>,
});

const eventCopy: Record<ImpactEventType, { en: string; sw: string }> = {
  learn_view: { en: "Articles read", sw: "Makala zilizosomwa" },
  nutrition_plan_generated: { en: "Meal plans made", sw: "Mipango ya chakula" },
  assistant_query_topic: { en: "Assistant questions", sw: "Maswali kwa msaidizi" },
  urgent_help_opened: { en: "Urgent help opened", sw: "Msaada wa dharura ulifunguliwa" },
  facility_viewed: { en: "Facilities viewed", sw: "Vituo vilivyotazamwa" },
  referral_note_created: { en: "Referral notes", sw: "Madokezo ya rufaa" },
};
const regionCopy: Record<string, { en: string; sw: string }> = {
  dar_coastal: { en: "Dar es Salaam and coast", sw: "Dar es Salaam na pwani" },
  lake: { en: "Lake zone", sw: "Kanda ya Ziwa" },
  northern: { en: "Northern zone", sw: "Kanda ya Kaskazini" },
  southern: { en: "Southern highlands", sw: "Nyanda za Juu Kusini" },
  central: { en: "Central zone", sw: "Kanda ya Kati" },
  unspecified: { en: "Not known", sw: "Haijulikani" },
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return iso(d);
}

function download(name: string, type: string, body: string) {
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ImpactPage() {
  const text = useAppText();
  const read = useServerFn(impactSummary);
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(iso(new Date()));
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to;

  const report = useQuery({
    queryKey: ["impact", from, to],
    enabled: valid,
    queryFn: () => read({ data: { from, to } }),
  });
  const rows: ImpactRow[] = report.data ?? [];
  const total = rows.reduce((n, r) => n + r.events, 0);
  const byEvent = totalsBy(rows, "event_type");
  const presets: [number, string][] = [
    [7, text("7 days", "Siku 7")],
    [30, text("30 days", "Siku 30")],
    [90, text("90 days", "Siku 90")],
  ];

  return (
    <div className="max-w-4xl">
      <PageTitle
        title={text("Impact report", "Ripoti ya matokeo")}
        sub={text(
          "Anonymous counts for partners and the Ministry. No user ids, IP addresses or typed text are collected.",
          "Hesabu zisizo na utambulisho kwa wadau na Wizara. Hakuna vitambulisho, anwani za IP wala maandishi yanayokusanywa.",
        )}
      />

      <div className="mb-8 flex flex-wrap items-end gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label={text("Period", "Kipindi")}>
          {presets.map(([n, label]) => {
            const active = from === daysAgo(n - 1) && to === iso(new Date());
            return (
              <button
                key={n}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setFrom(daysAgo(n - 1));
                  setTo(iso(new Date()));
                }}
                className={cn(
                  "min-h-11 rounded-full border px-4 text-[15px] font-semibold",
                  active ? "border-primary bg-primary text-primary-foreground" : "bg-card",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        <label className="text-sm font-semibold">
          {text("From", "Kuanzia")}
          <Input
            type="date"
            className="mt-1.5 w-44"
            value={from}
            max={to}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label className="text-sm font-semibold">
          {text("To", "Hadi")}
          <Input
            type="date"
            className="mt-1.5 w-44"
            value={to}
            min={from}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
      </div>

      {!valid ? (
        <p role="alert" className="text-[15px] font-semibold text-destructive">
          {text(
            "Choose a start date on or before the end date.",
            "Chagua tarehe ya kuanza iliyo kabla ya tarehe ya mwisho.",
          )}
        </p>
      ) : report.isLoading ? (
        <p role="status" className="text-muted-foreground">
          {text("Loading…", "Inapakia…")}
        </p>
      ) : report.isError ? (
        <p role="alert" className="text-[15px] font-semibold text-destructive">
          {report.error instanceof Error
            ? report.error.message
            : text("Could not load the report.", "Ripoti haikupakiwa.")}
        </p>
      ) : (
        <>
          <section aria-label={text("Totals", "Jumla")}>
            <p className="text-base">
              <span className="text-4xl font-extrabold text-plum dark:text-foreground">
                {total.toLocaleString()}
              </span>{" "}
              {text("events in this period", "matukio katika kipindi hiki")}
            </p>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(Object.keys(eventCopy) as ImpactEventType[]).map((k) => (
                <li key={k} className="rounded-2xl border bg-card p-4">
                  <p className="text-[15px] font-semibold text-muted-foreground">
                    {text(eventCopy[k].en, eventCopy[k].sw)}
                  </p>
                  <p className="mt-1 text-3xl font-extrabold">
                    {(byEvent.get(k) ?? 0).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-10 grid gap-8 md:grid-cols-2">
            <Breakdown
              title={text("By region", "Kwa kanda")}
              totals={totalsBy(rows, "region")}
              label={(k) => text(regionCopy[k]?.en ?? k, regionCopy[k]?.sw ?? k)}
            />
            <Breakdown
              title={text("By language", "Kwa lugha")}
              totals={totalsBy(rows, "language")}
              label={(k) => (k === "sw" ? "Kiswahili" : k === "en" ? "English" : k)}
            />
            <Breakdown
              title={text("Top topics", "Mada kuu")}
              totals={
                new Map(
                  [...totalsBy(rows, "topic")].filter(([k]) => k !== "unspecified").slice(0, 8),
                )
              }
              label={(k) => k.replace(/_/g, " ")}
            />
          </div>

          <section className="mt-10 rounded-2xl border bg-card p-5">
            <h2 className="text-xl font-extrabold">
              {text("Export for partners", "Hamisha kwa wadau")}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {text(
                `Daily rows by event, topic, region and language. Counts below ${SUPPRESS_BELOW} are shown as "<5" so small groups cannot be singled out.`,
                `Safu za kila siku kwa tukio, mada, kanda na lugha. Hesabu chini ya ${SUPPRESS_BELOW} zinaonyeshwa kama "<5" ili makundi madogo yasitambulike.`,
              )}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button
                className="min-h-11"
                disabled={rows.length === 0}
                onClick={() =>
                  download(`sauti-salama-impact-${from}-to-${to}.csv`, "text/csv", impactCsv(rows))
                }
              >
                <Download aria-hidden /> CSV
              </Button>
              <Button
                variant="outline"
                className="min-h-11"
                disabled={rows.length === 0}
                onClick={() =>
                  download(
                    `sauti-salama-impact-${from}-to-${to}.json`,
                    "application/json",
                    JSON.stringify(impactJson(rows, { from, to }), null, 2),
                  )
                }
              >
                <Download aria-hidden /> JSON
              </Button>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Breakdown({
  title,
  totals,
  label,
}: {
  title: string;
  totals: Map<string, number>;
  label: (key: string) => string;
}) {
  const text = useAppText();
  const max = Math.max(1, ...totals.values());
  return (
    <section>
      <h2 className="text-lg font-extrabold">{title}</h2>
      {totals.size === 0 ? (
        <p className="mt-2 text-muted-foreground">{text("No data yet.", "Bado hakuna data.")}</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {[...totals].map(([k, n]) => (
            <li key={k}>
              <div className="flex justify-between gap-3 text-[15px]">
                <span>{label(k)}</span>
                <span className="font-semibold tabular-nums">{n.toLocaleString()}</span>
              </div>
              <div className="mt-1 h-2 rounded-full bg-muted" aria-hidden>
                <div
                  className="h-2 rounded-full bg-primary"
                  style={{ width: `${Math.max(2, (n / max) * 100)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
