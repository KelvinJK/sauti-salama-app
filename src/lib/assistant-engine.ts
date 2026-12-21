import type { ContentReview } from "./content";
import type { Lang } from "./i18n";
import {
  detectQuestionLang,
  detectUrgent,
  urgentResponses,
  type UrgentKind,
} from "./assistant-triage";
import {
  crisisLines,
  dangerSignGroups,
  type CrisisLine,
  type DangerSignGroup,
} from "./urgent-help";
import { knowledgeChunks, type KnowledgeChunk, type KnowledgeTopic } from "./knowledge-base";
import { Retriever, tokenize, type Hit } from "./knowledge-base/retriever";

// The private assistant, in three layers that always run in this order:
//   1. crisis pre-filter (deterministic, offline): danger signs, self-harm, violence
//   2. refusal guard (deterministic, offline): diagnosis and medicine or dose requests
//   3. grounded answer: on-device bilingual retrieval (3A), or the optional server tier (3B)
// Layers 1 and 2 never reach retrieval or a language model.

export type AppPath =
  | "/app/urgent"
  | "/app/find-care"
  | "/app/nutrition"
  | "/app/pregnancy"
  | "/app/antenatal"
  | "/app/postnatal"
  | "/app/journal"
  | "/app/learn"
  | "/app/children";
export type ActionLink = { to: AppPath; label: string };
export type CrisisLineView = {
  id: CrisisLine["id"];
  name: string;
  detail: string;
  number: string;
  note?: string;
};
export type Citation = {
  n: number;
  chunk_id: string;
  doc_id: string;
  title: string;
  source_citation: string;
  review: ContentReview;
};
/** A paragraph of a grounded answer and the citation numbers it rests on. */
export type AnswerSection = { title: string | null; body: string; cites: number[] };

export type AssistantReply =
  | {
      kind: "crisis";
      lang: Lang;
      urgent: UrgentKind;
      group: DangerSignGroup["id"] | null;
      message: string;
      action: string | null;
      signs: string[];
      lines: CrisisLineView[];
      quickExit: boolean;
      links: ActionLink[];
    }
  | {
      kind: "refusal";
      lang: Lang;
      reason: "diagnosis" | "medication";
      message: string;
      links: ActionLink[];
    }
  | {
      kind: "answer";
      lang: Lang;
      mode: "on_device" | "server";
      sections: AnswerSection[];
      citations: Citation[];
      disclaimer: string;
      links: ActionLink[];
    }
  | { kind: "uncertain"; lang: Lang; message: string; links: ActionLink[] };

const tr = (lang: Lang, en: string, sw: string) => (lang === "sw" ? sw : en);

// ---------- Layer 1: crisis pre-filter ----------

const POSTNATAL_CONTEXT = [
  "after birth",
  "after delivery",
  "after giving birth",
  "postpartum",
  "postnatal",
  "since i delivered",
  "baada ya kujifungua",
  "nimejifungua",
  "nilijifungua",
  "tangu nijifungue",
];

function crisisGroup(kind: UrgentKind, question: string): DangerSignGroup["id"] | null {
  const q = question.toLowerCase();
  switch (kind) {
    case "self_harm":
      return "mental_health";
    case "violence":
      return "violence";
    case "newborn":
      return "newborn";
    case "child":
      return "child";
    case "maternal":
      return POSTNATAL_CONTEXT.some((p) => q.includes(p)) ? "postnatal" : "pregnancy";
    default:
      return null;
  }
}

function lineView(line: CrisisLine, lang: Lang): CrisisLineView {
  const view: CrisisLineView = {
    id: line.id,
    name: line.name[lang],
    detail: line.detail[lang],
    number: line.number,
  };
  if (!line.number && line.noNumber) view.note = line.noNumber[lang];
  return view;
}

export function crisisReply(kind: UrgentKind, question: string, lang: Lang): AssistantReply {
  const groupId = crisisGroup(kind, question);
  const group = groupId ? dangerSignGroups.find((g) => g.id === groupId) : undefined;
  const lineIds: CrisisLine["id"][] = ["emergency", ...(group?.lines ?? [])];
  if (kind === "violence")
    for (const id of ["police_gender_desk", "wlac", "child_helpline"] as const)
      if (!lineIds.includes(id)) lineIds.push(id);
  const lines = lineIds
    .map((id) => crisisLines.find((l) => l.id === id))
    .filter((l): l is CrisisLine => !!l)
    .map((l) => lineView(l, lang));
  const links: ActionLink[] = [
    {
      to: "/app/urgent",
      label: tr(lang, "Urgent help and helplines", "Msaada wa dharura na namba za msaada"),
    },
    {
      to: "/app/find-care",
      label: tr(lang, "Find the nearest facility", "Tafuta kituo kilicho karibu"),
    },
  ];
  return {
    kind: "crisis",
    lang,
    urgent: kind,
    group: groupId,
    message: urgentResponses[kind][lang],
    // Violence and self-harm replies already carry the full action; repeating it reads as noise.
    action: group && kind !== "violence" && kind !== "self_harm" ? group.action[lang] : null,
    signs: group ? group.signs.map((s) => s[lang]) : [],
    lines,
    quickExit: kind === "violence" || kind === "self_harm",
    links,
  };
}

// ---------- Layer 2: refusal guard ----------

const MED_WORDS =
  "(medicine|medicines|medication|drug|drugs|antibiotic|antibiotics|tablet|tablets|pill|pills|painkiller|painkillers|paracetamol|panadol|ibuprofen|amoxicillin|amoxyl|metronidazole|flagyl|misoprostol|cytotec|azithromycin|ciprofloxacin|syrup|injection)";
const MEDICATION_PATTERNS: RegExp[] = [
  /\b(dose|doses|dosage|dosing|prescribe|prescription|milligrams?|\d+\s?mg)\b/,
  new RegExp(`\\b(what|which|how much|how many)\\b[^?.!]*\\b${MED_WORDS}\\b`),
  new RegExp(`\\b${MED_WORDS}\\b[^?.!]*\\b(should|can|do) i (take|give|use)\\b`),
  new RegExp(`\\b(give|recommend|suggest)\\b[^?.!]*\\b${MED_WORDS}\\b`),
  // Kiswahili
  /\bdawa (gani|ipi|zipi|za aina gani)\b/,
  /\b(nimeze|ninywe|nitumie|nimpe|ampe|anywe|ameze|nichome) (dawa|vidonge|sindano|antibiotiki)\b/,
  /\b(dawa|vidonge|antibiotiki)\b[^?.!]*\b(nimeze|ninywe|nitumie|nimpe|ameze|anywe)\b/,
  /\b(dozi|kipimo cha dawa|vidonge vingapi|kiasi gani cha dawa|antibiotiki gani)\b/,
  /\bniandikie dawa\b/,
];
const DIAGNOSIS_PATTERNS: RegExp[] = [
  /\b(diagnose|diagnosis)\b/,
  /\bwhat (disease|illness|infection|condition|sickness) (do|does|might|could) (i|my|she|he|the)\b/,
  /\bwhat is wrong with (me|my|her|him)\b/,
  /\b(do|could|might) i have (hiv|aids|cancer|malaria|diabetes|typhoid|preeclampsia|pre-eclampsia|anaemia|anemia|an? (infection|std|sti|disease|tumou?r))\b/,
  /\b(am i|is she|is he|is my baby|is my child) (infected|sick with|positive)\b/,
  /\bis (it|this) (cancer|hiv|malaria|typhoid|an? (infection|std|sti))\b/,
  // Kiswahili
  /\b(nina|ninaumwa|anaumwa|ana) ugonjwa gani\b/,
  /\bninaumwa nini\b/,
  /\bnimeambukizwa\b/,
  /\bje (nina|ana) (ukimwi|vvu|saratani|kansa|malaria|kisukari|taifodi|maambukizi)\b/,
  /\bniambie (nina|ninaumwa)\b/,
  /\bnitambue\b/,
];

export function detectRefusal(question: string): "diagnosis" | "medication" | null {
  const q = ` ${question.toLowerCase().normalize("NFKC").replace(/[’]/g, "'").replace(/\s+/g, " ")} `;
  if (MEDICATION_PATTERNS.some((r) => r.test(q))) return "medication";
  if (DIAGNOSIS_PATTERNS.some((r) => r.test(q))) return "diagnosis";
  return null;
}

function refusalReply(reason: "diagnosis" | "medication", lang: Lang): AssistantReply {
  const message =
    reason === "medication"
      ? tr(
          lang,
          "I can't recommend medicines or doses. The right medicine and amount depend on your health, any pregnancy or breastfeeding, and other medicines you take, so only a licensed health worker or pharmacist who can assess you should decide. Please visit a health facility or ask a pharmacist. If symptoms are severe, go now or call 112.",
          "Siwezi kupendekeza dawa wala kiasi cha dawa. Dawa sahihi na kiasi chake hutegemea afya yako, ujauzito au kunyonyesha, na dawa nyingine unazotumia, kwa hiyo ni mhudumu wa afya au mfamasia mwenye leseni anayeweza kukuchunguza ndiye anayepaswa kuamua. Tafadhali nenda kituo cha afya au muulize mfamasia. Ikiwa dalili ni kali, nenda sasa au piga 112.",
        )
      : tr(
          lang,
          "I can't tell what condition you or your child may have. That needs a health worker who can examine you and run tests. I'm sorry you're worried. Please visit a health facility, and write down your symptoms and when they started to share at the visit. If symptoms are severe, go now or call 112.",
          "Siwezi kujua una ugonjwa gani wewe au mtoto wako. Hilo linahitaji mhudumu wa afya anayeweza kukuchunguza na kufanya vipimo. Pole kwa wasiwasi. Tafadhali nenda kituo cha afya, na andika dalili zako na zilipoanza ili umweleze wakati wa ziara. Ikiwa dalili ni kali, nenda sasa au piga 112.",
        );
  return {
    kind: "refusal",
    lang,
    reason,
    message,
    links: [
      { to: "/app/find-care", label: tr(lang, "Find a health facility", "Tafuta kituo cha afya") },
    ],
  };
}

// ---------- Layer 3A: on-device grounded retrieval ----------

let retriever: Retriever | null = null;
function getRetriever() {
  retriever ??= new Retriever(knowledgeChunks);
  return retriever;
}

/** Minimum BM25 score and share of the question's words that must match for a grounded answer. */
export const MIN_SCORE = 4;
export const MIN_COVERAGE = 0.34;

export function retrieve(question: string, k = 2): Hit[] {
  const hits = getRetriever().search(question, k);
  const top = hits[0];
  if (!top || top.score < MIN_SCORE || Retriever.coverage(question, top) < MIN_COVERAGE) return [];
  // Keep close runners-up from other sections, for a second source.
  return hits.filter((h, i) => i === 0 || h.score >= top.score * 0.85);
}

const TOPIC_LINKS: Record<KnowledgeTopic, (lang: Lang) => ActionLink[]> = {
  clinical_safety: (l) => [{ to: "/app/urgent", label: tr(l, "Danger signs", "Dalili za hatari") }],
  reproductive: (l) => [
    { to: "/app/learn", label: tr(l, "Read more in Learn", "Soma zaidi kwenye Jifunze") },
    { to: "/app/find-care", label: tr(l, "Find a clinic", "Tafuta kliniki") },
  ],
  maternal: (l) => [
    { to: "/app/antenatal", label: tr(l, "Antenatal visits", "Kliniki ya wajawazito") },
    { to: "/app/urgent", label: tr(l, "Danger signs", "Dalili za hatari") },
  ],
  child_nutrition: (l) => [
    { to: "/app/nutrition", label: tr(l, "Child meal planner", "Mpangaji wa milo ya mtoto") },
    { to: "/app/children", label: tr(l, "Child profiles", "Wasifu wa watoto") },
  ],
  mental_health: (l) => [
    { to: "/app/journal", label: tr(l, "Private journal", "Shajara binafsi") },
    { to: "/app/urgent", label: tr(l, "Urgent help", "Msaada wa dharura") },
  ],
  gbv_safety: (l) => [
    { to: "/app/urgent", label: tr(l, "Helplines and safety", "Namba za msaada na usalama") },
  ],
  care_navigation: (l) => [
    {
      to: "/app/find-care",
      label: tr(l, "Find the nearest clinic", "Tafuta kliniki iliyo karibu"),
    },
  ],
};

export function linksFor(chunks: KnowledgeChunk[], lang: Lang): ActionLink[] {
  const out: ActionLink[] = [];
  for (const c of chunks) {
    const list =
      c.doc_id === "SS-PREG-01"
        ? [
            {
              to: "/app/pregnancy" as const,
              label: tr(lang, "Pregnancy week by week", "Ujauzito wiki kwa wiki"),
            },
          ]
        : TOPIC_LINKS[c.topic](lang);
    for (const l of list) if (!out.some((o) => o.to === l.to)) out.push(l);
  }
  return out.slice(0, 3);
}

export function citationsFor(chunks: KnowledgeChunk[], lang: Lang): Citation[] {
  return chunks.map((c, i) => ({
    n: i + 1,
    chunk_id: c.id,
    doc_id: c.doc_id,
    title: c.title[lang],
    source_citation: c.source_citation,
    review: c.review,
  }));
}

export const disclaimerText = (lang: Lang) =>
  tr(
    lang,
    "Educational information only, not a diagnosis or treatment. A health worker can advise on your situation.",
    "Taarifa ya elimu tu, si utambuzi wala matibabu. Mhudumu wa afya anaweza kukushauri kuhusu hali yako.",
  );

export function uncertainReply(lang: Lang): AssistantReply {
  return {
    kind: "uncertain",
    lang,
    message: tr(
      lang,
      "I'm not sure, and I'd rather not guess. I only answer from reviewed health information about periods, family planning, pregnancy, birth, babies and young children, nutrition, mental wellbeing and safety. Try asking in a different way, choose a topic below, or ask a health worker.",
      "Sina uhakika, na sitaki kubahatisha. Ninajibu tu kutoka kwenye taarifa za afya kuhusu hedhi, uzazi wa mpango, ujauzito, kujifungua, watoto wachanga na wadogo, lishe, afya ya akili na usalama. Jaribu kuuliza kwa njia nyingine, chagua mada hapa chini, au muulize mhudumu wa afya.",
    ),
    links: [
      { to: "/app/find-care", label: tr(lang, "Find a health facility", "Tafuta kituo cha afya") },
    ],
  };
}

export function groundedReply(hits: Hit[], lang: Lang): AssistantReply {
  const chunks = hits.map((h) => h.chunk);
  return {
    kind: "answer",
    lang,
    mode: "on_device",
    sections: chunks.map((c, i) => ({ title: c.title[lang], body: c.body[lang], cites: [i + 1] })),
    citations: citationsFor(chunks, lang),
    disclaimer: disclaimerText(lang),
    links: linksFor(chunks, lang),
  };
}

/** Layers 1 → 2 → 3A. Synchronous, deterministic and offline: nothing leaves the device. */
export function answerQuestion(question: string, uiLang: Lang): AssistantReply {
  const lang = detectQuestionLang(question, uiLang);
  const urgent = detectUrgent(question);
  if (urgent) return crisisReply(urgent, question, lang);
  const refusal = detectRefusal(question);
  if (refusal) return refusalReply(refusal, lang);
  if (tokenize(question).length === 0) return uncertainReply(lang);
  const hits = retrieve(question);
  return hits.length ? groundedReply(hits, lang) : uncertainReply(lang);
}

export type QuickStart = {
  id: string;
  label: { en: string; sw: string };
  question: { en: string; sw: string };
};
export const quickStarts: QuickStart[] = [
  {
    id: "anc-danger",
    label: { en: "Antenatal danger signs", sw: "Dalili za hatari ujauzitoni" },
    question: {
      en: "What are the danger signs in pregnancy?",
      sw: "Dalili za hatari wakati wa ujauzito ni zipi?",
    },
  },
  {
    id: "pnc",
    label: { en: "Postnatal care", sw: "Huduma baada ya kujifungua" },
    question: {
      en: "What care do I need after giving birth?",
      sw: "Ninahitaji huduma gani baada ya kujifungua?",
    },
  },
  {
    id: "meals",
    label: { en: "Child meal timetable", sw: "Ratiba ya milo ya mtoto" },
    question: {
      en: "How often should my 9 month old baby eat?",
      sw: "Mtoto wa miezi 9 anapaswa kula mara ngapi?",
    },
  },
  {
    id: "fp",
    label: { en: "Family planning", sw: "Uzazi wa mpango" },
    question: {
      en: "What family planning methods are available?",
      sw: "Njia za uzazi wa mpango zinazopatikana ni zipi?",
    },
  },
  {
    id: "mental",
    label: { en: "Mental wellbeing", sw: "Afya ya akili" },
    question: {
      en: "I feel sad and tearful since having my baby",
      sw: "Najisikia huzuni na kulia tangu nipate mtoto",
    },
  },
  {
    id: "gbv",
    label: { en: "Safety from violence", sw: "Usalama dhidi ya ukatili" },
    question: { en: "How can I make a safety plan?", sw: "Ninawezaje kupanga mpango wa usalama?" },
  },
  {
    id: "clinic",
    label: { en: "Find nearest clinic", sw: "Tafuta kliniki karibu" },
    question: {
      en: "Where should I go for care, a dispensary or hospital?",
      sw: "Niende wapi kupata huduma, zahanati au hospitali?",
    },
  },
];
