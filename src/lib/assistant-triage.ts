import type { Lang } from "./i18n";

export type UrgentKind = "self_harm" | "violence" | "maternal" | "newborn" | "child" | "general";

// Common Kiswahili words that rarely appear in English health questions.
const SWAHILI_MARKERS = [
  "na",
  "ya",
  "wa",
  "kwa",
  "ni",
  "nini",
  "je",
  "mimi",
  "nina",
  "sina",
  "siwezi",
  "nataka",
  "naweza",
  "mtoto",
  "mama",
  "damu",
  "homa",
  "ujauzito",
  "mjamzito",
  "wiki",
  "hedhi",
  "kujifungua",
  "maumivu",
  "lishe",
  "kliniki",
  "tumbo",
  "kichwa",
  "jinsi",
  "gani",
  "lini",
  "kwanini",
  "kwa nini",
  "sana",
  "baada",
  "kabla",
  "yangu",
  "wangu",
  "changu",
  "kunyonyesha",
  "mume",
  "ananipiga",
  "nyumbani",
  "msaada",
  "afya",
  "mpango",
  "uzazi",
];
const ENGLISH_MARKERS = [
  "the",
  "is",
  "are",
  "what",
  "how",
  "when",
  "why",
  "my",
  "i",
  "can",
  "should",
  "do",
  "does",
  "and",
  "of",
  "to",
  "in",
  "baby",
  "pregnant",
  "pregnancy",
  "week",
  "period",
  "pain",
  "help",
  "have",
];

function words(q: string) {
  return q
    .toLowerCase()
    .normalize("NFKC")
    .split(/[^a-z\u00c0-\u024f']+/)
    .filter(Boolean);
}

/** Answer in the language the question was written in; fall back to the app language when unclear. */
export function detectQuestionLang(question: string, uiLang: Lang): Lang {
  const w = words(question);
  const joined = ` ${w.join(" ")} `;
  const sw = SWAHILI_MARKERS.filter((m) => joined.includes(` ${m} `)).length;
  const en = ENGLISH_MARKERS.filter((m) => joined.includes(` ${m} `)).length;
  if (sw > en) return "sw";
  if (en > sw) return "en";
  return uiLang;
}

// Ordered by urgency: the first group that matches decides the response.
const URGENT_PATTERNS: Array<{ kind: UrgentKind; patterns: string[] }> = [
  {
    kind: "self_harm",
    patterns: [
      "kill myself",
      "end my life",
      "suicide",
      "suicidal",
      "want to die",
      "better off dead",
      "hurt myself",
      "harm myself",
      "self harm",
      "self-harm",
      "cut myself",
      "no reason to live",
      "harm my baby",
      "hurt my baby",
      "kujiua",
      "nijiue",
      "nataka kufa",
      "kujidhuru",
      "nijidhuru",
      "sitaki kuishi",
      "kumdhuru mtoto",
      "dont want to live",
      "don't want to live",
      "take my own life",
      "overdose",
      "kujitoa uhai",
      "kujitoa roho",
      "nimechoka kuishi",
      "kumuumiza mtoto",
    ],
  },
  {
    kind: "violence",
    patterns: [
      "hits me",
      "beats me",
      "beat me",
      "hit me",
      "hurts me",
      "abuse",
      "abusive",
      "raped",
      "rape",
      "forced me",
      "forced sex",
      "threatens me",
      "threatened me",
      "afraid of my husband",
      "afraid of my partner",
      "domestic violence",
      "violence",
      "ananipiga",
      "alinipiga",
      "kunipiga",
      "ubakaji",
      "amenibaka",
      "alinibaka",
      "kunibaka",
      "kubakwa",
      "nilibakwa",
      "amebakwa",
      "alibakwa",
      "nimebakwa",
      "ukatili",
      "unyanyasaji",
      "ananitishia",
      "alinilazimisha",
      "ananilazimisha",
      "naogopa mume",
      "naogopa mpenzi",
    ],
  },
  {
    kind: "newborn",
    patterns: [
      "baby not feeding",
      "baby is not feeding",
      "not breastfeeding",
      "cannot suck",
      "can't suck",
      "baby fits",
      "baby convuls",
      "baby breathing fast",
      "baby yellow",
      "baby is cold",
      "baby very cold",
      "baby not moving",
      "cord pus",
      "umbilical",
      "mtoto hanyonyi",
      "hawezi kunyonya",
      "mtoto ana degedege",
      "mtoto mchanga ana degedege",
      "newborn has fits",
      "newborn convuls",
      "newborn is not breathing",
      "newborn not breathing",
      "mtoto anapumua haraka",
      "mtoto njano",
      "mtoto baridi",
      "kitovu usaha",
      "usaha kitovu",
      "mtoto hasogei",
    ],
  },
  {
    // Child under 5: WHO IMCI general danger signs.
    kind: "child",
    patterns: [
      "child cannot drink",
      "child can't drink",
      "cannot drink or breastfeed",
      "can't drink or breastfeed",
      "vomits everything",
      "vomiting everything",
      "child has fits",
      "child is having fits",
      "child convuls",
      "toddler convuls",
      "child is very sleepy",
      "hard to wake",
      "difficult to wake",
      "chest indrawing",
      "sunken eyes",
      "blood in stool",
      "diarrhoea with blood",
      "diarrhea with blood",
      "stiff neck",
      "hawezi kunywa",
      "anatapika kila kitu",
      "mtoto ana usingizi mwingi",
      "vigumu kumwamsha",
      "macho yamezama",
      "anaharisha damu",
      "kuharisha damu",
      "shingo ngumu",
      "kifua kinabonyea",
    ],
  },
  {
    kind: "maternal",
    patterns: [
      "bleeding",
      "heavy bleeding",
      "soaking a pad",
      "blood clots",
      "fits",
      "convulsion",
      "seizure",
      "blurred vision",
      "severe headache",
      "severe pain",
      "high fever",
      "fever after birth",
      "fever after delivery",
      "smelly discharge",
      "foul smell",
      "baby not moving",
      "baby moving less",
      "water broke",
      "can't breathe",
      "cannot breathe",
      "unconscious",
      "chest pain",
      "swollen leg",
      "damu nyingi",
      "kutokwa damu",
      "natokwa damu",
      "degedege",
      "kifafa",
      "kuona ukungu",
      "maumivu makali",
      "homa kali",
      "homa baada ya kujifungua",
      "harufu mbaya",
      "mtoto hachezi",
      "mtoto acheza kidogo",
      "chupa imepasuka",
      "siwezi kupumua",
      "amezimia",
      "kuzimia",
      "maumivu ya kifua",
    ],
  },
  { kind: "general", patterns: ["emergency", "urgent", "dharura"] },
];

export function detectUrgent(question: string): UrgentKind | null {
  // Patterns must start at a word boundary, so "fits" does not match "benefits".
  const q = ` ${question
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^a-z\u00c0-\u024f'’-]+/g, " ")
    .replace(/’/g, "'")} `;
  for (const group of URGENT_PATTERNS) {
    if (group.patterns.some((p) => q.includes(` ${p}`))) return group.kind;
  }
  return null;
}

type Copy = Record<Lang, string>;

export const urgentResponses: Record<UrgentKind, Copy> = {
  self_harm: {
    en: "Thank you for telling me. You deserve support right now. If you might act on these thoughts, call 112 or go to the nearest health facility now. If you can, stay with someone you trust and tell them how you feel. A health worker can help, and you do not have to face this alone.",
    sw: "Asante kwa kunieleza. Unastahili msaada sasa hivi. Ikiwa unaweza kutenda kulingana na mawazo haya, piga 112 au nenda kituo cha afya kilicho karibu sasa. Ikiwezekana, kaa na mtu unayemwamini na umweleze unavyojisikia. Mhudumu wa afya anaweza kukusaidia, na hauko peke yako.",
  },
  violence: {
    en: "It is not your fault, and help is available. If you are in danger now, call 112. You can report to the Gender and Children Desk at any police station, call the Women's Legal Aid Centre free on 0800 780 100, or call 116 if a child is at risk. If someone may see this screen, use Quick exit at the top.",
    sw: 'Si kosa lako, na msaada upo. Ikiwa uko hatarini sasa, piga 112. Unaweza kuripoti kwenye Dawati la Jinsia na Watoto katika kituo chochote cha polisi, kupiga Kituo cha Msaada wa Kisheria kwa Wanawake bure kwa 0800 780 100, au kupiga 116 ikiwa mtoto yuko hatarini. Ikiwa mtu anaweza kuona skrini hii, tumia "Ondoka haraka" juu.',
  },
  newborn: {
    en: "These can be danger signs in a newborn. Take the baby to the nearest health facility now, or call 112. Do not wait.",
    sw: "Hizi zinaweza kuwa dalili za hatari kwa mtoto mchanga. Mpeleke mtoto kituo cha afya kilicho karibu sasa, au piga 112. Usisubiri.",
  },
  child: {
    en: "These can be danger signs in a young child. Take the child to the nearest health facility now, or call 112. Keep breastfeeding or giving fluids on the way if the child can drink.",
    sw: "Hizi zinaweza kuwa dalili za hatari kwa mtoto mdogo. Mpeleke mtoto kituo cha afya kilicho karibu sasa, au piga 112. Endelea kunyonyesha au kumpa vinywaji njiani ikiwa anaweza kunywa.",
  },
  maternal: {
    en: "This sounds urgent. Go to the nearest health facility now or call 112. Do not wait.",
    sw: "Hii inaonekana ni dharura. Nenda kituo cha afya kilicho karibu sasa au piga 112. Usisubiri.",
  },
  general: {
    en: "If this is an emergency, call 112 or go to the nearest health facility now.",
    sw: "Ikiwa hii ni dharura, piga 112 au nenda kituo cha afya kilicho karibu sasa.",
  },
};
