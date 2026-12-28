import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { isPublishable } from "@/lib/content";
import { NUTRITION_DATASET_ID, type ContentKey } from "@/lib/content-reviews";
import { useEffectiveReview } from "@/lib/live-reviews";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Copy, LoaderCircle, Printer, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReviewNotice } from "@/components/ReviewNotice";
import { useAppText } from "@/lib/app-copy";
import { useI18n } from "@/lib/i18n";
import { readDeviceNutrition, writeDeviceNutrition } from "@/lib/device-vault";
import { readNutrition, saveNutrition } from "@/lib/nutrition.functions";
import {
  ageInMonths,
  nutritionIntakeSchema,
  timetableColumns,
  weekStart,
  type NutritionIntake,
  type SavedNutrition,
} from "@/lib/nutrition-model";
import {
  allergenCopy,
  allergens,
  bandRules,
  budgetCopy,
  budgetTiers,
  dayCopy,
  foodGroupCopy,
  foodGroups,
  foods,
  nutritionReview,
  pantryOptions,
  redFlagCopy,
  redFlags,
  regionCopy,
  regions,
  shopCategoryCopy,
  slotCopy,
  type Allergen,
  type Copy as Words,
  type FoodKey,
  type RedFlag,
} from "@/lib/nutrition-data";
import { planNutrition, type NutritionResult } from "@/lib/nutrition-engine";
import { useAppAuth } from "./AuthProvider";
import { useVault } from "./VaultProvider";
import { usePrivateRecords } from "./usePrivateRecords";
import iNutrition from "@/assets/sauti-icons/feature-nutrition.svg";
import { trackImpact } from "@/lib/track-impact";

type Lang = "en" | "sw";
type Form = NutritionIntake & { red_flags: RedFlag[] };
const blank: Form = {
  age_months: 9,
  breastfeeding_status: "partial",
  allergies: [],
  budget_tier: "low",
  region: "dar_coastal",
  has_fridge: false,
  pantry_items: [],
  red_flags: [],
};
type GuestStore = SavedNutrition;

const NUTRITION_KEY: ContentKey = { type: "nutrition", id: NUTRITION_DATASET_ID };

function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

export function NutritionPlanner() {
  const review = useEffectiveReview(nutritionReview, NUTRITION_KEY);
  const { lang } = useI18n() as { lang: Lang };
  const text = useAppText();
  const { user } = useAppAuth();
  const vault = useVault();
  const children = usePrivateRecords("child");
  const fetchSaved = useServerFn(readNutrition);
  const save = useServerFn(saveNutrition);

  const [form, setForm] = useState<Form>(blank);
  const [ageText, setAgeText] = useState(String(blank.age_months));
  const [childId, setChildId] = useState("");
  const [profileId, setProfileId] = useState<string | null>(null);
  const [plan, setPlan] = useState<NutritionResult | null>(null);
  const [day, setDay] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Signed in: last saved intake from the account. Guests: only from the unlocked device vault.
  const saved = useQuery({
    queryKey: ["nutrition", user?.id],
    queryFn: () => fetchSaved(),
    enabled: !!user && children.registered,
    retry: false,
  });
  const [guestSaved, setGuestSaved] = useState<GuestStore | null>(null);
  useEffect(() => {
    let active = true;
    if (!user && vault.key)
      void readDeviceNutrition<GuestStore>(vault.owner, vault.key)
        .then((v) => {
          if (active) setGuestSaved(v);
        })
        .catch(() => undefined);
    else setGuestSaved(null);
    return () => {
      active = false;
    };
  }, [user, vault.key, vault.owner, vault.revision]);
  const last = user ? saved.data : guestSaved;
  useEffect(() => {
    if (!last?.profile) return;
    const { id, child_record_id, updated_at: _u, ...intake } = last.profile;
    setForm({ ...intake, red_flags: [] });
    setAgeText(String(intake.age_months));
    setProfileId(id);
    setChildId(child_record_id ?? "");
  }, [last]);

  function pickChild(id: string) {
    setChildId(id);
    const child = children.rows.find((r) => r.id === id);
    if (child) {
      const months = Math.min(71, ageInMonths(child.record_date));
      setForm((f) => ({ ...f, age_months: months }));
      setAgeText(String(months));
    }
  }

  function generate(e: FormEvent) {
    e.preventDefault();
    setError("");
    const months = Number(ageText);
    if (!Number.isInteger(months) || months < 0 || months > 71) {
      setError(
        text(
          "Enter the child’s age in whole months, from 0 to 71.",
          "Weka umri wa mtoto kwa miezi kamili, kuanzia 0 hadi 71.",
        ),
      );
      return;
    }
    const next = { ...form, age_months: months };
    setForm(next);
    // Pure, on-device calculation: no network request.
    setPlan(planNutrition(next));
    trackImpact({ event_type: "nutrition_plan_generated", region: next.region, language: lang });
    setDay(0);
    requestAnimationFrame(() => document.getElementById("meal-plan")?.focus());
  }

  async function savePlan() {
    if (!plan) return;
    const { red_flags: _r, ...intake } = form;
    const parsed = nutritionIntakeSchema.parse(intake) as NutritionIntake;
    setSaving(true);
    try {
      if (user) {
        if (!children.registered)
          throw new Error(
            text("Complete adult registration first.", "Kamilisha usajili wa mtu mzima kwanza."),
          );
        const result = await save({
          data: {
            profile_id: profileId,
            child_record_id: childId || null,
            language: lang,
            week_start: weekStart(),
            intake: parsed,
          },
        });
        setProfileId(result.profile?.id ?? null);
        await saved.refetch();
      } else {
        const key = await vault.ensureKey();
        const cols = timetableColumns(parsed);
        const id = profileId ?? crypto.randomUUID();
        const now = new Date().toISOString();
        const store: GuestStore = {
          profile: { ...parsed, id, child_record_id: childId || null, updated_at: now },
          timetable: {
            id: crypto.randomUUID(),
            profile_id: id,
            week_start: weekStart(),
            age_band: cols.age_band,
            language: lang,
            plan_json: cols.plan_json,
            shopping_list_json: cols.shopping_list_json,
            prep_ahead_json: cols.prep_ahead_json,
            diversity_score: cols.diversity_score,
            created_at: now,
          },
        };
        await writeDeviceNutrition(vault.owner, key, store);
        setProfileId(id);
        vault.changed();
      }
      toast.success(
        user
          ? text(
              "Meal plan saved to your account.",
              "Mpango wa milo umehifadhiwa kwenye akaunti yako.",
            )
          : text(
              "Meal plan saved, encrypted on this device.",
              "Mpango wa milo umehifadhiwa kwa usimbaji kwenye kifaa hiki.",
            ),
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : text("The plan was not saved.", "Mpango haukuhifadhiwa."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function copyPlan() {
    if (!plan) return;
    try {
      await navigator.clipboard.writeText(planAsText(plan, lang, isPublishable(review)));
      toast.success(text("Plan copied.", "Mpango umenakiliwa."));
    } catch {
      toast.error(
        text(
          "Copy did not work on this device. Use Print instead.",
          "Kunakili hakukufanya kazi kwenye kifaa hiki. Tumia Chapisha.",
        ),
      );
    }
  }

  const urgent = form.red_flags.length > 0 ? form.red_flags : (plan?.urgent ?? []);

  return (
    <section aria-labelledby="planner-title" className="mb-12">
      <div className="mb-4 flex items-start gap-4" data-print-hide>
        <img src={iNutrition} alt="" className="size-14 shrink-0" />
        <div>
          <h2 id="planner-title" className="text-2xl font-bold">
            {text("Child meal timetable & prep planner", "Ratiba ya milo ya mtoto na maandalizi")}
          </h2>
          <p className="mt-1 text-muted-foreground">
            {text(
              "About one minute. Works offline and nothing leaves your phone unless you save it.",
              "Takriban dakika moja. Inafanya kazi bila mtandao na hakuna kinachotoka kwenye simu yako usipohifadhi.",
            )}
          </p>
        </div>
      </div>
      <ReviewNotice
        review={nutritionReview}
        contentKey={NUTRITION_KEY}
        variant="banner"
        className="mb-2"
      />
      <p className="mb-6 text-sm text-muted-foreground">
        {text("Source", "Chanzo")}: {review.source_citation}
      </p>

      {urgent.length > 0 && <UrgentBanner flags={urgent} lang={lang} />}

      <form
        onSubmit={generate}
        className="space-y-6 rounded-2xl border bg-card p-5 md:p-6"
        data-print-hide
        noValidate
      >
        <Field label={text("Child", "Mtoto")}>
          {children.rows.length > 0 ? (
            <select
              value={childId}
              onChange={(e) => pickChild(e.target.value)}
              className="mt-2 h-11 w-full rounded-md border bg-background px-3 text-base"
            >
              <option value="">{text("Enter age myself", "Nitaweka umri mwenyewe")}</option>
              {children.rows.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          ) : children.needsPin && !children.unlocked && vault.configured ? (
            <Button
              type="button"
              variant="outline"
              className="mt-2 h-11"
              onClick={() => void vault.ensureKey().catch(() => undefined)}
            >
              {text("Unlock to pick a saved child", "Fungua uchague mtoto aliyehifadhiwa")}
            </Button>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {text(
                "No saved child profiles. Enter the age below, or add one in ",
                "Hakuna wasifu wa mtoto. Weka umri hapa chini, au ongeza kwenye ",
              )}
              <Link to="/app/children" className="font-semibold text-primary underline">
                {text("Child profiles", "Wasifu wa watoto")}
              </Link>
              .
            </p>
          )}
        </Field>
        <label className="block text-sm font-semibold">
          {text("Age in months", "Umri kwa miezi")}
          <Input
            inputMode="numeric"
            pattern="[0-9]*"
            value={ageText}
            onChange={(e) => {
              setAgeText(e.target.value.replace(/\D/g, "").slice(0, 2));
              setChildId("");
            }}
            className="mt-2 h-11 max-w-40 text-base"
            aria-describedby="age-hint"
          />
          <span id="age-hint" className="mt-1 block font-normal text-muted-foreground">
            {text("0–71 months (under 6 years).", "Miezi 0–71 (chini ya miaka 6).")}
          </span>
        </label>
        <Choice
          legend={text("Breastfeeding", "Kunyonyesha")}
          value={form.breastfeeding_status}
          onChange={(v) => setForm({ ...form, breastfeeding_status: v })}
          options={[
            ["exclusive", text("Breast milk only", "Maziwa ya mama pekee")],
            ["partial", text("Breastfeeding and other foods", "Ananyonya na kula vyakula vingine")],
            ["none", text("Not breastfeeding", "Hanyonyi")],
          ]}
        />
        <label className="block text-sm font-semibold">
          {text("Where you live", "Unapoishi")}
          <select
            value={form.region}
            onChange={(e) => setForm({ ...form, region: e.target.value as Form["region"] })}
            className="mt-2 h-11 w-full max-w-sm rounded-md border bg-background px-3 text-base"
          >
            {regions.map((r) => (
              <option key={r} value={r}>
                {regionCopy[r][lang]}
              </option>
            ))}
          </select>
        </label>
        <Choice
          legend={text("Food budget", "Bajeti ya chakula")}
          value={form.budget_tier}
          onChange={(v) => setForm({ ...form, budget_tier: v })}
          options={budgetTiers.map((b) => [b, budgetCopy[b][lang]] as const)}
        />
        <Choice
          legend={text("Do you have a fridge?", "Una friji?")}
          value={form.has_fridge ? "yes" : "no"}
          onChange={(v) => setForm({ ...form, has_fridge: v === "yes" })}
          options={[
            ["no", text("No", "Hapana")],
            ["yes", text("Yes", "Ndiyo")],
          ]}
        />
        <Checks
          legend={text("Allergies (optional)", "Mzio (si lazima)")}
          items={allergens.map((a) => [a, allergenCopy[a][lang]] as const)}
          selected={form.allergies}
          onToggle={(a: Allergen) => setForm({ ...form, allergies: toggle(form.allergies, a) })}
        />
        <details className="rounded-xl bg-muted/60 p-4">
          <summary className="cursor-pointer font-semibold">
            {text("Foods already at home (optional)", "Vyakula vilivyopo nyumbani (si lazima)")}
          </summary>
          <Checks
            legend={text("Tick what you have", "Weka alama kwa ulivyonavyo")}
            items={pantryOptions.map((k) => [k, foods[k].name[lang]] as const)}
            selected={form.pantry_items}
            onToggle={(k: FoodKey) =>
              setForm({ ...form, pantry_items: toggle(form.pantry_items, k) })
            }
            className="mt-3"
          />
        </details>
        <Checks
          legend={text(
            "Does the child have any of these signs now?",
            "Mtoto ana dalili yoyote kati ya hizi sasa?",
          )}
          items={redFlags.map((f) => [f, redFlagCopy[f][lang]] as const)}
          selected={form.red_flags}
          onToggle={(f: RedFlag) => setForm({ ...form, red_flags: toggle(form.red_flags, f) })}
        />
        {error && (
          <p role="alert" className="font-semibold text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" className="h-12 w-full sm:w-auto">
          {text("Make the plan", "Tengeneza mpango")}
        </Button>
      </form>

      {plan && (
        <div id="meal-plan" tabIndex={-1} className="mt-8 outline-none" aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center gap-2" data-print-hide>
            <Button variant="outline" className="h-11" onClick={() => window.print()}>
              <Printer />
              {text("Print", "Chapisha")}
            </Button>
            <Button variant="outline" className="h-11" onClick={() => void copyPlan()}>
              <Copy />
              {text("Copy", "Nakili")}
            </Button>
            <Button className="h-11" disabled={saving} onClick={() => void savePlan()}>
              {saving ? <LoaderCircle className="animate-spin" /> : <Save />}
              {user
                ? text("Save to my account", "Hifadhi kwenye akaunti")
                : text("Save on this device", "Hifadhi kwenye kifaa hiki")}
            </Button>
          </div>
          <h2 className="mb-1 text-xl font-bold">
            {text("Plan for", "Mpango wa")} {bandRules[plan.band].label[lang]}
          </h2>
          {plan.kind === "exclusive_breastfeeding" ? (
            <div className="rounded-2xl bg-mint p-5">
              <p className="mb-3 font-semibold">{bandRules[plan.band].frequency[lang]}</p>
              <ul className="list-disc space-y-2 pl-5">
                {plan.guidance.map((g) => (
                  <li key={g.en}>{g[lang]}</li>
                ))}
              </ul>
            </div>
          ) : (
            <TimetableTabs plan={plan} lang={lang} day={day} setDay={setDay} />
          )}
        </div>
      )}
    </section>
  );
}

function UrgentBanner({ flags, lang }: { flags: RedFlag[]; lang: Lang }) {
  const sw = lang === "sw";
  return (
    <div role="alert" className="mb-6 rounded-2xl border-2 border-destructive bg-card p-5">
      <p className="flex items-center gap-2 text-lg font-bold text-foreground">
        <AlertTriangle aria-hidden className="shrink-0 text-destructive" />
        {sw ? "Mpeleke mtoto kituo cha afya leo" : "Take the child to a health facility today"}
      </p>
      <ul className="my-3 list-disc pl-5">
        {flags.map((f) => (
          <li key={f}>{redFlagCopy[f][lang]}</li>
        ))}
      </ul>
      <p className="mb-4">
        {sw
          ? "Dalili hizi zinahitaji kuonwa na mhudumu wa afya sasa. Mpango wa milo hauchukui nafasi ya matibabu."
          : "These signs need a health worker now. A meal plan does not replace treatment."}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="destructive" className="h-11">
          <Link to="/app/urgent">{sw ? "Msaada wa haraka" : "Urgent help"}</Link>
        </Button>
        <Button asChild variant="outline" className="h-11">
          <Link to="/app/find-care">{sw ? "Tafuta kituo cha afya" : "Find a facility"}</Link>
        </Button>
      </div>
    </div>
  );
}

function TimetableTabs({
  plan,
  lang,
  day,
  setDay,
}: {
  plan: Extract<NutritionResult, { kind: "timetable" }>;
  lang: Lang;
  day: number;
  setDay: (d: number) => void;
}) {
  const text = useAppText();
  return (
    <>
      <p className="mb-4 text-muted-foreground">
        {text("Food groups this week", "Makundi ya vyakula wiki hii")}:{" "}
        <strong className="text-foreground">{plan.diversity.score} / 8</strong>
        {plan.diversity.met
          ? text(" (meets the WHO target of 5 or more)", " (inafikia lengo la WHO la 5 au zaidi)")
          : text(" (below the WHO target of 5)", " (chini ya lengo la WHO la 5)")}
      </p>
      <Tabs defaultValue="week">
        <TabsList className="mb-4 grid h-auto w-full max-w-xl grid-cols-3" data-print-hide>
          <TabsTrigger value="week" className="min-h-11 whitespace-normal">
            {text("7-day timetable", "Ratiba ya siku 7")}
          </TabsTrigger>
          <TabsTrigger value="shop" className="min-h-11 whitespace-normal">
            {text("Shopping & swaps", "Ununuzi na mbadala")}
          </TabsTrigger>
          <TabsTrigger value="prep" className="min-h-11 whitespace-normal">
            {text("Prep ahead", "Andaa mapema")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="week" forceMount className="data-[state=inactive]:hidden print:!block">
          <ul className="mb-4 space-y-1 text-sm text-muted-foreground">
            {plan.notes.map((n) => (
              <li key={n.en}>• {n[lang]}</li>
            ))}
          </ul>
          <div
            role="group"
            aria-label={text("Day", "Siku")}
            className="mb-4 flex gap-2 overflow-x-auto pb-1"
            data-print-hide
          >
            {dayCopy.map((d, i) => (
              <Button
                key={d.en}
                type="button"
                variant={i === day ? "default" : "outline"}
                aria-pressed={i === day}
                className="h-11 shrink-0"
                onClick={() => setDay(i)}
              >
                {d[lang].slice(0, 3)}
              </Button>
            ))}
          </div>
          {plan.days.map((d) => (
            <section
              key={d.day}
              className={d.day === day ? "" : "hidden print:block"}
              aria-labelledby={`day-${d.day}`}
            >
              <h3 id={`day-${d.day}`} className="mb-2 text-lg font-bold">
                {dayCopy[d.day]![lang]} · {d.groups.length}{" "}
                {text("food groups", "makundi ya vyakula")}
              </h3>
              <ol className="mb-6 divide-y rounded-2xl border bg-card">
                {d.entries.map((e) => (
                  <li key={e.slot} className="p-4">
                    <p className="text-sm font-semibold text-muted-foreground">
                      {slotCopy[e.slot][lang]}
                    </p>
                    {e.item ? (
                      <>
                        <p className="font-bold">
                          {e.item.name[lang]}
                          {e.use === "snack" ? text(" (snack)", " (kitafunio)") : ""}
                        </p>
                        <p className="text-sm">
                          {e.item.foods.map((f) => foods[f].name[lang]).join(", ")}
                        </p>
                        {e.item.swaps.map((sw) => (
                          <p
                            key={sw.from}
                            className="mt-1 rounded-lg bg-cream px-3 py-1 text-sm font-semibold"
                          >
                            {swapLine(sw.from, sw.to, lang)}
                          </p>
                        ))}
                        <details className="mt-2">
                          <summary className="cursor-pointer text-sm font-semibold text-primary">
                            {text("How to make it", "Jinsi ya kupika")}
                          </summary>
                          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
                            {e.item.steps[lang].map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ol>
                          <p className="mt-2 text-sm text-muted-foreground">
                            {bandRules[plan.band].texture[lang]}
                          </p>
                        </details>
                      </>
                    ) : (
                      <p className="font-bold">{text("Breastfeed", "Kunyonyesha")}</p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </TabsContent>

        <TabsContent value="shop" forceMount className="data-[state=inactive]:hidden print:!block">
          <h3 className="mb-3 text-lg font-bold print:mt-6">
            {text("Weekly market list", "Orodha ya soko ya wiki")}
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            {plan.shopping.map((g) => (
              <section key={g.category} className="rounded-2xl border bg-card p-4">
                <h4 className="mb-2 font-bold">{shopCategoryCopy[g.category][lang]}</h4>
                <ul className="space-y-1">
                  {g.items.map((i) => (
                    <li key={i.food} className="flex justify-between gap-3">
                      <span>{i.name[lang]}</span>
                      <span className="shrink-0 text-sm text-muted-foreground">
                        {i.atHome ? text("at home", "ipo nyumbani") : `×${i.timesUsed}`}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          {plan.swapNotes.length > 0 && (
            <section className="mt-6">
              <h4 className="mb-2 font-bold">
                {text(
                  "Swaps we made for your budget and area",
                  "Mbadala tuliofanya kwa bajeti na eneo lako",
                )}
              </h4>
              <ul className="space-y-2">
                {plan.swapNotes.map((s) => (
                  <li key={s.from + s.to.join()} className="rounded-xl bg-cream p-3">
                    <p className="font-semibold">
                      {foods[s.from].name[lang]} →{" "}
                      {s.to.map((t) => foods[t].name[lang]).join(" + ")}
                    </p>
                    <p className="text-sm">{s.why[lang]}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <p className="mt-6 text-sm text-muted-foreground">
            {text("Groups covered", "Makundi yaliyofikiwa")}:{" "}
            {foodGroups
              .filter((g) => plan.diversity.groups.includes(g))
              .map((g) => foodGroupCopy[g][lang])
              .join(", ")}
          </p>
        </TabsContent>

        <TabsContent value="prep" forceMount className="data-[state=inactive]:hidden print:!block">
          <h3 className="mb-3 text-lg font-bold print:mt-6">
            {plan.prep.hasFridge
              ? text("Prep ahead with a fridge", "Andaa mapema ukiwa na friji")
              : text("Prep ahead without a fridge", "Andaa mapema bila friji")}
          </h3>
          <ol className="space-y-3">
            {plan.prep.steps.map((s) => (
              <li key={s.id} className="rounded-2xl border bg-card p-4">
                <p className="font-bold">{s.title[lang]}</p>
                <p className="mt-1">{s.detail[lang]}</p>
                <p className="mt-2 text-sm font-semibold text-secondary-ink">
                  {text("Keeps", "Hudumu")}: {s.keeps[lang]}
                </p>
              </li>
            ))}
          </ol>
          <h4 className="mb-2 mt-6 font-bold">{text("Safety rules", "Kanuni za usalama")}</h4>
          <ul className="list-disc space-y-1 pl-5">
            {plan.prep.rules.map((r) => (
              <li key={r.en}>{r[lang]}</li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="text-sm font-semibold">{label}</p>
      {children}
    </div>
  );
}

function Choice<T extends string>({
  legend,
  value,
  onChange,
  options,
}: {
  legend: string;
  value: T;
  onChange: (v: T) => void;
  options: readonly (readonly [T, string])[];
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${value === v ? "border-primary bg-primary/10 font-semibold" : "bg-background"}`}
          >
            <input
              type="radio"
              className="size-4 accent-[var(--primary)]"
              checked={value === v}
              onChange={() => onChange(v)}
              name={legend}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Checks<T extends string>({
  legend,
  items,
  selected,
  onToggle,
  className = "",
}: {
  legend: string;
  items: readonly (readonly [T, string])[];
  selected: T[];
  onToggle: (v: T) => void;
  className?: string;
}) {
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map(([v, label]) => (
          <label
            key={v}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border px-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring ${selected.includes(v) ? "border-primary bg-primary/10 font-semibold" : "bg-background"}`}
          >
            <input
              type="checkbox"
              className="size-4 accent-[var(--primary)]"
              checked={selected.includes(v)}
              onChange={() => onToggle(v)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Says plainly what replaced a food, so a dish name never implies an ingredient the child will not get. */
function swapLine(from: FoodKey, to: FoodKey[], lang: Lang): string {
  const made = to.map((k) => foods[k].name[lang]).join(" + ");
  return lang === "sw"
    ? `Imetengenezwa kwa ${made} badala ya ${foods[from].name.sw}`
    : `Made with ${made} instead of ${foods[from].name.en}`;
}

function planAsText(plan: NutritionResult, lang: Lang, reviewed: boolean): string {
  const t = (w: Words) => w[lang];
  const lines: string[] = [
    `${lang === "sw" ? "Mpango wa milo" : "Meal plan"}: ${t(bandRules[plan.band].label)}`,
  ];
  if (plan.kind === "exclusive_breastfeeding")
    return [...lines, ...plan.guidance.map((g) => `- ${t(g)}`)].join("\n");
  for (const d of plan.days) {
    lines.push("", t(dayCopy[d.day]!));
    for (const e of d.entries)
      lines.push(
        `- ${t(slotCopy[e.slot])}: ${e.item ? [t(e.item.name), ...e.item.swaps.map((sw) => swapLine(sw.from, sw.to, lang))].join(". ") : lang === "sw" ? "Kunyonyesha" : "Breastfeed"}`,
      );
  }
  lines.push("", lang === "sw" ? "Orodha ya soko" : "Market list");
  for (const g of plan.shopping)
    lines.push(`${t(shopCategoryCopy[g.category])}: ${g.items.map((i) => t(i.name)).join(", ")}`);
  lines.push("", lang === "sw" ? "Andaa mapema" : "Prep ahead");
  for (const s of plan.prep.steps) lines.push(`- ${t(s.title)} (${t(s.keeps)})`);
  if (!reviewed)
    lines.push(
      "",
      lang === "sw"
        ? "Maudhui ya majaribio: bado hayajakaguliwa kitabibu."
        : "Pilot content: not yet clinically reviewed.",
    );
  return lines.join("\n");
}
