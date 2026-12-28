import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "en" | "sw";

const dict = {
  en: {
    nav_features: "Features", nav_how: "How it works", nav_families: "For families", nav_care: "Find care", nav_faq: "FAQ", nav_learn: "Learn",
    open_app: "Open the app",
    theme_dark: "Switch to dark mode", theme_light: "Switch to light mode",
    hero_l1: "Your health.", hero_l2: "Your voice.", hero_l3: "Your choice.",
    hero_sub: "Understand your health, document your journey and find the support you need — in Kiswahili or English.",
    hero_cta: "Explore Sauti Salama", hero_cta2: "See how it works",
    positioning: "Women's health. Motherhood. Family wellbeing.",
    features_title: "Everything in one caring place",
    features_sub: "What is live in the app today, in English and Kiswahili.",
    f1: "Health library in two languages", f1d: "Short guides on your body, family planning, pregnancy and children, in English and Kiswahili. Pilot content: each guide says when a clinician has reviewed it.",
    f2: "Child meal planner", f2d: "A 7-day timetable for your child’s age, budget and region, with a market list and food you can prepare ahead.",
    f3: "Private by design", f3d: "Your records stay encrypted on your phone behind a PIN. Quick Exit hides the app in one tap.",
    f4: "Assistant that shows its sources", f4d: "Answers from Sauti Salama’s guides, worked out on your phone, with the source under every answer. Danger signs go straight to urgent help.",
    f5: "Verified places to get care", f5d: "Health facilities in Dar es Salaam checked by our team, with services, hours and a number to call.",
    f6: "Pregnancy, cycle and child records", f6d: "Week-by-week pregnancy guidance, visit and vaccination reminders, and private cycle, journal and growth records.",
    how_title: "How Sauti Salama works",
    how1: "Learn freely", how1d: "Browse the educational library without an account.",
    how2: "Create a private space", how2d: "Adults 18+ can sign up to track and document their health.",
    how3: "Find the right care", how3d: "Locate services and share information only with your consent.",
    care_title: "Healthcare navigation", care_sub: "Find facilities offering the services you need. Referrals are only shared with your explicit consent.",
    privacy_title: "Privacy and trust, by design",
    privacy_sub: "Your records belong to you. Export or delete your data any time, and choose exactly what you share.",
    p1: "You control sharing", p2: "No selling of data", p3: "Export and delete anytime",
    lang_title: "Kiswahili or English — your choice", lang_sub: "Switch language anytime. Every screen is designed to work in both.",
    partners_title: "Become a Sauti Salama care partner", partners_sub: "We work with verified facilities and organisations in Tanzania to make referrals safe and consent-based.",
    faq_title: "Frequently asked questions",
    cta_title: "Start your Sauti Salama journey", cta_sub: "Track your cycle and keep a private journal today. More tools coming soon.",
    disclaimer: "Sauti Salama provides health information and care navigation. It does not diagnose or treat. In an emergency, call 112 or go to the nearest health facility.",
    footer_rights: "All rights reserved.",
    learn_title: "Health education library", learn_sub: "Free to read, no account needed.",
    review_pending: "Pilot content: not yet clinically reviewed",
    read_more: "Read article", back: "Back",
    coming_soon: "Coming in the next release",
    app_title: "The Sauti Salama app",
    app_sub: "Personal tracking, journal and referrals need secure accounts. We're setting these up now — nothing you enter will be stored until then.",
    browse_learn: "Browse the library",
  },
  sw: {
    nav_features: "Vipengele", nav_how: "Jinsi inavyofanya kazi", nav_families: "Kwa familia", nav_care: "Tafuta huduma", nav_faq: "Maswali", nav_learn: "Jifunze",
    open_app: "Fungua programu",
    theme_dark: "Badilisha hali ya giza", theme_light: "Badilisha hali ya mwanga",
    hero_l1: "Afya yako.", hero_l2: "Sauti yako.", hero_l3: "Chaguo lako.",
    hero_sub: "Elewa afya yako, andika safari yako na upate msaada unaohitaji — kwa Kiswahili au Kiingereza.",
    hero_cta: "Gundua Sauti Salama", hero_cta2: "Tazama inavyofanya kazi",
    positioning: "Afya ya wanawake. Uzazi. Ustawi wa familia.",
    features_title: "Kila kitu mahali pamoja penye kujali",
    features_sub: "Kinachopatikana kwenye programu leo, kwa Kiingereza na Kiswahili.",
    f1: "Maktaba ya afya kwa lugha mbili", f1d: "Miongozo mifupi kuhusu mwili wako, uzazi wa mpango, ujauzito na watoto, kwa Kiingereza na Kiswahili. Maudhui ya majaribio: kila mwongozo unaonyesha kama umekaguliwa na mtaalamu wa afya.",
    f2: "Mpangaji wa chakula cha mtoto", f2d: "Ratiba ya siku 7 kulingana na umri wa mtoto, bajeti na mkoa, pamoja na orodha ya soko na vyakula vya kuandaa mapema.",
    f3: "Faragha tangu mwanzo", f3d: "Kumbukumbu zako zinabaki zimesimbwa kwenye simu yako nyuma ya PIN. Toka Haraka huficha programu kwa mguso mmoja.",
    f4: "Msaidizi anayeonyesha vyanzo", f4d: "Majibu kutoka miongozo ya Sauti Salama, yanayotolewa kwenye simu yako, na chanzo chini ya kila jibu. Dalili za hatari zinakupeleka moja kwa moja kwenye msaada wa dharura.",
    f5: "Vituo vya huduma vilivyothibitishwa", f5d: "Vituo vya afya Dar es Salaam vilivyokaguliwa na timu yetu, pamoja na huduma, saa za kazi na namba ya kupiga.",
    f6: "Ujauzito, mzunguko na kumbukumbu za mtoto", f6d: "Mwongozo wa ujauzito wiki kwa wiki, vikumbusho vya kliniki na chanjo, na kumbukumbu binafsi za mzunguko, shajara na ukuaji.",
    how_title: "Jinsi Sauti Salama inavyofanya kazi",
    how1: "Jifunze bure", how1d: "Soma maktaba ya elimu bila akaunti.",
    how2: "Unda nafasi binafsi", how2d: "Watu wazima 18+ wanaweza kujisajili kufuatilia afya zao.",
    how3: "Pata huduma sahihi", how3d: "Tafuta huduma na shiriki taarifa kwa idhini yako tu.",
    care_title: "Kupata huduma za afya", care_sub: "Tafuta vituo vinavyotoa huduma unazohitaji. Rufaa hushirikiwa kwa idhini yako tu.",
    privacy_title: "Faragha na uaminifu tangu mwanzo",
    privacy_sub: "Kumbukumbu zako ni zako. Pakua au futa data yako wakati wowote, na uchague unachoshiriki.",
    p1: "Wewe unadhibiti kushiriki", p2: "Hatuuzi data", p3: "Pakua na futa wakati wowote",
    lang_title: "Kiswahili au Kiingereza — chaguo lako", lang_sub: "Badilisha lugha wakati wowote. Kila skrini inafanya kazi kwa lugha zote mbili.",
    partners_title: "Kuwa mshirika wa huduma wa Sauti Salama", partners_sub: "Tunafanya kazi na vituo na mashirika yaliyothibitishwa Tanzania ili rufaa ziwe salama na kwa idhini.",
    faq_title: "Maswali yanayoulizwa mara kwa mara",
    cta_title: "Anza safari yako ya Sauti Salama", cta_sub: "Fuatilia mzunguko wako na andika shajara binafsi leo. Zana zaidi zinakuja hivi karibuni.",
    disclaimer: "Sauti Salama inatoa taarifa za afya na mwongozo wa huduma. Haitambui wala kutibu magonjwa. Katika dharura, piga 112 au nenda kituo cha afya kilicho karibu.",
    footer_rights: "Haki zote zimehifadhiwa.",
    learn_title: "Maktaba ya elimu ya afya", learn_sub: "Bure kusoma, hakuna akaunti inayohitajika.",
    review_pending: "Maudhui ya majaribio: bado hayajakaguliwa kitabibu",
    read_more: "Soma makala", back: "Rudi",
    coming_soon: "Inakuja katika toleo lijalo",
    app_title: "Programu ya Sauti Salama",
    app_sub: "Ufuatiliaji binafsi, shajara na rufaa vinahitaji akaunti salama. Tunaviandaa sasa — hakuna utakachoingiza kitahifadhiwa hadi hapo.",
    browse_learn: "Tazama maktaba",
  },
} as const;

export type TKey = keyof typeof dict.en;

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string }>({
  lang: "en",
  setLang: () => {},
  t: (k) => dict.en[k],
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("ss-lang");
    if (saved === "sw" || saved === "en") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("ss-lang", l);
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[lang][k] }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
export const translate = (lang: Lang, k: TKey) => dict[lang][k];
