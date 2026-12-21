import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SHOW_EXAMPLE_FACILITIES } from "./feature-flags";
import type { Facility } from "./facilities";

export type DirectoryFacility = Facility & { hours: string; is_example: boolean };

// Every Dar es Salaam district is offered in the filter, even before a facility there is listed,
// so people in Kigamboni see an honest "none listed yet" instead of their district missing.
export const DAR_ES_SALAAM_DISTRICTS = [
  "Ilala",
  "Kigamboni",
  "Kinondoni",
  "Temeke",
  "Ubungo",
] as const;

const NO_PROVENANCE = { verified_at: null, verified_by: null, verification_source: null };

/** A "Verified" badge needs a date, who checked it and where the details came from. */
export function hasVerifiedProvenance(
  f: Pick<Facility, "verified" | "verified_at" | "verified_by" | "verification_source">,
) {
  return Boolean(
    f.verified && f.verified_at && f.verified_by?.trim() && f.verification_source?.trim(),
  );
}

export function directoryDistricts(facilities: Pick<Facility, "district">[]) {
  return [...new Set([...DAR_ES_SALAAM_DISTRICTS, ...facilities.map((f) => f.district)])].sort();
}

// Shown when the database has no rows (or is unreachable from a preview). Maternal and child care
// facilities only: specialty institutes such as JKCI (cardiac) and MOI (orthopaedic) are left out.
// Their details come from public sources and have no recorded verification yet.
export const FALLBACK_FACILITIES: DirectoryFacility[] = [
  {
    id: "real-mnh",
    name: "Muhimbili National Hospital (Upanga)",
    district: "Ilala",
    region: "Dar es Salaam",
    address: "Malik Road / Kalenga Street, Upanga Magharibi",
    phone: "+255 22 215 1367",
    services: ["maternity", "antenatal", "postnatal", "child_health", "emergency", "nutrition"],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-mloganzila",
    name: "Muhimbili National Hospital - Mloganzila",
    district: "Ubungo",
    region: "Dar es Salaam",
    address: "Mloganzila",
    phone: "+255 222 215 701",
    services: ["maternity", "antenatal", "postnatal", "child_health", "emergency"],
    verified: true,
    hours: "24 hours (Emergency)",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-agakhan",
    name: "Aga Khan Hospital, Dar es Salaam",
    district: "Ilala",
    region: "Dar es Salaam",
    address: "Ocean Road / Barack Obama Drive, Ufukoni Street",
    phone: "+255 22 211 5151",
    services: [
      "maternity",
      "antenatal",
      "postnatal",
      "child_health",
      "family_planning",
      "emergency",
      "nutrition",
    ],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-ccbrt",
    name: "CCBRT Hospital",
    district: "Kinondoni",
    region: "Dar es Salaam",
    address: "Off Kimweri Road, Plot 1409/1, Msasani",
    phone: "+255 699 990 000",
    services: ["maternity", "antenatal", "postnatal", "child_health", "emergency"],
    verified: true,
    hours: "24 hours (Private clinic)",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-amana",
    name: "Amana Regional Referral Hospital",
    district: "Ilala",
    region: "Dar es Salaam",
    address: "Uhuru Street, Ilala",
    phone: "+255 22 286 1902",
    services: [
      "maternity",
      "antenatal",
      "postnatal",
      "child_health",
      "emergency",
      "family_planning",
    ],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-temeke",
    name: "Temeke Regional Referral Hospital",
    district: "Temeke",
    region: "Dar es Salaam",
    address: "12 Sungwi Street, Temeke",
    phone: "+255 758 908 110",
    services: [
      "maternity",
      "antenatal",
      "postnatal",
      "child_health",
      "emergency",
      "family_planning",
    ],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-mwananyamala",
    name: "Mwananyamala Regional Referral Hospital",
    district: "Kinondoni",
    region: "Dar es Salaam",
    address: "Mwananyamala / Msisiri B, Kinondoni",
    phone: "+255 766 857 799",
    services: ["maternity", "antenatal", "postnatal", "child_health", "emergency", "nutrition"],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-regency",
    name: "Regency Medical Centre",
    district: "Ilala",
    region: "Dar es Salaam",
    address: "Aly Khan Road, West Upanga",
    phone: "+255 22 215 0500",
    services: ["maternity", "antenatal", "emergency", "child_health"],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-saifee",
    name: "Saifee Hospital Tanzania",
    district: "Kinondoni",
    region: "Dar es Salaam",
    address: "Ali Hassan Mwinyi Road, Ada Estate, Oysterbay",
    phone: "+255 747 535 353",
    services: ["maternity", "antenatal", "postnatal", "child_health", "emergency", "nutrition"],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-kairuki",
    name: "Kairuki Hospital",
    district: "Kinondoni",
    region: "Dar es Salaam",
    address: "Chwaku Street / Plot 322, Mikocheni, Regent Estate",
    phone: "+255 653 723 707",
    services: [
      "maternity",
      "antenatal",
      "postnatal",
      "child_health",
      "family_planning",
      "emergency",
    ],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-hindu",
    name: "Shree Hindu Mandal Hospital",
    district: "Ilala",
    region: "Dar es Salaam",
    address: "India Street / Hindu Mandal Street, Kisutu",
    phone: "+255 748 519 000",
    services: [
      "maternity",
      "antenatal",
      "postnatal",
      "child_health",
      "emergency",
      "family_planning",
    ],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-rugambwa",
    name: "Cardinal Rugambwa Hospital",
    district: "Ilala",
    region: "Dar es Salaam",
    address: "Ukonga, Mwembe Madafu",
    phone: "+255 22 284 3199",
    services: [
      "maternity",
      "antenatal",
      "postnatal",
      "child_health",
      "emergency",
      "family_planning",
    ],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-london",
    name: "London Health Centre",
    district: "Kinondoni",
    region: "Dar es Salaam",
    address: "Kimweri Avenue, Msasani",
    phone: "+255 739 542 542",
    services: ["maternity", "antenatal", "child_health", "emergency", "nutrition"],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
  {
    id: "real-lugalo",
    name: "Lugalo Military Hospital",
    district: "Kinondoni",
    region: "Dar es Salaam",
    address: "Kawe / Bagamoyo Road, Ukwamani",
    phone: "+255 22 292 7568",
    services: ["maternity", "antenatal", "postnatal", "child_health", "emergency"],
    verified: true,
    hours: "24 hours",
    is_example: false,
    created_at: "",
    ...NO_PROVENANCE,
  },
];

/** The one facility source for both the public /find-care page and the app directory. */
export function useFacilityDirectory() {
  const query = useQuery({
    queryKey: ["facilities"],
    queryFn: async () => {
      let q = supabase.from("facilities").select("*").order("district").order("name");
      if (!SHOW_EXAMPLE_FACILITIES) q = q.eq("is_example", false);
      const { data, error } = await q;
      if (error) throw error;
      return data as unknown as DirectoryFacility[];
    },
  });
  const facilities = query.data && query.data.length > 0 ? query.data : FALLBACK_FACILITIES;
  return { ...query, facilities };
}
