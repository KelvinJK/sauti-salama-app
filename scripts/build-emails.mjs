// Builds supabase/templates/*.html. Design: Figma "SautiSalama 2.0", page "09 · Emails".
// Edit the wording here, then run: bun run build:emails
import { writeFileSync } from "node:fs";

const SITE = "https://sautisalama.health";
const C = {
  purple: "#7139E8",
  plum: "#331568",
  ink: "#252042",
  lilac: "#EFE8FF",
  cream: "#FFF8F3",
};
const BODY = "'Manrope','Segoe UI',Helvetica,Arial,sans-serif";
const HEAD = "'Raleway','Manrope','Segoe UI',Helvetica,Arial,sans-serif";
const p = (text, size, line, weight, color, extra = "") =>
  `<p style="margin:0;font-family:${BODY};font-size:${size}px;line-height:${line}px;font-weight:${weight};color:${color};${extra}">${text}</p>`;

const KEEP = [
  "Keep this code to yourself. We will never ask for it by phone, SMS or WhatsApp.",
  "Usimpe mtu yeyote msimbo huu. Hatutakuomba kamwe kwa simu, SMS wala WhatsApp.",
];
const ACCOUNT = [
  "You got this email because this address is used for a Sauti Salama account.",
  "Umepata barua pepe hii kwa sababu anwani hii inatumika kwenye akaunti ya Sauti Salama.",
];
const LINK = "{{ .ConfirmationURL }}";

export const EMAILS = {
  "confirm-signup": {
    title: [
      "Enter this code to confirm your email",
      "Weka msimbo huu kuthibitisha barua pepe yako",
    ],
    preview: "Your code is inside. It works for 1 hour. · Msimbo wako uko ndani.",
    code: true,
    en: [
      "Welcome to Sauti Salama. Enter the code in the app to finish creating your account.",
      KEEP[0],
      "Did not sign up? Ignore this email. The account cannot be used without the code.",
    ],
    sw: [
      "Karibu Sauti Salama. Weka msimbo kwenye programu ili kukamilisha kufungua akaunti yako.",
      KEEP[1],
      "Hukujisajili? Puuza barua pepe hii. Akaunti haiwezi kutumika bila msimbo huu.",
    ],
    reason: [
      "You got this email because someone used this address to sign up to Sauti Salama.",
      "Umepata barua pepe hii kwa sababu anwani hii ilitumika kujisajili Sauti Salama.",
    ],
  },
  "reset-password": {
    title: ["Choose a new password", "Chagua nenosiri jipya"],
    preview: "The button inside works for 1 hour. · Kitufe kinafanya kazi kwa saa moja.",
    button: ["Reset password", "Badilisha nenosiri", LINK],
    en: [
      "You asked to reset your Sauti Salama password. The button works for 1 hour.",
      "Did not ask for this? Ignore this email. Your password stays the same.",
    ],
    sw: [
      "Uliomba kubadilisha nenosiri lako la Sauti Salama. Kitufe kinafanya kazi kwa saa moja.",
      "Hukuomba? Puuza barua pepe hii. Nenosiri lako halitabadilika.",
    ],
    reason: ACCOUNT,
  },
  "magic-link": {
    title: ["Sign in to Sauti Salama", "Ingia Sauti Salama"],
    preview: "Tap the button inside to sign in. · Bofya kitufe kuingia.",
    button: ["Sign in", "Ingia", LINK],
    en: [
      "Tap the button to sign in. It works once, for 1 hour. Do not forward this email.",
      "Did not ask for this? Ignore this email. Nobody can sign in without the link.",
    ],
    sw: [
      "Bofya kitufe kuingia. Kinafanya kazi mara moja tu, ndani ya saa moja. Usimtumie mtu mwingine barua pepe hii.",
      "Hukuomba? Puuza barua pepe hii. Hakuna anayeweza kuingia bila kiungo hiki.",
    ],
    reason: ACCOUNT,
  },
  "change-email": {
    title: ["Confirm your new email", "Thibitisha barua pepe yako mpya"],
    preview: "Your code is inside. It works for 1 hour. · Msimbo wako uko ndani.",
    code: true,
    en: [
      "You asked to change your email from {{ .Email }} to {{ .NewEmail }}. Enter the code in the app to confirm.",
      "Was this not you? Do not share or enter the code. Change your password straight away.",
    ],
    sw: [
      "Uliomba kubadilisha barua pepe yako kutoka {{ .Email }} kwenda {{ .NewEmail }}. Weka msimbo kwenye programu kuthibitisha.",
      "Si wewe? Usimpe mtu msimbo huu wala usiuweke. Badilisha nenosiri lako mara moja.",
    ],
    reason: ACCOUNT,
  },
  "password-changed": {
    title: ["Your password was changed", "Nenosiri lako limebadilishwa"],
    preview: "If this was you, there is nothing to do. · Kama ni wewe, huhitaji kufanya chochote.",
    button: [
      "This was not me",
      "Si mimi niliyebadilisha",
      "https://app.sautisalama.health/auth?mode=reset",
    ],
    en: [
      "The password for {{ .Email }} was just changed. If you did this, there is nothing else to do.",
      "If it was not you, tap the button and set a new password now.",
    ],
    sw: [
      "Nenosiri la {{ .Email }} limebadilishwa sasa hivi. Kama ni wewe, huhitaji kufanya chochote.",
      "Kama si wewe, bofya kitufe na uweke nenosiri jipya sasa.",
    ],
    reason: ACCOUNT,
  },
  reauthentication: {
    title: ["Enter this code to confirm it is you", "Weka msimbo huu kuthibitisha kuwa ni wewe"],
    preview: "Your security code is inside. · Msimbo wako wa usalama uko ndani.",
    code: true,
    en: [
      "You are making an important change to your account, such as a new password. Enter the code in the app to finish.",
      KEEP[0],
      "Was this not you? Change your password straight away.",
    ],
    sw: [
      "Unafanya mabadiliko muhimu kwenye akaunti yako, kama nenosiri jipya. Weka msimbo kwenye programu kukamilisha.",
      KEEP[1],
      "Si wewe? Badilisha nenosiri lako mara moja.",
    ],
    reason: ACCOUNT,
  },
  invite: {
    title: ["You are invited to Sauti Salama", "Umealikwa Sauti Salama"],
    preview: "Accept your invitation to Sauti Salama. · Kubali mwaliko wako.",
    button: ["Accept invitation", "Kubali mwaliko", LINK],
    en: [
      "Sauti Salama is a private health companion for women and families. Accept the invitation to set up your account.",
      "Not expecting this? Ignore this email. You do not have to join.",
    ],
    sw: [
      "Sauti Salama ni mwenzi wa faragha wa afya kwa wanawake na familia. Kubali mwaliko ili kufungua akaunti yako.",
      "Hukutarajia mwaliko huu? Puuza barua pepe hii. Si lazima ujiunge.",
    ],
    reason: [
      "You got this email because someone invited this address to join Sauti Salama.",
      "Umepata barua pepe hii kwa sababu anwani hii imealikwa kujiunga na Sauti Salama.",
    ],
  },
};

const row = (html, pad) => `<tr><td class="px" style="padding:${pad};">\n${html}\n</td></tr>`;
const codeBox = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.lilac};border-radius:18px;"><tr><td align="center" style="padding:24px 12px 22px;">
${p("Your code &nbsp;·&nbsp; Msimbo wako", 14, 20, 600, C.plum, "text-align:center;")}
<p class="code" style="margin:6px 0;padding-left:10px;font-family:${BODY};font-size:44px;line-height:52px;font-weight:800;letter-spacing:10px;color:${C.purple};text-align:center;">{{ .Token }}</p>
${p("Works for 1 hour &nbsp;·&nbsp; Unatumika kwa saa moja", 14, 20, 600, C.ink, "text-align:center;")}
</td></tr></table>`;
const button = ([en, sw, href]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="${C.purple}" style="background:${C.purple};border-radius:18px;"><a href="${href}" style="display:block;padding:12px 20px 13px;font-family:${BODY};font-size:16px;line-height:24px;font-weight:700;color:#FFFFFF;text-decoration:none;text-align:center;">${en}<br><span lang="sw" style="font-size:14px;line-height:20px;font-weight:600;">${sw}</span></a></td></tr></table>`;
const block = (lang, name, lines) =>
  `<div lang="${lang}">${p(name, 14, 20, 600, C.purple)}\n${lines
    .map((t, i) => p(t, 16, 25, 400, C.ink, `margin-top:${i ? 12 : 8}px;word-break:break-word;`))
    .join("\n")}</div>`;
const fallback = `${p("Button not working? Copy this link into your browser.", 14, 20, 600, C.ink)}
<div lang="sw">${p("Kitufe hakifanyi kazi? Nakili kiungo hiki kwenye kivinjari.", 14, 20, 600, C.ink)}</div>
<p style="margin:4px 0 0;font-family:${BODY};font-size:14px;line-height:20px;word-break:break-all;"><a href="${LINK}" style="color:${C.purple};">${LINK}</a></p>`;

export function render(e) {
  const link = `color:${C.plum};text-decoration:none;`;
  return `<!DOCTYPE html>
<!-- Built by scripts/build-emails.mjs. Do not edit by hand. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${e.title[0]}</title>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;600;700;800&amp;family=Raleway:wght@600;700&amp;display=swap" rel="stylesheet">
<style>
  body{margin:0;padding:0;background:${C.cream};-webkit-text-size-adjust:100%;}
  img{border:0;}
  @media (max-width:640px){
    .outer{padding:0!important;}
    .card{border-radius:0!important;}
    .px{padding-left:24px!important;padding-right:24px!important;}
  }
  @media (max-width:360px){.code{font-size:36px!important;letter-spacing:6px!important;padding-left:6px!important;}}
</style>
<!--[if mso]><style>*{font-family:Arial,sans-serif!important;}</style><![endif]-->
</head>
<body style="margin:0;padding:0;background:${C.cream};">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${e.preview}${"&nbsp;&zwnj;".repeat(60)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${C.cream}" style="background:${C.cream};"><tr><td class="outer" align="center" style="padding:40px 12px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#FFFFFF;border-radius:24px;overflow:hidden;text-align:left;">
${row(
  `<a href="${SITE}"><img src="${SITE}/email/sauti-salama-logo-email.png" width="140" height="60" alt="Sauti Salama" style="display:block;width:140px;height:60px;"></a>
<h1 style="margin:24px 0 6px;font-family:${HEAD};font-size:28px;line-height:35px;font-weight:700;color:${C.plum};">${e.title[0]}</h1>
<p lang="sw" style="margin:0;font-family:${HEAD};font-size:20px;line-height:27px;font-weight:600;color:${C.purple};">${e.title[1]}</p>`,
  "40px 48px 28px",
)}
${row(e.code ? codeBox : button(e.button), "0 48px 28px")}
${row(block("en", "English", e.en), "0 48px 28px")}
${row(block("sw", "Kiswahili", e.sw), "0 48px 28px")}
${e.button?.[2] === LINK ? row(fallback, "0 48px 28px") + "\n" : ""}<tr><td style="font-size:0;line-height:0;"><img src="${SITE}/email/wave-ribbon.png" width="600" alt="" style="display:block;width:100%;height:auto;"></td></tr>
${row(
  `${p(`<a href="${SITE}" style="${link}">sautisalama.health</a> &nbsp;·&nbsp; <a href="https://instagram.com/sautisalama_tz" style="${link}">@sautisalama_tz</a><br>Help / Msaada: <a href="mailto:info@sautisalama.health" style="${link}">info@sautisalama.health</a>`, 14, 24, 600, C.plum)}
${p(`${e.reason[0]}<br><span lang="sw">${e.reason[1]}</span>`, 13, 20, 400, C.ink, "margin-top:12px;")}`,
  "20px 48px 36px",
)}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>
`;
}

if (import.meta.main ?? process.argv[1]?.endsWith("build-emails.mjs"))
  for (const [name, email] of Object.entries(EMAILS))
    writeFileSync(new URL(`../supabase/templates/${name}.html`, import.meta.url), render(email));
