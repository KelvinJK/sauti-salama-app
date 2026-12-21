import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { useAppText } from "@/lib/app-copy";
import { useI18n } from "@/lib/i18n";
import { pregnancyWeeks } from "@/lib/pregnancy-content";
import { cn } from "@/lib/utils";
import chevron from "@/assets/sauti-icons/chevron.svg";
import iPregnancy from "@/assets/sauti-icons/feature-pregnancy.svg";
import iCalendar from "@/assets/sauti-icons/header-cycle.svg";
import iHeart from "@/assets/sauti-icons/tab-care.svg";
import iJournal from "@/assets/sauti-icons/item-journal.svg";
import iFacility from "@/assets/sauti-icons/facility.svg";
import iChild from "@/assets/sauti-icons/item-child.svg";
import iCompanion from "@/assets/sauti-icons/companion-ask.svg";

type Copy = [string, string];
type To =
  | "/app/antenatal"
  | "/app/postnatal"
  | "/app/pregnancy"
  | "/app/journal/new"
  | "/app/find-care"
  | "/app/check-ins"
  | "/app/learn";

// Figma P09–P11 hero card: a soft tinted panel with the screen's emblem.
function Hero({
  tone,
  eyebrow,
  title,
  body,
  icon,
}: {
  tone: "pink" | "lavender";
  eyebrow?: Copy;
  title: Copy;
  body: Copy;
  icon: string;
}) {
  const text = useAppText();
  return (
    <section
      className={cn(
        "mb-6 flex items-start gap-4 rounded-[22px] p-5",
        tone === "pink" ? "bg-pink" : "bg-lavender",
      )}
    >
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <p className="text-[15px] font-bold text-plum dark:text-foreground">{text(...eyebrow)}</p>
        )}
        <h2
          className={cn(
            "font-bold leading-tight text-plum dark:text-foreground",
            eyebrow ? "mt-1 text-[26px] text-primary" : "text-[22px]",
          )}
        >
          {text(...title)}
        </h2>
        <p className="mt-2 text-[15px] text-muted-foreground">{text(...body)}</p>
      </div>
      <span className="grid size-[52px] shrink-0 place-items-center rounded-[15px] bg-card/80 shadow-emboss">
        <img src={icon} alt="" width={36} height={36} className="size-9" />
      </span>
    </section>
  );
}

type RowItem = { to: To; icon: string; tile: string; title: Copy; sub: Copy };

// Same row as Menu and Care, so every hub screen reads the same way.
function Rows({ heading, items }: { heading: Copy; items: RowItem[] }) {
  const text = useAppText();
  return (
    <section className="mb-6" aria-labelledby={`rows-${heading[0]}`}>
      <h2
        id={`rows-${heading[0]}`}
        className="mb-3 text-[19px] font-bold text-plum dark:text-foreground"
      >
        {text(...heading)}
      </h2>
      <ul className="grid gap-3 md:grid-cols-2">
        {items.map((it) => (
          <li key={it.to + it.title[0]}>
            <Link
              to={it.to}
              className="flex min-h-[74px] items-center gap-3.5 rounded-[18px] border bg-card py-3.5 pl-3.5 pr-3 transition-colors hover:border-primary"
            >
              <span
                className={cn(
                  "grid size-[46px] shrink-0 place-items-center rounded-[13px]",
                  it.tile,
                )}
              >
                <img src={it.icon} alt="" width={36} height={36} className="size-9" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-plum dark:text-foreground">
                  {text(...it.title)}
                </span>
                <span className="mt-1 block text-sm text-muted-foreground">{text(...it.sub)}</span>
              </span>
              <img src={chevron} alt="" width={20} height={20} className="size-5 shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mb-6 flex items-start gap-2.5 rounded-[14px] bg-cream p-3.5 text-[15px] font-semibold text-plum dark:text-foreground">
      <Info className="mt-0.5 size-5 shrink-0 text-primary dark:text-foreground" aria-hidden />
      {children}
    </p>
  );
}

const findCare: RowItem = {
  to: "/app/find-care",
  icon: iFacility,
  tile: "bg-cream",
  title: ["Find maternal health services", "Tafuta huduma za afya ya mama"],
  sub: ["Verified facilities near you", "Vituo vilivyothibitishwa karibu nawe"],
};
const notesRow: RowItem = {
  to: "/app/journal/new",
  icon: iJournal,
  tile: "bg-lavender",
  title: ["Questions for your midwife", "Maswali kwa mkunga wako"],
  sub: ["Keep them in your private journal", "Yahifadhi kwenye shajara yako binafsi"],
};

// Week guide without stored dates: the person picks the week they want to read about.
function WeekGuide() {
  const text = useAppText();
  const { lang } = useI18n();
  const [week, setWeek] = useState(pregnancyWeeks[0]!.week);
  const w = pregnancyWeeks.find((x) => x.week === week)!;
  return (
    <section className="mb-6" aria-labelledby="week-guide">
      <h2 id="week-guide" className="mb-3 text-[19px] font-bold text-plum dark:text-foreground">
        {text("Choose a week", "Chagua wiki")}
      </h2>
      <div
        className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
        role="group"
        aria-label={text("Pregnancy week", "Wiki ya ujauzito")}
      >
        {pregnancyWeeks.map((x) => (
          <button
            key={x.week}
            type="button"
            aria-pressed={x.week === week}
            onClick={() => setWeek(x.week)}
            className={cn(
              "min-h-11 min-w-14 shrink-0 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
              x.week === week
                ? "bg-primary text-primary-foreground"
                : "bg-lavender text-primary hover:bg-accent dark:text-foreground",
            )}
          >
            {text(`Week ${x.week}`, `Wiki ${x.week}`)}
          </button>
        ))}
      </div>
      <article aria-live="polite" className="mt-4 rounded-[18px] border bg-card p-5">
        <h3 className="text-lg font-bold text-plum dark:text-foreground">{w.title[lang]}</h3>
        <p className="mt-2 text-base">{w.summary[lang]}</p>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-base">
          {w.tips[lang].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
        <p className="mt-4 text-[13px] text-muted-foreground">
          {text(
            "General information · Clinical review pending",
            "Taarifa za jumla · Inasubiri ukaguzi wa kitabibu",
          )}
        </p>
      </article>
    </section>
  );
}

export function PregnancyIntro() {
  return (
    <>
      <Hero
        tone="pink"
        eyebrow={["Pregnancy care", "Huduma ya ujauzito"]}
        title={["Week by week", "Wiki kwa wiki"]}
        body={[
          "A stage-based information guide. Your care provider knows your pregnancy best.",
          "Mwongozo wa taarifa kwa kila hatua. Mhudumu wako wa afya anaujua ujauzito wako vizuri zaidi.",
        ]}
        icon={iPregnancy}
      />
      <WeekGuide />
      <Rows
        heading={["Your pregnancy resources", "Rasilimali za ujauzito wako"]}
        items={[
          {
            to: "/app/antenatal",
            icon: iCalendar,
            tile: "bg-lavender",
            title: ["Antenatal planner", "Mpango wa kliniki"],
            sub: ["Plan and remember clinic visits", "Panga na kumbuka mahudhurio ya kliniki"],
          },
          notesRow,
          {
            to: "/app/postnatal",
            icon: iHeart,
            tile: "bg-pink",
            title: ["After birth", "Baada ya kujifungua"],
            sub: ["Recovery and support", "Kupona na msaada"],
          },
          findCare,
        ]}
      />
    </>
  );
}

export function AntenatalIntro() {
  const text = useAppText();
  return (
    <>
      <Hero
        tone="lavender"
        title={["Care visits are important", "Mahudhurio ya kliniki ni muhimu"]}
        body={[
          "Plan visits using the advice of your qualified healthcare provider.",
          "Panga mahudhurio kwa ushauri wa mhudumu wako wa afya aliyehitimu.",
        ]}
        icon={iCalendar}
      />
      <Rows
        heading={["Plan and prepare", "Panga na jiandae"]}
        items={[
          {
            ...notesRow,
            title: ["Questions to ask", "Maswali ya kuuliza"],
            sub: [
              "Save symptoms, concerns and observations",
              "Hifadhi dalili, wasiwasi na uchunguzi",
            ],
          },
          {
            to: "/app/pregnancy",
            icon: iPregnancy,
            tile: "bg-pink",
            title: ["Pregnancy journey", "Safari ya ujauzito"],
            sub: ["Week-by-week information", "Taarifa za kila wiki"],
          },
          findCare,
        ]}
      />
      <Note>
        {text(
          "Guidance here is not a substitute for medical care.",
          "Mwongozo huu si mbadala wa huduma ya matibabu.",
        )}
      </Note>
    </>
  );
}

export function PostnatalIntro() {
  return (
    <>
      <Hero
        tone="pink"
        title={["Caring for you after birth", "Kukujali baada ya kujifungua"]}
        body={[
          "Recovery is personal. Find information and the right support for you.",
          "Kupona ni kwa kila mtu tofauti. Pata taarifa na msaada unaokufaa.",
        ]}
        icon={iHeart}
      />
      <Rows
        heading={["Explore after-birth care", "Huduma baada ya kujifungua"]}
        items={[
          {
            to: "/app/check-ins",
            icon: iCompanion,
            tile: "bg-lavender",
            title: ["Emotional wellbeing", "Ustawi wa hisia"],
            sub: ["Check in on how you feel", "Angalia unavyojisikia"],
          },
          {
            to: "/app/learn",
            icon: iChild,
            tile: "bg-mint",
            title: ["Breastfeeding support", "Msaada wa kunyonyesha"],
            sub: ["Information and feeding help", "Taarifa na msaada wa kulisha"],
          },
          findCare,
        ]}
      />
    </>
  );
}
