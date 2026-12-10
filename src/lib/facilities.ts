import { z } from 'zod';
import { apiRequest } from './sauti-api';

export const facilityServices = ['maternity', 'antenatal', 'postnatal', 'family_planning', 'child_health', 'nutrition', 'emergency'] as const;
export type FacilityService = (typeof facilityServices)[number];

export const facilityServiceCopy: Record<FacilityService, { en: string; sw: string }> = {
  maternity: { en: 'Maternity & delivery', sw: 'Wakunga na kujifungua' },
  antenatal: { en: 'Antenatal clinic', sw: 'Kliniki ya ujauzito' },
  postnatal: { en: 'Postnatal care', sw: 'Huduma baada ya kujifungua' },
  family_planning: { en: 'Family planning', sw: 'Uzazi wa mpango' },
  child_health: { en: 'Child health', sw: 'Afya ya mtoto' },
  nutrition: { en: 'Nutrition support', sw: 'Msaada wa lishe' },
  emergency: { en: 'Emergency care', sw: 'Huduma za dharura' },
};

export const facilitySchema = z.object({
  name: z.string().trim().min(1).max(160),
  district: z.string().trim().min(1).max(80),
  region: z.string().trim().min(1).max(80),
  address: z.string().trim().max(240).default(''),
  phone: z.string().trim().max(40).default(''),
  services: z.array(z.enum(facilityServices)).min(1).max(facilityServices.length),
  verified: z.boolean(),
});

export type Facility = z.infer<typeof facilitySchema> & { id: string; created_at: string; hours: string; is_example: boolean };

type ApiFacility = {
  id: string; name: string; district: string; region: string; address: string; phone: string; hours: string;
  services: FacilityService[]; verified: boolean; isExample: boolean; createdAt: string;
};

export function toFacility(f: ApiFacility): Facility {
  return {
    id: f.id, name: f.name, district: f.district, region: f.region, address: f.address, phone: f.phone,
    hours: f.hours, services: f.services, verified: f.verified, is_example: f.isExample, created_at: f.createdAt,
  };
}

/** Public directory: the API returns verified facilities only, sorted by name. */
export async function fetchPublicFacilities(includeExample: boolean): Promise<Facility[]> {
  const rows = await apiRequest<ApiFacility[]>(`/facilities${includeExample ? '?includeExample=true' : ''}`);
  return rows.map(toFacility);
}

export async function fetchAdminFacilities(): Promise<Facility[]> {
  return (await apiRequest<ApiFacility[]>('/admin/facilities', { auth: true })).map(toFacility);
}

export async function createFacility(input: z.input<typeof facilitySchema>): Promise<Facility> {
  const data = facilitySchema.parse(input);
  return toFacility(await apiRequest<ApiFacility>('/admin/facilities', { auth: true, method: 'POST', body: JSON.stringify(data) }));
}

export async function setFacilityVerified(id: string, verified: boolean): Promise<Facility> {
  return toFacility(await apiRequest<ApiFacility>(`/admin/facilities/${encodeURIComponent(id)}/verify`, {
    auth: true, method: 'PATCH', body: JSON.stringify({ verified }),
  }));
}

export async function deleteFacility(id: string): Promise<void> {
  await apiRequest(`/admin/facilities/${encodeURIComponent(id)}`, { auth: true, method: 'DELETE' });
}

export function formatPhoneHref(phone: string) {
  const cleaned = phone.replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}
