import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, CheckCircle2, MapPin, Phone, Send, ShieldAlert } from "lucide-react";
import { SiteLayout, PageHero } from "@/components/site/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { OFFICE_MAP_URL } from "@/lib/office";
import { submitContactMessage, type ContactTopic } from "@/lib/sauti-api";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { topic?: ContactTopic } =>
    search["topic"] === "partnership" ? { topic: "partnership" } : {},
  head: () => seo("Contact", "Get in touch with the Sauti Salama team.", "/contact"),
  component: ContactPage,
});

function ContactPage() {
  const { lang } = useI18n();
  const { topic: initialTopic } = Route.useSearch();
  const isSw = lang === "sw";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState<ContactTopic>(initialTopic ?? "general");
  const [organization, setOrganization] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        topic,
        organization: organization.trim(),
        message: message.trim(),
        language: lang,
        website,
      });
      setSubmitted(true);
      setName("");
      setEmail("");
      setOrganization("");
      setMessage("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isSw
            ? "Imeshindikana kutuma ujumbe. Tafadhali jaribu tena."
            : "Could not send your message. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SiteLayout>
      <PageHero
        title={isSw ? "Wasiliana nasi" : "Contact us"}
        sub={
          isSw
            ? "Wasiliana na timu ya Sauti Salama kuhusu ushirikiano, maoni, au msaada."
            : "Get in touch with the Sauti Salama team for partnerships, feedback, or support."
        }
      />

      <section className="container-page py-12">
        {/* Emergency safety notice */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-destructive/30 bg-pink/60 p-5 dark:bg-destructive/15">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p className="text-sm font-semibold text-foreground">
              {isSw
                ? "Kwa dharura za kiafya, usitumie fomu hii — piga 112 au nenda kituo cha afya kilicho karibu mara moja."
                : "For medical emergencies, do not use this form — call 112 or go to the nearest health facility immediately."}
            </p>
          </div>
          <Button asChild size="sm" variant="destructive">
            <a href="tel:112">
              <Phone className="mr-1.5 h-4 w-4" />
              {isSw ? "Piga 112" : "Call 112"}
            </a>
          </Button>
        </div>

        <div className="grid gap-10 lg:grid-cols-[1.35fr_0.85fr]">
          {/* Contact Form Card */}
          <div className="rounded-2xl border bg-card p-6 shadow-soft md:p-8">
            <h2 className="font-display text-2xl font-extrabold text-plum dark:text-foreground">
              {isSw ? "Tutumie ujumbe" : "Send us a message"}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {isSw
                ? "Tafadhali usiweke taarifa binafsi za kitabibu au kumbukumbu za afya kwenye fomu hii."
                : "Please do not include personal medical records or sensitive health details in this form."}
            </p>

            {submitted ? (
              <div className="mt-6 rounded-2xl border border-teal/40 bg-mint/50 p-6">
                <div className="flex items-center gap-2 text-lg font-bold text-foreground">
                  <CheckCircle2 className="h-5 w-5 text-teal" />
                  {isSw ? "Ujumbe wako umepokelewa" : "Message received"}
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {isSw
                    ? "Asante kwa kuwasiliana na Sauti Salama. Timu yetu itapitia ujumbe wako na kujibu kupitia barua pepe."
                    : "Thank you for contacting Sauti Salama. Our team will review your message and reply by email."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4"
                  onClick={() => setSubmitted(false)}
                >
                  {isSw ? "Tuma ujumbe mwingine" : "Send another message"}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {/* Honeypot anti-spam field */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-name" className="mb-1.5 block text-sm font-semibold">
                      {isSw ? "Jina lako" : "Your name"}
                    </label>
                    <Input
                      id="contact-name"
                      required
                      minLength={2}
                      maxLength={120}
                      placeholder={isSw ? "k.m. Amina Hassan" : "e.g. Amina Hassan"}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="mb-1.5 block text-sm font-semibold">
                      {isSw ? "Barua pepe" : "Email address"}
                    </label>
                    <Input
                      id="contact-email"
                      type="email"
                      required
                      placeholder="name@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="contact-topic" className="mb-1.5 block text-sm font-semibold">
                      {isSw ? "Mada" : "Topic"}
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value as ContactTopic)}
                      className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                    >
                      <option value="general">{isSw ? "Swali la jumla" : "General inquiry"}</option>
                      <option value="partnership">
                        {isSw ? "Ushirikiano wa kituo cha afya" : "Care partnership / facility listing"}
                      </option>
                      <option value="feedback">{isSw ? "Maoni kuhusu programu" : "App feedback"}</option>
                      <option value="support">{isSw ? "Msaada wa kiufundi" : "Technical support"}</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="contact-org" className="mb-1.5 block text-sm font-semibold">
                      {isSw ? "Shirika / Kituo (hiari)" : "Organisation / Facility (optional)"}
                    </label>
                    <Input
                      id="contact-org"
                      maxLength={160}
                      placeholder={isSw ? "Jina la kituo au shirika" : "Clinic or organisation name"}
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="mb-1.5 block text-sm font-semibold">
                    {isSw ? "Ujumbe" : "Message"}
                  </label>
                  <Textarea
                    id="contact-message"
                    required
                    minLength={10}
                    maxLength={3000}
                    rows={5}
                    placeholder={
                      isSw
                        ? "Andika ujumbe wako hapa…"
                        : "Write your message here…"
                    }
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />
                </div>

                {error && (
                  <p role="alert" className="text-sm font-medium text-destructive">
                    {error}
                  </p>
                )}

                <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                  <Send className="mr-2 h-4 w-4" />
                  {submitting
                    ? isSw
                      ? "Inatuma…"
                      : "Sending…"
                    : isSw
                      ? "Tuma ujumbe"
                      : "Send message"}
                </Button>
              </form>
            )}
          </div>

          {/* Office & Care Navigation Sidebar */}
          <aside className="space-y-5">
            <div className="rounded-2xl border bg-card p-6 shadow-soft">
              <h2 className="font-display text-xl font-extrabold text-plum dark:text-foreground">
                {isSw ? "Ofisi yetu" : "Our office"}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                114 Rose Garden Road, Dar es Salaam, Tanzania
              </p>
              <a
                href={OFFICE_MAP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
              >
                <MapPin className="size-4" />
                {isSw ? "Tazama ofisi kwenye Google Maps" : "View office on Google Maps"}
                <ArrowUpRight className="size-4" />
              </a>
            </div>

            <div className="rounded-2xl border bg-lavender/60 p-6 dark:bg-lavender/20">
              <h3 className="font-bold text-foreground">
                {isSw ? "Unatafuta kituo cha afya?" : "Looking for healthcare?"}
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {isSw
                  ? "Tafuta vituo vilivyothibitishwa vya uzazi, kliniki ya wajawazito na huduma za dharura."
                  : "Browse verified facilities for maternity, antenatal, child health, and emergency care."}
              </p>
              <Button asChild variant="outline" className="mt-4">
                <Link to="/find-care">{isSw ? "Tafuta huduma" : "Find care"}</Link>
              </Button>
            </div>
          </aside>
        </div>
      </section>
    </SiteLayout>
  );
}
