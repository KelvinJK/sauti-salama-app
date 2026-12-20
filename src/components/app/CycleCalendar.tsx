import * as React from "react";
import { format } from "date-fns";
import { DayPicker, type DayButtonProps } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import glyphCalendar from "@/assets/sauti-icons/glyph-calendar.svg";
import glyphInfo from "@/assets/sauti-icons/glyph-info.svg";

const noon = (iso: string) => new Date(`${iso}T12:00:00`);

// Day cell from Figma P07 "Cycle calendar": rounded square, pink for a logged period day,
// lavender for an estimated one, filled purple when selected. 44px tall for touch.
function CycleDayButton({ day: _day, modifiers, className, ...props }: DayButtonProps) {
  const ref = React.useRef<HTMLButtonElement>(null);
  const focused = modifiers["focused"];
  React.useEffect(() => {
    if (focused) ref.current?.focus();
  }, [focused]);
  return (
    <button
      ref={ref}
      {...props}
      data-period={modifiers["period"] || undefined}
      data-estimated={(modifiers["estimated"] && !modifiers["period"]) || undefined}
      data-logged={(modifiers["logged"] && !modifiers["period"]) || undefined}
      data-today={(modifiers["today"] && !modifiers["selected"]) || undefined}
      data-selected={modifiers["selected"] || undefined}
      className={cn(
        "relative mx-auto flex h-11 w-full max-w-11 items-center justify-center rounded-xl text-[15px] font-medium text-foreground outline-none transition-colors",
        "hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/60",
        "data-[estimated]:bg-lavender data-[period]:bg-pink",
        "data-[logged]:after:absolute data-[logged]:after:bottom-1 data-[logged]:after:size-1.5 data-[logged]:after:rounded-full data-[logged]:after:bg-primary data-[logged]:after:content-['']",
        "data-[today]:font-bold data-[today]:text-primary data-[today]:ring-2 data-[today]:ring-inset data-[today]:ring-primary dark:data-[today]:text-foreground",
        "data-[selected]:bg-primary data-[selected]:font-bold data-[selected]:text-primary-foreground data-[selected]:ring-0 data-[selected]:after:bg-primary-foreground dark:data-[selected]:text-primary-foreground",
        className,
      )}
    />
  );
}

export function CycleCalendar({
  date,
  onDate,
  periodDates,
  loggedDates,
  estimatedDates,
  lang,
  text,
}: {
  date: string;
  onDate: (iso: string) => void;
  periodDates: string[];
  loggedDates: string[];
  estimatedDates: string[];
  lang: string;
  text: (en: string, sw: string) => string;
}) {
  const locale = lang === "sw" ? "sw-TZ" : "en-TZ";
  const navButton = cn(
    buttonVariants({ variant: "ghost" }),
    "size-11 rounded-xl p-0 [&_svg]:size-5",
  );
  return (
    <section className="min-w-0" aria-label={text("Cycle calendar", "Kalenda ya mzunguko")}>
      <DayPicker
        mode="single"
        weekStartsOn={1}
        showOutsideDays={false}
        selected={date ? noon(date) : undefined}
        onSelect={(d) => {
          if (d) onDate(format(d, "yyyy-MM-dd"));
        }}
        modifiers={{
          period: periodDates.map(noon),
          logged: loggedDates.map(noon),
          estimated: estimatedDates.map(noon),
        }}
        labels={{
          labelDayButton: (d, m) =>
            [
              d.toLocaleDateString(locale, {
                day: "numeric",
                month: "long",
                year: "numeric",
                weekday: "long",
              }),
              m["today"] && text("today", "leo"),
              m["period"]
                ? text("period day logged", "siku ya hedhi imerekodiwa")
                : m["estimated"] && text("estimated period", "makadirio ya hedhi"),
              m["logged"] && !m["period"] && text("logged", "imerekodiwa"),
              m["selected"] && text("selected", "imechaguliwa"),
            ]
              .filter(Boolean)
              .join(", "),
          labelPrevious: () => text("Previous month", "Mwezi uliopita"),
          labelNext: () => text("Next month", "Mwezi ujao"),
        }}
        formatters={{
          formatCaption: (d) => d.toLocaleDateString(locale, { month: "long", year: "numeric" }),
          formatWeekdayName: (d) => d.toLocaleDateString(locale, { weekday: "narrow" }),
        }}
        components={{
          DayButton: CycleDayButton,
          Chevron: ({ orientation }) =>
            orientation === "left" ? <ChevronLeft /> : <ChevronRight />,
        }}
        classNames={{
          root: "relative w-full",
          months: "w-full",
          month: "flex w-full flex-col gap-3",
          nav: "absolute right-0 top-0 z-10 flex gap-1",
          button_previous: navButton,
          button_next: navButton,
          month_caption: "flex h-11 items-center pr-24",
          caption_label: "text-xl font-bold text-foreground",
          month_grid: "w-full border-collapse",
          weekdays: "flex",
          weekday: "flex-1 pb-1 text-center text-sm font-semibold text-muted-foreground",
          week: "mt-1 flex w-full",
          day: "flex-1 p-0.5 text-center",
          hidden: "invisible",
        }}
      />
      <ul
        className="mt-4 flex flex-wrap gap-2 text-sm font-semibold"
        aria-label={text("Calendar key", "Ufunguo wa kalenda")}
      >
        <li className="flex items-center gap-2 rounded-full bg-pink px-3 py-1.5">
          <img src={glyphCalendar} alt="" className="size-4" />
          {text("Logged period", "Hedhi iliyorekodiwa")}
        </li>
        <li className="flex items-center gap-2 rounded-full bg-lavender px-3 py-1.5">
          <img src={glyphInfo} alt="" className="size-4" />
          {text("Estimated", "Makadirio")}
        </li>
        <li className="flex items-center gap-2 rounded-full border px-3 py-1.5">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          {text("Other log", "Rekodi nyingine")}
        </li>
      </ul>
    </section>
  );
}
