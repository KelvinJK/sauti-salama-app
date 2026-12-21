import { EMERGENCY_NUMBER } from "./device-vault";

type Copy = { en: string; sw: string };

export type CrisisLine = {
  id: "emergency" | "child_helpline" | "wlac" | "police_gender_desk" | "m_mama";
  name: Copy;
  detail: Copy;
  /** Dialable number. Empty when the service has no single number or it is not confirmed yet. */
  number: string;
  /** Shown instead of a call button when there is no number. */
  noNumber?: Copy;
};

// m-mama's public number is not confirmed yet. Set VITE_MMAMA_NUMBER once it is; until then the
// row says so and offers no call button, so nobody dials a wrong number in an emergency.
const M_MAMA_NUMBER = ((import.meta.env["VITE_MMAMA_NUMBER"] as string | undefined) ?? "").trim();

export const crisisLines: CrisisLine[] = [
  {
    id: "emergency",
    name: { en: "Emergency services", sw: "Huduma za dharura" },
    detail: { en: "Police, fire and ambulance", sw: "Polisi, zimamoto na gari la wagonjwa" },
    number: EMERGENCY_NUMBER,
  },
  {
    id: "child_helpline",
    name: { en: "C-Sema Child Helpline", sw: "Simu ya Msaada kwa Mtoto (C-Sema)" },
    detail: {
      en: "Free call, for children and anyone worried about a child",
      sw: "Simu ya bure, kwa watoto na yeyote mwenye wasiwasi kuhusu mtoto",
    },
    number: "116",
  },
  {
    id: "wlac",
    name: {
      en: "Women's Legal Aid Centre (WLAC)",
      sw: "Kituo cha Msaada wa Kisheria kwa Wanawake (WLAC)",
    },
    detail: {
      en: "Free legal help for women facing violence or abuse",
      sw: "Msaada wa kisheria bure kwa wanawake wanaokabiliwa na ukatili",
    },
    number: "0800780100",
  },
  {
    id: "police_gender_desk",
    name: { en: "Police Gender and Children Desk", sw: "Dawati la Jinsia na Watoto la Polisi" },
    detail: {
      en: "At police stations across Tanzania, to report violence against women and children",
      sw: "Katika vituo vya polisi Tanzania, kuripoti ukatili dhidi ya wanawake na watoto",
    },
    number: "",
    noNumber: {
      en: "Visit your nearest police station, or call 112",
      sw: "Nenda kituo cha polisi kilicho karibu, au piga 112",
    },
  },
  {
    id: "m_mama",
    name: { en: "m-mama emergency transport", sw: "Usafiri wa dharura wa m-mama" },
    detail: {
      en: "Transport to care for pregnant women and newborns",
      sw: "Usafiri kwenda kituo cha afya kwa wajawazito na watoto wachanga",
    },
    number: M_MAMA_NUMBER,
    noNumber: {
      en: "Number pending confirmation. Call 112 for now.",
      sw: "Namba inasubiri kuthibitishwa. Kwa sasa piga 112.",
    },
  },
];

export function formatDialNumber(number: string) {
  if (number === "0800780100") return "0800 780 100";
  return number;
}

export type DangerSignGroup = {
  id: "pregnancy" | "postnatal" | "newborn" | "child" | "mental_health" | "violence";
  title: Copy;
  action: Copy;
  signs: Copy[];
  /** Crisis lines to offer with this group, besides emergency services. */
  lines: CrisisLine["id"][];
};

// General warning signs based on WHO maternal, newborn and IMCI guidance. Clinical review pending.
export const dangerSignGroups: DangerSignGroup[] = [
  {
    id: "pregnancy",
    title: { en: "During pregnancy", sw: "Wakati wa ujauzito" },
    action: {
      en: "Go to a health facility now or call 112.",
      sw: "Nenda kituo cha afya sasa au piga 112.",
    },
    signs: [
      { en: "Bleeding from the vagina", sw: "Kutokwa na damu ukeni" },
      { en: "Severe headache or blurred vision", sw: "Maumivu makali ya kichwa au kuona ukungu" },
      { en: "Fits or convulsions", sw: "Kifafa au degedege" },
      { en: "High fever", sw: "Homa kali" },
      { en: "Baby moving less than usual", sw: "Mtoto kucheza kidogo kuliko kawaida" },
      { en: "Severe abdominal pain", sw: "Maumivu makali ya tumbo" },
    ],
    lines: ["m_mama"],
  },
  {
    id: "postnatal",
    title: { en: "After giving birth", sw: "Baada ya kujifungua" },
    action: {
      en: "Go to a health facility now or call 112.",
      sw: "Nenda kituo cha afya sasa au piga 112.",
    },
    signs: [
      {
        en: "Heavy bleeding (soaking a pad within an hour)",
        sw: "Kutokwa na damu nyingi (pedi inajaa ndani ya saa moja)",
      },
      {
        en: "Fever, or bad-smelling discharge from the vagina",
        sw: "Homa, au uchafu wenye harufu mbaya ukeni",
      },
      {
        en: "Severe headache, blurred vision or fits",
        sw: "Maumivu makali ya kichwa, kuona ukungu au degedege",
      },
      { en: "Difficulty breathing or chest pain", sw: "Kupumua kwa shida au maumivu ya kifua" },
      { en: "A painful, red or swollen leg", sw: "Mguu unaouma, mwekundu au uliovimba" },
      { en: "Severe abdominal pain", sw: "Maumivu makali ya tumbo" },
    ],
    lines: ["m_mama"],
  },
  {
    id: "newborn",
    title: { en: "Newborn baby (first month)", sw: "Mtoto mchanga (mwezi wa kwanza)" },
    action: {
      en: "Take the baby to a health facility now.",
      sw: "Mpeleke mtoto kituo cha afya sasa.",
    },
    signs: [
      { en: "Not feeding, or cannot suck", sw: "Hanyonyi, au hawezi kunyonya" },
      { en: "Fits or convulsions", sw: "Degedege" },
      { en: "Fast or difficult breathing", sw: "Anapumua haraka au kwa shida" },
      { en: "Fever, or feels very cold", sw: "Homa, au mwili ni baridi sana" },
      {
        en: "Yellow skin on the first day, or on the palms and soles",
        sw: "Ngozi ya njano siku ya kwanza, au kwenye viganja na nyayo",
      },
      {
        en: "Moves only when touched, or not at all",
        sw: "Husogea tu akiguswa, au hasogei kabisa",
      },
      { en: "Red skin or pus around the cord", sw: "Ngozi nyekundu au usaha kwenye kitovu" },
    ],
    lines: ["m_mama"],
  },
  {
    id: "child",
    title: { en: "Child under 5", sw: "Mtoto chini ya miaka 5" },
    action: {
      en: "Take the child to a health facility now.",
      sw: "Mpeleke mtoto kituo cha afya sasa.",
    },
    signs: [
      { en: "Cannot drink or breastfeed", sw: "Hawezi kunywa wala kunyonya" },
      { en: "Vomits everything", sw: "Anatapika kila kitu" },
      { en: "Fits or convulsions", sw: "Degedege" },
      { en: "Very sleepy or hard to wake", sw: "Ana usingizi mwingi au ni vigumu kumwamsha" },
      { en: "Fast or difficult breathing", sw: "Anapumua haraka au kwa shida" },
      { en: "Diarrhoea with blood, or sunken eyes", sw: "Kuhara damu, au macho yaliyozama" },
    ],
    lines: ["child_helpline"],
  },
  {
    id: "mental_health",
    title: { en: "Your mental health", sw: "Afya yako ya akili" },
    action: {
      en: "You deserve help now. If you might act on these thoughts, call 112 or go to a health facility. You can also tell someone you trust.",
      sw: "Unastahili msaada sasa. Ikiwa unaweza kutenda kulingana na mawazo haya, piga 112 au nenda kituo cha afya. Unaweza pia kumweleza mtu unayemwamini.",
    },
    signs: [
      {
        en: "Thoughts of hurting yourself or ending your life",
        sw: "Mawazo ya kujidhuru au kujiua",
      },
      { en: "Thoughts of harming your baby", sw: "Mawazo ya kumdhuru mtoto wako" },
      {
        en: "Seeing or hearing things others do not",
        sw: "Kuona au kusikia vitu ambavyo wengine hawavioni wala kuvisikia",
      },
      {
        en: "Unable to sleep, eat or care for yourself or your baby for days",
        sw: "Kushindwa kulala, kula au kujihudumia wewe au mtoto kwa siku kadhaa",
      },
    ],
    lines: [],
  },
  {
    id: "violence",
    title: { en: "Violence or abuse", sw: "Ukatili au unyanyasaji" },
    action: {
      en: "It is not your fault. If you are in danger now, call 112. Use Quick exit at the top if someone may see your screen.",
      sw: 'Si kosa lako. Ikiwa uko hatarini sasa, piga 112. Tumia "Ondoka haraka" juu ikiwa mtu anaweza kuona skrini yako.',
    },
    signs: [
      {
        en: "Someone is hurting, threatening or controlling you",
        sw: "Mtu anakuumiza, anakutishia au anakudhibiti",
      },
      { en: "You were forced into sex", sw: "Ulilazimishwa kufanya ngono" },
      { en: "You are afraid to go home", sw: "Unaogopa kurudi nyumbani" },
      { en: "A child is being hurt", sw: "Mtoto anaumizwa" },
    ],
    lines: ["police_gender_desk", "wlac", "child_helpline"],
  },
];
