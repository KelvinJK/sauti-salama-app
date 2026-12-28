import { createFileRoute, Link } from "@tanstack/react-router";
import { InfoPage } from "@/components/site/InfoPage";
import { seo } from "@/lib/seo";
import { useI18n } from "@/lib/i18n";
import { COMPLIANCE, stepText } from "@/lib/compliance-status";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () =>
    seo(
      "Privacy policy",
      "How Sauti Salama handles your information under Tanzania's Personal Data Protection Act, 2022.",
      "/privacy",
    ),
  component: Privacy,
});

const SERVER_ASSISTANT = import.meta.env["VITE_ASSISTANT_SERVER_RAG"] === "true";
const PHONE_SIGN_IN = import.meta.env["VITE_ENABLE_PHONE_AUTH"] === "true";

function Privacy() {
  const { lang } = useI18n();
  const text = (en: string, sw: string) => (lang === "en" ? en : sw);
  const reg = stepText(COMPLIANCE.pdpcRegistration, {
    en: "Registration as a data controller with the PDPC",
    sw: "Usajili kama mdhibiti wa data na PDPC",
  });
  const xfer = stepText(COMPLIANCE.crossBorderAuthorization, {
    en: "PDPC authorization to transfer data outside Tanzania",
    sw: "Idhini ya PDPC ya kuhamisha data nje ya Tanzania",
  });
  return (
    <InfoPage
      title={text("Privacy policy", "Sera ya faragha")}
      sub={text(
        "How Sauti Salama handles your information.",
        "Jinsi Sauti Salama inavyoshughulikia taarifa zako.",
      )}
    >
      <p>
        {text(
          "Sauti Salama follows Tanzania's Personal Data Protection Act, 2022 (PDPA). Health, reproductive and pregnancy information is sensitive personal data under that law, and we treat it that way.",
          "Sauti Salama inafuata Sheria ya Ulinzi wa Taarifa Binafsi ya Tanzania, 2022 (PDPA). Taarifa za afya, uzazi na ujauzito ni taarifa binafsi nyeti chini ya sheria hiyo, na tunazishughulikia hivyo.",
        )}
      </p>

      <h2>{text("What you choose to provide", "Taarifa unazochagua kutoa")}</h2>
      <p>
        {text(
          "You can read the health library, use urgent help, and ask the assistant without an account. If you register, you provide an email address or phone number, a display name, your date of birth and your language. Personal tools store only the health notes, cycle logs, pregnancy details, child profiles, growth measurements and meal plans you choose to enter.",
          "Unaweza kusoma maktaba ya afya, kutumia msaada wa dharura na kuuliza msaidizi bila akaunti. Ukijisajili, unatoa barua pepe au namba ya simu, jina, tarehe ya kuzaliwa na lugha yako. Zana binafsi huhifadhi tu maelezo ya afya, rekodi za mzunguko, taarifa za ujauzito, wasifu wa watoto, vipimo vya ukuaji na mipango ya chakula unayochagua kuingiza.",
        )}
      </p>

      <h2>{text("Our lawful basis", "Msingi wetu wa kisheria")}</h2>
      <p>
        {text(
          "We process your health information only with your explicit consent, which you give when you create an account and accept these terms. You can withdraw consent at any time by deleting your account. Information you enter about your children is processed on your consent as their parent or carer. We do not sell personal data, use it for advertising, or share it with health facilities.",
          "Tunashughulikia taarifa zako za afya kwa idhini yako ya wazi tu, unayoitoa unapofungua akaunti na kukubali masharti haya. Unaweza kuondoa idhini wakati wowote kwa kufuta akaunti yako. Taarifa unazoingiza kuhusu watoto wako hushughulikiwa kwa idhini yako kama mzazi au mlezi. Hatuuzi taarifa binafsi, hatuzitumii kwa matangazo, wala hatuzishiriki na vituo vya afya.",
        )}
      </p>

      <h2>{text("Adults only, and young people", "Watu wazima pekee, na vijana")}</h2>
      <p>
        {text(
          "Accounts are for adults aged 18 and older; the database refuses to register anyone younger. We do not knowingly collect personal data from people under 18, and we delete an account if we learn it belongs to a minor. Young people can still read the health library and use urgent help without giving any personal data. If you are under 18 and need help, speak to a trusted adult or health worker, or call the free child helpline 116.",
          "Akaunti ni kwa watu wazima wenye miaka 18 au zaidi; hifadhidata inakataa kusajili mtu mdogo zaidi. Hatukusanyi kwa kujua taarifa binafsi za watu chini ya miaka 18, na tunafuta akaunti tukigundua ni ya mtoto. Vijana bado wanaweza kusoma maktaba ya afya na kutumia msaada wa dharura bila kutoa taarifa binafsi. Kama una umri chini ya miaka 18 na unahitaji msaada, ongea na mtu mzima unayemwamini au mhudumu wa afya, au piga simu ya bure ya msaada kwa watoto 116.",
        )}
      </p>

      <h2>{text("Anonymous usage counts", "Hesabu za matumizi zisizo na utambulisho")}</h2>
      <p>
        {text(
          "To show partners and the Ministry how the app is used, we count a few actions: an article opened, a meal plan made, the type of answer the assistant gave, urgent help opened, a facility viewed, a referral note prepared. Each count holds only the action, its topic, a broad zone such as \u201cLake zone\u201d, and the app language. It holds no account, no IP address, no device details and nothing you typed, so it cannot be linked to you. Nothing is counted while you are offline, or if your browser sends Global Privacy Control or Do Not Track. Reports we share hide any count below 5.",
          "Ili kuwaonyesha wadau na Wizara jinsi programu inavyotumika, tunahesabu vitendo vichache: makala iliyofunguliwa, mpango wa chakula uliotengenezwa, aina ya jibu la msaidizi, msaada wa dharura uliofunguliwa, kituo kilichotazamwa, dokezo la rufaa lililoandaliwa. Kila hesabu ina kitendo tu, mada yake, kanda pana kama \u201cKanda ya Ziwa\u201d, na lugha ya programu. Haina akaunti, anwani ya IP, taarifa za kifaa wala chochote ulichoandika, hivyo haiwezi kuhusishwa nawe. Hakuna kinachohesabiwa ukiwa nje ya mtandao, au kivinjari chako kikituma Global Privacy Control au Do Not Track. Ripoti tunazoshiriki huficha hesabu yoyote chini ya 5.",
        )}
      </p>

      <h2>{text("Where records are stored", "Mahali kumbukumbu zinapohifadhiwa")}</h2>
      <p>
        {text(
          "Guest records stay encrypted on your device behind your PIN and are never sent to us. Calendar reminders, meal plans made as a guest, and the assistant's on-device answers are worked out on your phone. Records saved to an account are stored with access limited to you.",
          "Kumbukumbu za mgeni hubaki zimesimbwa kwenye kifaa chako kwa PIN yako na hazitumwi kwetu. Vikumbusho vya kalenda, mipango ya chakula iliyotengenezwa kama mgeni, na majibu ya msaidizi kwenye kifaa hutengenezwa kwenye simu yako. Kumbukumbu zilizohifadhiwa kwenye akaunti huhifadhiwa kwa ufikiaji wako pekee.",
        )}
      </p>

      <h2>{text("Data stored outside Tanzania", "Data inayohifadhiwa nje ya Tanzania")}</h2>
      <p>
        {text(
          `Account data is stored by ${COMPLIANCE.hosting.database} and processed on servers run by ${COMPLIANCE.hosting.servers}. This is a transfer of personal data outside Tanzania. The European Union has comprehensive data protection law, and both providers process the data on our instructions under their data processing terms.`,
          `Data ya akaunti huhifadhiwa na ${COMPLIANCE.hosting.database} na kushughulikiwa kwenye seva za ${COMPLIANCE.hosting.servers}. Huu ni uhamishaji wa taarifa binafsi nje ya Tanzania. Umoja wa Ulaya una sheria kamili za ulinzi wa data, na watoa huduma wote wawili hushughulikia data kwa maelekezo yetu chini ya masharti yao ya ushughulikiaji wa data.`,
        )}
        {PHONE_SIGN_IN &&
          text(
            " If you sign in by phone, your number is passed to an SMS provider only to deliver your code.",
            " Ukiingia kwa simu, namba yako hupelekwa kwa mtoa huduma wa SMS kwa ajili ya kutuma msimbo wako tu.",
          )}
        {SERVER_ASSISTANT &&
          text(
            " If you switch on the assistant's optional server answers, the question you type (not your records) is sent to Anthropic in the United States to write the answer.",
            " Ukiwasha majibu ya hiari ya seva ya msaidizi, swali unaloandika (si kumbukumbu zako) hutumwa kwa Anthropic nchini Marekani kuandika jibu.",
          )}
      </p>
      <ul className="list-disc space-y-1 pl-6">
        <li>{text(reg.en, reg.sw)}</li>
        <li>{text(xfer.en, xfer.sw)}</li>
      </ul>

      <h2>{text("Your rights", "Haki zako")}</h2>
      <ul className="list-disc space-y-2 pl-6">
        <li>
          {text(
            "Access and a copy: Profile → Download my data gives you every record, meal plan and profile detail we hold, as a file.",
            "Kupata na kunakili: Wasifu → Pakua data yangu inakupa kila kumbukumbu, mpango wa chakula na taarifa za wasifu tulizonazo, kama faili.",
          )}
        </li>
        <li>
          {text(
            "Correction: change your profile and records at any time.",
            "Kurekebisha: badilisha wasifu na kumbukumbu zako wakati wowote.",
          )}
        </li>
        <li>
          {text(
            "Deletion: Profile → Delete account erases your account and all its records, and the private data on the device you use. Guests can delete everything on their device from the profile page.",
            "Kufuta: Wasifu → Futa akaunti inafuta akaunti yako na kumbukumbu zake zote, na data binafsi kwenye kifaa unachotumia. Wageni wanaweza kufuta kila kitu kwenye kifaa chao kutoka ukurasa wa wasifu.",
          )}
        </li>
        <li>
          {text(
            "Withdrawing consent and objecting: delete your account, or contact us.",
            "Kuondoa idhini na kupinga: futa akaunti yako, au wasiliana nasi.",
          )}
        </li>
        <li>
          {text(
            "Complaints: you can complain to the Personal Data Protection Commission (PDPC) of Tanzania.",
            "Malalamiko: unaweza kuwasilisha malalamiko kwa Tume ya Ulinzi wa Taarifa Binafsi (PDPC) ya Tanzania.",
          )}
        </li>
      </ul>
      <p>
        {text(
          "After deletion, copies may remain in encrypted backups for a short period until those backups expire. Downloaded files are outside the app's protection, so keep them safe. Never share your PIN or password.",
          "Baada ya kufuta, nakala zinaweza kubaki kwenye hifadhi rudufu zilizosimbwa kwa muda mfupi hadi hifadhi hizo ziishe muda. Faili zilizopakuliwa ziko nje ya ulinzi wa programu, hivyo zilinde. Usishiriki PIN au nenosiri lako.",
        )}
      </p>

      <h2>{text("Questions about your data", "Maswali kuhusu taarifa zako")}</h2>
      <p>
        {text(
          "To use any of these rights, or if a question is not answered here, contact the team.",
          "Kutumia haki yoyote kati ya hizi, au kama swali halijajibiwa hapa, wasiliana na timu.",
        )}
      </p>
      <p>
        <Link
          to="/data-protection"
          className="font-semibold text-primary underline underline-offset-4"
        >
          {text("Data protection policy", "Sera ya ulinzi wa data")}
        </Link>
        {" · "}
        <Link to="/contact" className="font-semibold text-primary underline underline-offset-4">
          {text("Contact the team", "Wasiliana na timu")}
        </Link>
      </p>
    </InfoPage>
  );
}
