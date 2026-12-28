// Client-side care reminders. Dates never leave the device: the schedule is computed here and
// handed to the person's own calendar as an .ics file.

export type Bilingual = { en: string; sw: string };
export type Reminder = {
  id: string;
  date: string;
  title: Bilingual;
  discreetTitle: Bilingual;
  detail: Bilingual;
};

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const parse = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || iso(d) !== s ? null : d;
};
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
const addMonths = (d: Date, n: number) => {
  const x = new Date(d);
  const day = x.getUTCDate();
  x.setUTCDate(1);
  x.setUTCMonth(x.getUTCMonth() + n);
  const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate();
  x.setUTCDate(Math.min(day, last));
  return x;
};

/** Due date from the first day of the last period (Naegele: +280 days). */
export function dueDateFromLmp(lmp: string): string | null {
  const d = parse(lmp);
  return d ? iso(addDays(d, 280)) : null;
}

/** WHO 2016 ANC model: 8 contacts, at up to 12, 20, 26, 30, 34, 36, 38 and 40 weeks. */
export const ANC_CONTACT_WEEKS = [12, 20, 26, 30, 34, 36, 38, 40] as const;

export function antenatalSchedule(dueDate: string, today: string): Reminder[] | null {
  const edd = parse(dueDate);
  const now = parse(today);
  if (!edd || !now) return null;
  const conception = addDays(edd, -280); // gestational week 0
  const week = Math.floor((now.getTime() - conception.getTime()) / (7 * DAY));
  if (week < 0 || week > 42) return null;
  const out: Reminder[] = [];
  ANC_CONTACT_WEEKS.forEach((w, i) => {
    let date = addDays(conception, w * 7);
    // A first visit that is already due is booked for today rather than skipped.
    if (i === 0 && date < now) date = now;
    if (date < now) return;
    const n = i + 1;
    out.push({
      id: `anc-${n}`,
      date: iso(date),
      title: {
        en: `Antenatal visit ${n} of 8 (week ${w})`,
        sw: `Kliniki ya wajawazito ${n} kati ya 8 (wiki ${w})`,
      },
      discreetTitle: { en: "Clinic visit", sw: "Ziara ya kliniki" },
      detail: {
        en: `WHO recommends 8 antenatal contacts. Bring your clinic card. Confirm the exact date with your health worker.${i === 0 ? " Your first visit is due now if you have not been yet." : ""}`,
        sw: `WHO inapendekeza mahudhurio 8 ya kliniki ya wajawazito. Beba kadi yako ya kliniki. Thibitisha tarehe kamili na mhudumu wa afya.${i === 0 ? " Ziara yako ya kwanza inahitajika sasa kama bado hujaenda." : ""}`,
      },
    });
  });
  return out;
}

type Dose = {
  id: string;
  at: { days?: number; weeks?: number; months?: number };
  vaccines: Bilingual;
};
/** Tanzania EPI routine schedule, as in the child health card. Always confirmed by a health worker. */
export const TZ_EPI: Dose[] = [
  {
    id: "birth",
    at: { days: 0 },
    vaccines: { en: "BCG and polio (OPV0)", sw: "BCG na polio (OPV0)" },
  },
  {
    id: "6w",
    at: { weeks: 6 },
    vaccines: {
      en: "Polio, pentavalent, pneumococcal (PCV) and rotavirus, dose 1",
      sw: "Polio, pentavalent, nimonia (PCV) na rota, dozi ya 1",
    },
  },
  {
    id: "10w",
    at: { weeks: 10 },
    vaccines: {
      en: "Polio, pentavalent, pneumococcal (PCV) and rotavirus, dose 2",
      sw: "Polio, pentavalent, nimonia (PCV) na rota, dozi ya 2",
    },
  },
  {
    id: "14w",
    at: { weeks: 14 },
    vaccines: {
      en: "Polio, pentavalent and pneumococcal (PCV) dose 3, and injected polio (IPV)",
      sw: "Polio, pentavalent na nimonia (PCV) dozi ya 3, na polio ya sindano (IPV)",
    },
  },
  {
    id: "9m",
    at: { months: 9 },
    vaccines: { en: "Measles-rubella (MR), dose 1", sw: "Surua-rubella (MR), dozi ya 1" },
  },
  {
    id: "18m",
    at: { months: 18 },
    vaccines: { en: "Measles-rubella (MR), dose 2", sw: "Surua-rubella (MR), dozi ya 2" },
  },
];

export function immunizationSchedule(
  birthDate: string,
  today: string,
  includePast = false,
): Reminder[] | null {
  const birth = parse(birthDate);
  const now = parse(today);
  if (!birth || !now || birth > now) return null;
  return TZ_EPI.flatMap((dose) => {
    const date =
      dose.at.months !== undefined
        ? addMonths(birth, dose.at.months)
        : addDays(birth, (dose.at.weeks ?? 0) * 7 + (dose.at.days ?? 0));
    if (!includePast && date < now) return [];
    const age: Bilingual =
      dose.id === "birth"
        ? { en: "at birth", sw: "wakati wa kuzaliwa" }
        : dose.at.months !== undefined
          ? { en: `${dose.at.months} months`, sw: `miezi ${dose.at.months}` }
          : { en: `${dose.at.weeks} weeks`, sw: `wiki ${dose.at.weeks}` };
    return [
      {
        id: `epi-${dose.id}`,
        date: iso(date),
        title: { en: `Child vaccination (${age.en})`, sw: `Chanjo ya mtoto (${age.sw})` },
        discreetTitle: { en: "Clinic visit", sw: "Ziara ya kliniki" },
        detail: {
          en: `${dose.vaccines.en}. Bring the child health card. Your health worker confirms which doses are due; missed doses can be caught up.`,
          sw: `${dose.vaccines.sw}. Beba kadi ya afya ya mtoto. Mhudumu wa afya atathibitisha dozi zinazohitajika; dozi zilizokosekana zinaweza kufidiwa.`,
        },
      },
    ];
  });
}

// ---------- iCalendar (RFC 5545) ----------

function escapeText(s: string) {
  return s
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}
/** Lines longer than 75 octets are folded with CRLF + space. */
function fold(line: string) {
  const bytes = new TextEncoder().encode(line);
  if (bytes.length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (size + n > (parts.length ? 74 : 75)) {
      parts.push(current);
      current = "";
      size = 0;
    }
    current += ch;
    size += n;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function toIcs(
  reminders: Reminder[],
  opts: {
    lang: "en" | "sw";
    discreet: boolean;
    calendarName: string;
    now?: Date;
    uidSeed?: string;
  },
): string {
  const stamp = (opts.now ?? new Date())
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
  const seed = opts.uidSeed ?? "sautisalama";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sauti Salama//Care reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(opts.calendarName)}`,
  ];
  for (const r of reminders) {
    const start = r.date.replace(/-/g, "");
    const end = iso(addDays(new Date(`${r.date}T00:00:00Z`), 1)).replace(/-/g, "");
    const title = opts.discreet ? r.discreetTitle[opts.lang] : r.title[opts.lang];
    lines.push(
      "BEGIN:VEVENT",
      `UID:${seed}-${r.id}-${start}@sautisalama.health`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${start}`,
      `DTEND;VALUE=DATE:${end}`,
      `SUMMARY:${escapeText(title)}`,
      ...(opts.discreet ? [] : [`DESCRIPTION:${escapeText(r.detail[opts.lang])}`]),
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(title)}`,
      "TRIGGER:-PT15H", // 9:00 the day before an all-day event
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Saves the calendar file through the browser; nothing is uploaded. */
export function downloadIcs(filename: string, ics: string) {
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
