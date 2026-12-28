import { useState } from "react";
import {
  MapPin,
  Phone,
  ShieldCheck,
  Clock,
  FlaskConical,
  Search,
  Check,
  Info,
  ChevronDown,
} from "lucide-react";
import iFacility from "@/assets/sauti-icons/facility.svg";
import { Button } from "@/components/ui/button";
import { useAppText } from "@/lib/app-copy";
import { useI18n } from "@/lib/i18n";
import {
  facilityServices,
  facilityServiceCopy,
  formatPhoneHref,
  type FacilityService,
} from "@/lib/facilities";
import {
  directoryDistricts,
  hasVerifiedProvenance,
  useFacilityDirectory,
} from "@/lib/facility-directory";
import { asTopic, trackImpact } from "@/lib/track-impact";
import { zoneOfRegion } from "@/lib/impact";

const ALL = "all";

/**
 * The facility directory (Figma P19) shown on both the public /find-care page and in the app,
 * reading one source so they never disagree.
 */
export function FacilityDirectory() {
  const text = useAppText();
  const { lang } = useI18n();
  const [district, setDistrict] = useState(ALL);
  const [service, setService] = useState<FacilityService | typeof ALL>(ALL);
  const [query, setQuery] = useState("");

  const { facilities, isError, refetch } = useFacilityDirectory();

  const districts = directoryDistricts(facilities);
  const visible = (facilities ?? []).filter(
    (f) =>
      (district === ALL || f.district === district) &&
      (service === ALL || f.services.includes(service)) &&
      (!query.trim() ||
        `${f.name} ${f.district} ${f.region} ${f.address}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );

  const [open, setOpen] = useState<string | null>(null);
  const serviceLabel = (sv: string) =>
    text(
      facilityServiceCopy[sv as FacilityService]?.en ?? sv,
      facilityServiceCopy[sv as FacilityService]?.sw ?? sv,
    );
  const chip = (on: boolean) =>
    `flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60 ${on ? "bg-primary text-primary-foreground" : "bg-lavender text-primary hover:bg-accent dark:text-foreground"}`;

  // Figma P19 "Find care": search, service chips, availability note, compact facility rows that open for details.
  return (
    <>
      <label htmlFor="care-search" className="sr-only">
        {text("Search facilities", "Tafuta vituo")}
      </label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-primary"
          aria-hidden
        />
        <input
          id="care-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={text("Search by name or area", "Tafuta kwa jina au eneo")}
          className="h-[52px] w-full rounded-[14px] border-0 bg-lavender/70 pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
        />
      </div>

      <div
        className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
        role="group"
        aria-label={text("Filter by service", "Chuja kwa huduma")}
      >
        <button
          type="button"
          aria-pressed={service === ALL}
          onClick={() => setService(ALL)}
          className={chip(service === ALL)}
        >
          {service === ALL && <Check className="size-4" aria-hidden />}
          {text("All services", "Huduma zote")}
        </button>
        {facilityServices.map((sv) => (
          <button
            key={sv}
            type="button"
            aria-pressed={service === sv}
            onClick={() => setService(sv)}
            className={chip(service === sv)}
          >
            {service === sv && <Check className="size-4" aria-hidden />}
            {serviceLabel(sv)}
          </button>
        ))}
      </div>

      <label className="mt-4 grid gap-1.5 text-sm font-semibold text-plum dark:text-foreground">
        {text("District", "Wilaya")}
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="h-11 rounded-[14px] border bg-card px-3 text-base font-normal text-foreground"
        >
          <option value={ALL}>{text("All districts", "Wilaya zote")}</option>
          {districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </label>

      <p className="mt-5 flex items-start gap-2.5 rounded-[14px] bg-cream p-3.5 text-[15px] font-semibold text-plum dark:text-foreground">
        <Info className="mt-0.5 size-5 shrink-0 text-primary dark:text-foreground" aria-hidden />
        {text(
          "Verified means we checked the details. It does not mean the facility is open or has space right now — call first if you can.",
          "Imethibitishwa ina maana tulikagua taarifa. Haimaanishi kituo kiko wazi au kina nafasi sasa hivi — piga simu kwanza ukiweza.",
        )}
      </p>

      {isError && (
        <div className="py-8">
          <p className="mb-3 text-muted-foreground">
            {text(
              "The directory could not be loaded. Please try again.",
              "Orodha haikuweza kupakiwa. Tafadhali jaribu tena.",
            )}
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            {text("Try again", "Jaribu tena")}
          </Button>
        </div>
      )}

      {!isError && (facilities ?? []).length === 0 && (
        <div className="mt-6 rounded-[18px] border bg-card p-6">
          <MapPin className="mb-4 h-9 w-9 text-teal" />
          <h2 className="text-xl font-bold">
            {text("No verified facilities listed yet", "Bado hakuna vituo vilivyothibitishwa")}
          </h2>
          <p className="mt-3 max-w-xl text-muted-foreground">
            {text(
              "We only publish facilities after their details have been verified. The directory will grow as verification is completed.",
              "Tunachapisha vituo tu baada ya taarifa kuthibitishwa. Orodha itakua kadri uthibitishaji unavyokamilika.",
            )}
          </p>
        </div>
      )}

      {(facilities ?? []).length > 0 && (
        <p role="status" className="mt-6 mb-3 text-sm font-semibold text-muted-foreground">
          {visible.length === 0
            ? district !== ALL
              ? text(
                  `No facilities listed in ${district} yet. Try another district, or call 112 in an emergency.`,
                  `Bado hakuna vituo vilivyoorodheshwa ${district}. Jaribu wilaya nyingine, au piga 112 katika dharura.`,
                )
              : text(
                  "No facilities match these filters. Try a different district or service.",
                  "Hakuna kituo kinacholingana na vichujio hivi. Jaribu wilaya au huduma nyingine.",
                )
            : text(
                `${visible.length} ${visible.length === 1 ? "facility" : "facilities"}`,
                `Vituo ${visible.length}`,
              )}
        </p>
      )}

      <ul className="grid gap-3 md:grid-cols-2 md:items-start">
        {visible.map((f) => {
          const isOpen = open === f.id;
          const bodyId = `facility-${f.id}`;
          return (
            <li key={f.id} className="rounded-[18px] border bg-card">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={bodyId}
                onClick={() => {
                  if (!isOpen)
                    trackImpact({
                      event_type: "facility_viewed",
                      topic: service === ALL ? undefined : asTopic(service),
                      region: zoneOfRegion(f.region),
                      language: lang,
                    });
                  setOpen(isOpen ? null : f.id);
                }}
                className="flex w-full items-center gap-3.5 rounded-[18px] p-3.5 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60"
              >
                <img
                  src={iFacility}
                  alt=""
                  width={46}
                  height={46}
                  className="size-[46px] shrink-0"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-snug text-plum dark:text-foreground">
                    {f.name}
                  </span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                    <span>
                      {f.district}, {f.region}
                    </span>
                    {f.is_example ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2 py-0.5 font-semibold text-foreground">
                        <FlaskConical className="size-3.5" aria-hidden />
                        {text("Example (pilot)", "Mfano (majaribio)")}
                      </span>
                    ) : hasVerifiedProvenance(f) ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 font-semibold text-foreground">
                        <ShieldCheck className="size-3.5" aria-hidden />
                        {text("Verified", "Imethibitishwa")}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-semibold text-foreground">
                        <Info className="size-3.5" aria-hidden />
                        {text("Not yet verified", "Bado haijathibitishwa")}
                      </span>
                    )}
                  </span>
                </span>
                <ChevronDown
                  className={`size-5 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden
                />
              </button>
              <div id={bodyId} hidden={!isOpen} className="space-y-3 px-4 pb-5">
                {f.address && (
                  <p className="flex items-start gap-2 text-[15px]">
                    <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    {f.address}
                  </p>
                )}
                {f.hours && (
                  <p className="flex items-start gap-2 text-[15px]">
                    <Clock className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                    {f.hours}
                  </p>
                )}
                <div>
                  <p className="mb-2 text-sm font-semibold text-plum dark:text-foreground">
                    {text("Services", "Huduma")}
                  </p>
                  <ul className="flex flex-wrap gap-1.5">
                    {f.services.map((sv) => (
                      <li key={sv} className="rounded-full border px-3 py-1 text-[13px]">
                        {serviceLabel(sv)}
                      </li>
                    ))}
                  </ul>
                </div>
                {!f.is_example && (
                  <p className="text-[13px] text-muted-foreground">
                    {hasVerifiedProvenance(f)
                      ? `${text("Checked", "Imethibitishwa")} ${f.verified_at?.slice(0, 10)} · ${f.verified_by} · ${f.verification_source}`
                      : text(
                          "Details from public sources. Call to confirm before you travel.",
                          "Taarifa kutoka vyanzo vya umma. Piga simu kuthibitisha kabla ya kusafiri.",
                        )}
                  </p>
                )}
                {f.phone && (
                  <Button asChild className="h-11 w-full">
                    <a href={formatPhoneHref(f.phone)}>
                      <Phone className="size-4" aria-hidden />
                      {text(`Call ${f.phone}`, `Piga ${f.phone}`)}
                    </a>
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
