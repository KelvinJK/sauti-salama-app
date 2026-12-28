// Tanzania mobile numbers: 9 digits after +255, starting with 6 or 7.
// Accepts 07XXXXXXXX, 06XXXXXXXX, 7XXXXXXXX, 255XXXXXXXXX and +255XXXXXXXXX, with spaces or dashes.

export type PhoneResult =
  { ok: true; e164: string; display: string } | { ok: false; error: { en: string; sw: string } };

export function normalizeTzPhone(input: string): PhoneResult {
  const raw = input.trim().replace(/[\s\-().]/g, "");
  if (!raw)
    return { ok: false, error: { en: "Enter your phone number.", sw: "Weka namba yako ya simu." } };
  let local: string | null = null;
  if (/^\+255\d{9}$/.test(raw)) local = raw.slice(4);
  else if (/^255\d{9}$/.test(raw)) local = raw.slice(3);
  else if (/^0\d{9}$/.test(raw)) local = raw.slice(1);
  else if (/^\d{9}$/.test(raw)) local = raw;
  if (!local)
    return {
      ok: false,
      error: {
        en: "Use a Tanzanian mobile number, for example 0712 345 678 or +255 712 345 678.",
        sw: "Tumia namba ya simu ya Tanzania, kwa mfano 0712 345 678 au +255 712 345 678.",
      },
    };
  if (!/^[67]/.test(local))
    return {
      ok: false,
      error: {
        en: "Tanzanian mobile numbers start with 06 or 07.",
        sw: "Namba za simu za Tanzania huanza na 06 au 07.",
      },
    };
  return {
    ok: true,
    e164: `+255${local}`,
    display: `+255 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`,
  };
}

export const phoneAuthEnabled = () => import.meta.env["VITE_ENABLE_PHONE_AUTH"] === "true";
