import { useMemo, useState, type ReactNode } from "react";
import { CalendarPlus, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppText } from "@/lib/app-copy";
import { useI18n } from "@/lib/i18n";
import {
  antenatalSchedule,
  downloadIcs,
  dueDateFromLmp,
  immunizationSchedule,
  toIcs,
  type Reminder,
} from "@/lib/care-reminders";
import { usePrivateRecords } from "./usePrivateRecords";
import { useVault } from "./VaultProvider";

const today = () => new Date().toISOString().slice(0, 10);

function Shell({
  id,
  title,
  sub,
  children,
}: {
  id: string;
  title: string;
  sub: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="mb-8 rounded-[18px] border bg-card p-5 md:p-6">
      <h2
        id={id}
        className="flex items-center gap-2 text-[19px] font-bold text-plum dark:text-foreground"
      >
        <CalendarPlus className="size-5 shrink-0 text-primary dark:text-foreground" aria-hidden />
        {title}
      </h2>
      <p className="mt-1 text-[15px] text-muted-foreground">{sub}</p>
      {children}
    </section>
  );
}

function ScheduleAndExport({
  reminders,
  file,
  calendarName,
  seed,
}: {
  reminders: Reminder[];
  file: string;
  calendarName: string;
  seed: string;
}) {
  const text = useAppText();
  const { lang } = useI18n();
  const [discreet, setDiscreet] = useState(false);
  const fmt = (d: string) =>
    new Date(`${d}T00:00:00Z`).toLocaleDateString(lang === "sw" ? "sw-TZ" : "en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  if (!reminders.length)
    return (
      <p className="mt-4 text-[15px] text-muted-foreground">
        {text(
          "There are no upcoming visits on this schedule.",
          "Hakuna ziara zijazo kwenye ratiba hii.",
        )}
      </p>
    );
  return (
    <>
      <ol className="mt-4 divide-y rounded-[14px] border">
        {reminders.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-4 py-3"
          >
            <span className="text-base font-semibold">{r.title[lang]}</span>
            <span className="text-[15px] text-muted-foreground">{fmt(r.date)}</span>
          </li>
        ))}
      </ol>
      <label className="mt-4 flex items-start gap-3 text-[15px]">
        <input
          type="checkbox"
          className="mt-1 size-5 shrink-0 accent-primary"
          checked={discreet}
          onChange={(e) => setDiscreet(e.target.checked)}
        />
        <span>
          {text(
            'Use discreet titles ("Clinic visit") with no details, in case others see my calendar.',
            'Tumia majina ya siri ("Ziara ya kliniki") bila maelezo, ikiwa wengine wanaona kalenda yangu.',
          )}
        </span>
      </label>
      <Button
        type="button"
        className="mt-4 h-12 w-full sm:w-auto"
        onClick={() =>
          downloadIcs(file, toIcs(reminders, { lang, discreet, calendarName, uidSeed: seed }))
        }
      >
        <CalendarPlus />
        {text("Add to calendar", "Ongeza kwenye kalenda")}
      </Button>
      <p className="mt-3 flex gap-2 text-[13px] text-muted-foreground">
        <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden />
        {text(
          "Made on this phone and saved to your own calendar. Nothing is sent to Sauti Salama, and no SMS is needed. Each reminder alerts you the day before.",
          "Imetengenezwa kwenye simu hii na kuhifadhiwa kwenye kalenda yako. Hakuna kinachotumwa kwa Sauti Salama, na SMS haihitajiki. Kila kikumbusho kinakuarifu siku moja kabla.",
        )}
      </p>
    </>
  );
}

/** WHO 8-contact antenatal reminders from a due date or last period. The date is never stored. */
export function AntenatalReminders() {
  const text = useAppText();
  const [basis, setBasis] = useState<"due" | "lmp">("due");
  const [date, setDate] = useState("");
  const due = basis === "due" ? date : date ? dueDateFromLmp(date) : null;
  const reminders = useMemo(() => (due ? antenatalSchedule(due, today()) : null), [due]);
  return (
    <Shell
      id="anc-reminders"
      title={text("Antenatal visit reminders", "Vikumbusho vya kliniki ya wajawazito")}
      sub={text(
        "WHO recommends 8 antenatal contacts. Enter a date to see yours and add them to your phone calendar.",
        "WHO inapendekeza mahudhurio 8 ya kliniki. Weka tarehe uone ratiba yako na uiongeze kwenye kalenda ya simu.",
      )}
    >
      <fieldset className="mt-4">
        <legend className="text-[15px] font-semibold">{text("I know my", "Ninajua")}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["due", "lmp"] as const).map((b) => (
            <label
              key={b}
              className={`flex min-h-11 cursor-pointer items-center justify-center rounded-[12px] border px-3 text-center text-[15px] font-semibold ${basis === b ? "border-primary bg-accent text-primary dark:text-foreground" : "text-muted-foreground"}`}
            >
              <input
                type="radio"
                name="anc-basis"
                value={b}
                checked={basis === b}
                onChange={() => setBasis(b)}
                className="sr-only"
              />
              {b === "due"
                ? text("Due date", "Tarehe ya kujifungua")
                : text("First day of last period", "Siku ya kwanza ya hedhi ya mwisho")}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-4 block text-[15px] font-semibold">
        {basis === "due"
          ? text("Due date", "Tarehe ya kujifungua")
          : text("First day of last period", "Siku ya kwanza ya hedhi ya mwisho")}
        <Input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="mt-2 h-12"
        />
      </label>
      {date && !reminders && (
        <p role="alert" className="mt-3 text-[15px] text-destructive">
          {text(
            "Check the date. It should fall within a current pregnancy.",
            "Hakiki tarehe. Inapaswa kuwa ndani ya ujauzito wa sasa.",
          )}
        </p>
      )}
      {reminders && (
        <ScheduleAndExport
          reminders={reminders}
          file="sautisalama-antenatal.ics"
          calendarName={text("Antenatal visits", "Kliniki ya wajawazito")}
          seed="anc"
        />
      )}
    </Shell>
  );
}

/** Tanzania EPI milestones from a saved child's birth date, for checking with a health worker. */
export function ImmunizationReminders() {
  const text = useAppText();
  const vault = useVault();
  const children = usePrivateRecords("child");
  const [childId, setChildId] = useState("");
  const [manual, setManual] = useState("");
  const child = children.rows.find((c) => c.id === childId);
  const birth = child?.record_date ?? manual;
  const reminders = useMemo(() => (birth ? immunizationSchedule(birth, today()) : null), [birth]);
  return (
    <Shell
      id="epi-reminders"
      title={text("Vaccination reminders", "Vikumbusho vya chanjo")}
      sub={text(
        "Tanzania's routine schedule from the child health card. A health worker confirms which doses your child needs.",
        "Ratiba ya kawaida ya Tanzania kutoka kadi ya afya ya mtoto. Mhudumu wa afya atathibitisha dozi anazohitaji mtoto wako.",
      )}
    >
      {children.rows.length > 0 ? (
        <label className="mt-4 block text-[15px] font-semibold">
          {text("Child", "Mtoto")}
          <select
            value={childId}
            onChange={(e) => setChildId(e.target.value)}
            className="mt-2 h-12 w-full rounded-md border bg-background px-3 text-base"
          >
            <option value="">{text("Choose a child", "Chagua mtoto")}</option>
            {children.rows.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
      ) : children.needsPin && !children.unlocked && vault.configured ? (
        <Button
          type="button"
          variant="outline"
          className="mt-4 h-11"
          onClick={() => void vault.ensureKey().catch(() => undefined)}
        >
          {text("Unlock to use a saved child", "Fungua utumie mtoto aliyehifadhiwa")}
        </Button>
      ) : (
        <label className="mt-4 block text-[15px] font-semibold">
          {text("Child's date of birth", "Tarehe ya kuzaliwa ya mtoto")}
          <Input
            type="date"
            value={manual}
            max={today()}
            onChange={(e) => setManual(e.target.value)}
            className="mt-2 h-12"
          />
        </label>
      )}
      {birth && !reminders && (
        <p role="alert" className="mt-3 text-[15px] text-destructive">
          {text("Check the date of birth.", "Hakiki tarehe ya kuzaliwa.")}
        </p>
      )}
      {reminders && (
        <ScheduleAndExport
          reminders={reminders}
          file="sautisalama-vaccinations.ics"
          calendarName={text("Child vaccinations", "Chanjo za mtoto")}
          seed={`epi-${childId || "manual"}`}
        />
      )}
    </Shell>
  );
}
