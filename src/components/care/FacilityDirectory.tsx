import { useState } from "react";
import { MapPin, Phone, ShieldCheck, Clock, FlaskConical, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAppText } from "@/lib/app-copy";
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
  type DirectoryFacility,
} from "@/lib/facility-directory";
import { EMERGENCY_NUMBER } from "@/lib/device-vault";

const ALL = "all";

function StatusBadge({ f }: { f: DirectoryFacility }) {
  const text = useAppText();
  if (f.is_example)
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-peach px-2.5 py-0.5 text-xs font-semibold">
        <FlaskConical className="h-3.5 w-3.5" aria-hidden />
        {text("Example facility (pilot)", "Kituo cha mfano (majaribio)")}
      </span>
    );
  if (hasVerifiedProvenance(f))
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-mint px-2.5 py-0.5 text-xs font-semibold">
        <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
        {text("Verified", "Imethibitishwa")}
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold">
      <Info className="h-3.5 w-3.5" aria-hidden />
      {text("Not yet verified", "Bado haijathibitishwa")}
    </span>
  );
}

function Provenance({ f }: { f: DirectoryFacility }) {
  const text = useAppText();
  if (f.is_example) return null;
  if (hasVerifiedProvenance(f)) {
    return (
      <p className="mt-2 text-[13px] text-muted-foreground">
        {text("Checked", "Imethibitishwa")} {f.verified_at?.slice(0, 10)} · {f.verified_by} ·{" "}
        {f.verification_source}
      </p>
    );
  }
  return (
    <p className="mt-2 text-[13px] text-muted-foreground">
      {text(
        "Details from public sources. Call to confirm before you travel.",
        "Taarifa kutoka vyanzo vya umma. Piga simu kuthibitisha kabla ya kusafiri.",
      )}
    </p>
  );
}

/** The facility directory shown on both the public /find-care page and in the app. */
export function FacilityDirectory() {
  const text = useAppText();
  const [district, setDistrict] = useState(ALL);
  const [service, setService] = useState<FacilityService | typeof ALL>(ALL);
  const [query, setQuery] = useState("");
  const { facilities, isError, refetch } = useFacilityDirectory();

  const districts = directoryDistricts(facilities);
  const q = query.trim().toLowerCase();
  const visible = facilities.filter(
    (f) =>
      (district === ALL || f.district === district) &&
      (service === ALL || f.services.includes(service)) &&
      (!q || `${f.name} ${f.district} ${f.region} ${f.address}`.toLowerCase().includes(q)),
  );

  return (
    <div>
      <label className="mb-3 grid gap-1 text-sm font-semibold">
        {text("Search", "Tafuta")}
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={text("Name, district or area", "Jina, wilaya au eneo")}
          className="h-11 text-base font-normal"
        />
      </label>
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-semibold">
          {text("District", "Wilaya")}
          <select
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-base font-normal"
          >
            <option value={ALL}>{text("All districts", "Wilaya zote")}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-semibold">
          {text("Service", "Huduma")}
          <select
            value={service}
            onChange={(e) => setService(e.target.value as FacilityService | typeof ALL)}
            className="h-11 rounded-lg border border-input bg-background px-3 text-base font-normal"
          >
            <option value={ALL}>{text("All services", "Huduma zote")}</option>
            {facilityServices.map((s) => (
              <option key={s} value={s}>
                {text(facilityServiceCopy[s].en, facilityServiceCopy[s].sw)}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isError && (
        <div className="mb-6 rounded-lg border p-4">
          <p className="mb-3 text-muted-foreground">
            {text(
              "The latest list could not be loaded, so you are seeing a saved copy.",
              "Orodha mpya haikuweza kupakiwa, kwa hiyo unaona nakala iliyohifadhiwa.",
            )}
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            {text("Try again", "Jaribu tena")}
          </Button>
        </div>
      )}

      <p role="status" className="mb-3 text-sm text-muted-foreground">
        {text(
          `${visible.length} ${visible.length === 1 ? "facility" : "facilities"}`,
          `Vituo ${visible.length}`,
        )}
      </p>

      {visible.length === 0 && (
        <div className="rounded-lg border border-dashed p-6">
          <p className="font-bold">
            {district !== ALL
              ? text(
                  `No facilities listed in ${district} yet`,
                  `Bado hakuna vituo vilivyoorodheshwa ${district}`,
                )
              : text(
                  "No facilities match these filters",
                  "Hakuna kituo kinacholingana na vichujio hivi",
                )}
          </p>
          <p className="mt-1 text-muted-foreground">
            {text(
              "Try another district or service. In an emergency, call",
              "Jaribu wilaya au huduma nyingine. Katika dharura, piga",
            )}{" "}
            <a className="font-semibold underline" href={`tel:${EMERGENCY_NUMBER}`}>
              {EMERGENCY_NUMBER}
            </a>
            .
          </p>
        </div>
      )}

      <ul className="grid gap-4">
        {visible.map((f) => (
          <li key={f.id} className="rounded-2xl border p-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold">{f.name}</h2>
              <StatusBadge f={f} />
            </div>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0" aria-hidden />
              {f.district}, {f.region}
              {f.address ? ` — ${f.address}` : ""}
            </p>
            {f.hours && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="h-4 w-4 shrink-0" aria-hidden />
                {f.hours}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {f.services.map((s) => (
                <span key={s} className="rounded-full border px-2.5 py-0.5 text-xs">
                  {text(
                    facilityServiceCopy[s as FacilityService]?.en ?? s,
                    facilityServiceCopy[s as FacilityService]?.sw ?? s,
                  )}
                </span>
              ))}
            </div>
            <Provenance f={f} />
            {f.phone && (
              <Button asChild variant="outline" className="mt-4 min-h-11">
                <a
                  href={formatPhoneHref(f.phone)}
                  aria-label={`${text("Call", "Piga")} ${f.name}, ${f.phone}`}
                >
                  <Phone className="h-4 w-4" aria-hidden />
                  {f.phone}
                </a>
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
