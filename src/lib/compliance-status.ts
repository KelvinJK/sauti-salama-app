// Tanzania Personal Data Protection Act, 2022: status shown on /privacy and /data-protection.
// Update these when the Personal Data Protection Commission (PDPC) grants them; the pages
// change wording automatically. Do not mark anything granted before it is.
export type PdpcStep = "not_yet" | "applied" | "granted";

export const COMPLIANCE = {
  /** Registration of Sauti Salama as a data controller with the PDPC. */
  pdpcRegistration: "not_yet" as PdpcStep,
  /** PDPC authorization to transfer personal data outside Tanzania (hosting in Ireland). */
  crossBorderAuthorization: "not_yet" as PdpcStep,
  /** Where account data is stored and processed. */
  hosting: {
    database: "Supabase, European Union (Ireland, eu-west-1)",
    servers: "Vercel, Dublin, Ireland (dub1)",
  },
} as const;

export function stepText(step: PdpcStep, what: { en: string; sw: string }) {
  switch (step) {
    case "granted":
      return { en: `${what.en}: granted.`, sw: `${what.sw}: imetolewa.` };
    case "applied":
      return {
        en: `${what.en}: applied for, decision pending.`,
        sw: `${what.sw}: maombi yamewasilishwa, uamuzi unasubiriwa.`,
      };
    default:
      return {
        en: `${what.en}: not yet granted. Sauti Salama runs as a pilot until it is.`,
        sw: `${what.sw}: bado haijatolewa. Sauti Salama inaendeshwa kama majaribio hadi itakapotolewa.`,
      };
  }
}
