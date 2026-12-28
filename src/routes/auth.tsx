import { DomainLink } from "@/components/DomainLink";
import { useEffect, useState, type FormEvent } from "react";
import { oauthReturnPath } from "@/lib/oauth-return-path";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Mail, LockKeyhole, ArrowRight, Smartphone } from "lucide-react";
import { authClient } from "@/lib/repositories";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppText } from "@/lib/app-copy";
import { useAppAuth } from "@/components/app/AuthProvider";
import { isAdult } from "@/lib/app-model";
import { useI18n } from "@/lib/i18n";
import { enabledProviders, signupMetadata } from "@/lib/auth-signup";
import { normalizeTzPhone, phoneAuthEnabled } from "@/lib/phone";
import { AppShell, PageTitle } from "@/components/app/AppShell";
import { appSeo as seo } from "@/lib/seo";

export const Route = createFileRoute("/auth")({
  staticData: { sitemap: false },
  validateSearch: (s: Record<string, unknown>): { next?: string; mode?: "reset" } => ({
    ...(typeof s["next"] === "string" ? { next: s["next"] } : {}),
    // The "password changed" email links straight to the reset form.
    ...(s["mode"] === "reset" ? { mode: "reset" as const } : {}),
  }),
  head: () =>
    seo(
      "Sign in or create an account",
      "Secure Sauti Salama accounts for adults aged 18 and older.",
    ),
  component: Auth,
});

/** Seconds before another code or link can be requested. Matches Supabase's default per-user limit. */
export const RESEND_COOLDOWN_S = 60;

type Method = "email" | "phone";
type Mode = "login" | "signup" | "reset" | "verify";

function useCooldown() {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= now) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until, now]);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  return {
    left,
    start: () => {
      const t = Date.now();
      setNow(t);
      setUntil(t + RESEND_COOLDOWN_S * 1000);
    },
  };
}

function Auth() {
  const text = useAppText();
  const { lang } = useI18n();
  const navigate = useNavigate();
  const { user } = useAppAuth();
  const { next: rawNext, mode: startMode } = Route.useSearch();
  const next = rawNext ? oauthReturnPath(rawNext) : "";
  const returnUrl = () =>
    next && next !== "/"
      ? new URL(`/auth?next=${encodeURIComponent(next)}`, window.location.origin).href
      : `${window.location.origin}/auth`;
  const goOn = async () => {
    if (next && next !== "/") {
      window.location.href = next;
      return;
    }
    await navigate({ to: "/app/profile" });
  };
  useEffect(() => {
    if (user && next && next !== "/") window.location.href = next;
  }, [user, next]);

  const phoneOn = phoneAuthEnabled();
  const [method, setMethod] = useState<Method>("email");
  const [mode, setMode] = useState<Mode>(startMode ?? "login");
  const [email, setEmail] = useState(""),
    [phone, setPhone] = useState(""),
    [sentTo, setSentTo] = useState(""),
    [password, setPassword] = useState(""),
    [birth, setBirth] = useState(""),
    [code, setCode] = useState("");
  const [googleOn, setGoogleOn] = useState(false);
  const cooldown = useCooldown();
  useEffect(() => {
    let alive = true;
    const url = import.meta.env["VITE_SUPABASE_URL"],
      key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
    if (url && key)
      void enabledProviders(url, key)
        .then((p) => {
          if (alive) setGoogleOn(!!p["google"]);
        })
        .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  const [accepted, setAccepted] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");

  const clear = () => {
    setError("");
    setMessage("");
  };
  const switchMethod = (m: Method) => {
    setMethod(m);
    setMode(mode === "signup" ? "signup" : "login");
    setCode("");
    clear();
  };

  const emailCodeSent = () => {
    setCode("");
    setMode("verify");
    cooldown.start();
    setMessage(
      text(
        `We sent a 6-digit code to ${email}. Enter it below to confirm your email.`,
        `Tumetuma msimbo wa tarakimu 6 kwa ${email}. Uweke hapa chini kuthibitisha barua pepe yako.`,
      ),
    );
  };
  const phoneCodeSent = (display: string) => {
    setCode("");
    setSentTo(display);
    setMode("verify");
    cooldown.start();
    setMessage(
      text(
        `We sent a 6-digit code by SMS to ${display}. Enter it below.`,
        `Tumetuma msimbo wa tarakimu 6 kwa SMS kwenda ${display}. Uweke hapa chini.`,
      ),
    );
  };

  function rateLimited(e: unknown) {
    const c = (e as { code?: string } | null)?.code;
    return (
      c === "over_email_send_rate_limit" ||
      c === "over_sms_send_rate_limit" ||
      c === "over_request_rate_limit"
    );
  }

  async function sendPhoneCode(signup: boolean) {
    const parsed = normalizeTzPhone(phone);
    if (!parsed.ok) {
      setError(text(parsed.error.en, parsed.error.sw));
      return;
    }
    const { error } = await authClient.signInWithOtp({
      phone: parsed.e164,
      options: signup
        ? { shouldCreateUser: true, data: signupMetadata(birth, lang) }
        : { shouldCreateUser: false },
    });
    if (error) throw error;
    phoneCodeSent(parsed.display);
  }

  async function resendCode() {
    if (cooldown.left > 0) return;
    clear();
    setBusy(true);
    try {
      if (method === "phone") await sendPhoneCode(false);
      else {
        const { error } = await authClient.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: returnUrl() },
        });
        if (error) throw error;
        emailCodeSent();
      }
    } catch (e) {
      setError(
        rateLimited(e)
          ? text(
              "Too many requests. Wait a minute and try again.",
              "Maombi mengi mno. Subiri dakika moja ujaribu tena.",
            )
          : text(
              "Could not send a new code. Wait a minute and try again.",
              "Imeshindikana kutuma msimbo mpya. Subiri dakika moja ujaribu tena.",
            ),
      );
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    clear();
    if (mode === "signup" && (!isAdult(birth) || !accepted)) {
      setError(
        text(
          "You must be 18 or older and accept the terms.",
          "Lazima uwe na miaka 18 au zaidi na ukubali masharti.",
        ),
      );
      return;
    }
    setBusy(true);
    try {
      if (method === "phone") {
        if (mode === "verify") {
          const parsed = normalizeTzPhone(phone);
          if (!parsed.ok) throw new Error("phone");
          const { error } = await authClient.verifyOtp({
            phone: parsed.e164,
            token: code.trim(),
            type: "sms",
          });
          if (error) {
            setError(
              text(
                "That code is not valid or has expired. Check it or send a new one.",
                "Msimbo huo si sahihi au umeisha muda. Hakiki au tuma mpya.",
              ),
            );
            return;
          }
          await goOn();
        } else await sendPhoneCode(mode === "signup");
        return;
      }
      if (mode === "reset") {
        const { error } = await authClient.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        cooldown.start();
        setMessage(
          text(
            "If this email has an account, a reset link has been sent.",
            "Ikiwa barua pepe hii ina akaunti, kiungo cha kubadili nenosiri kimetumwa.",
          ),
        );
      } else if (mode === "verify") {
        const { error } = await authClient.verifyOtp({
          email,
          token: code.trim(),
          type: "email",
        });
        if (error) {
          setError(
            text(
              "That code is not valid or has expired. Check it or send a new one.",
              "Msimbo huo si sahihi au umeisha muda. Hakiki au tuma mpya.",
            ),
          );
          return;
        }
        await goOn();
      } else if (mode === "signup") {
        const { data, error } = await authClient.signUp({
          email,
          password,
          options: { emailRedirectTo: returnUrl(), data: signupMetadata(birth, lang) },
        });
        if (error) throw error;
        if (data.session) await goOn();
        else emailCodeSent();
      } else {
        const { error } = await authClient.signInWithPassword({ email, password });
        if (error?.code === "email_not_confirmed") {
          setBusy(false);
          await resendCode();
          return;
        }
        if (error) throw error;
        await goOn();
      }
    } catch (e) {
      const c = (e as { code?: string } | null)?.code;
      if (c === "invalid_credentials")
        setError(
          text(
            "Email or password is not correct. Try again or reset your password.",
            "Barua pepe au nenosiri si sahihi. Jaribu tena au badilisha nenosiri.",
          ),
        );
      else if (c === "user_already_exists")
        setError(
          text(
            "This email already has an account. Sign in instead.",
            "Barua pepe hii tayari ina akaunti. Ingia badala yake.",
          ),
        );
      // With shouldCreateUser false, Supabase answers an unknown number with otp_disabled.
      else if (
        method === "phone" &&
        mode === "login" &&
        (c === "otp_disabled" || c === "user_not_found")
      )
        setError(
          text(
            "No account uses this number. Create an account first.",
            "Hakuna akaunti inayotumia namba hii. Fungua akaunti kwanza.",
          ),
        );
      else if (c === "otp_disabled" || c === "phone_provider_disabled" || c === "sms_send_failed")
        setError(
          text(
            "Text-message sign-in is not available right now. Use email instead.",
            "Kuingia kwa SMS hakupatikani kwa sasa. Tumia barua pepe.",
          ),
        );
      else if (rateLimited(e))
        setError(
          text(
            "Too many attempts. Wait a minute and try again.",
            "Majaribio mengi mno. Subiri dakika moja ujaribu tena.",
          ),
        );
      else
        setError(
          text(
            "Unable to continue. Check your details and try again.",
            "Imeshindikana kuendelea. Hakiki taarifa zako ujaribu tena.",
          ),
        );
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: "google") {
    clear();
    setBusy(true);
    try {
      const { error } = await authClient.signInWithOAuth({
        provider,
        options: { redirectTo: returnUrl() },
      });
      if (error) throw error;
    } catch {
      setError(
        text(
          "Sign-in was not completed. Please try again.",
          "Kuingia hakukukamilika. Jaribu tena.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const title = text(
    mode === "signup"
      ? "Create your account"
      : mode === "reset"
        ? "Reset your password"
        : mode === "verify"
          ? method === "phone"
            ? "Enter your code"
            : "Confirm your email"
          : "Welcome back",
    mode === "signup"
      ? "Fungua akaunti"
      : mode === "reset"
        ? "Badilisha nenosiri"
        : mode === "verify"
          ? method === "phone"
            ? "Weka msimbo wako"
            : "Thibitisha barua pepe"
          : "Karibu tena",
  );
  const submitLabel = text(
    busy
      ? "Please wait…"
      : mode === "verify"
        ? "Verify and continue"
        : method === "phone"
          ? "Send code by SMS"
          : mode === "signup"
            ? "Create account"
            : mode === "reset"
              ? "Send reset link"
              : "Sign in",
    busy
      ? "Subiri…"
      : mode === "verify"
        ? "Thibitisha na uendelee"
        : method === "phone"
          ? "Tuma msimbo kwa SMS"
          : mode === "signup"
            ? "Fungua akaunti"
            : mode === "reset"
              ? "Tuma kiungo"
              : "Ingia",
  );
  const showCooldownNote =
    (mode === "verify" || (mode === "reset" && !!message)) && method === "email";

  return (
    <AppShell>
      <div className="mx-auto max-w-md">
        <PageTitle
          title={title}
          sub={text("Your health information stays private.", "Taarifa zako za afya ni binafsi.")}
        />
        {user ? (
          <div className="space-y-4">
            <p>{text("You are signed in.", "Umeingia.")}</p>
            <Button asChild>
              <Link to="/app/profile">
                {text("Go to my profile", "Nenda kwenye wasifu")}
                <ArrowRight />
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {phoneOn && mode !== "verify" && mode !== "reset" && (
              <div
                role="group"
                aria-label={text("Sign-in method", "Njia ya kuingia")}
                className="mb-5 grid grid-cols-2 gap-2 rounded-[14px] bg-muted p-1"
              >
                {(["email", "phone"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={method === m}
                    onClick={() => switchMethod(m)}
                    className={`flex min-h-11 items-center justify-center gap-2 rounded-[11px] text-[15px] font-semibold transition-colors ${method === m ? "bg-card text-primary shadow-sm dark:text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {m === "email" ? (
                      <Mail className="size-4" aria-hidden />
                    ) : (
                      <Smartphone className="size-4" aria-hidden />
                    )}
                    {m === "email" ? text("Email", "Barua pepe") : text("Phone", "Simu")}
                  </button>
                ))}
              </div>
            )}
            <form onSubmit={submit} className="space-y-5" noValidate={method === "phone"}>
              {method === "email" ? (
                <label className="block text-sm font-semibold">
                  {text("Email", "Barua pepe")}
                  <Input
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-2 h-12"
                  />
                </label>
              ) : (
                mode !== "verify" && (
                  <label className="block text-sm font-semibold">
                    {text("Mobile number", "Namba ya simu")}
                    <Input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      required
                      placeholder="0712 345 678"
                      aria-describedby="phone-hint"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-2 h-12"
                    />
                    <span
                      id="phone-hint"
                      className="mt-1.5 block text-[13px] font-normal text-muted-foreground"
                    >
                      {text(
                        "Tanzanian numbers: 07…, 06… or +255…",
                        "Namba za Tanzania: 07…, 06… au +255…",
                      )}
                    </span>
                  </label>
                )
              )}
              {mode === "verify" && (
                <label className="block text-sm font-semibold">
                  {text("6-digit code", "Msimbo wa tarakimu 6")}
                  <Input
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="mt-2 h-12 text-center text-2xl tracking-[0.5em]"
                  />
                  {method === "phone" && sentTo && (
                    <span className="mt-1.5 block text-[13px] font-normal text-muted-foreground">
                      {text(`Sent to ${sentTo}`, `Imetumwa kwa ${sentTo}`)}
                    </span>
                  )}
                </label>
              )}
              {method === "email" && mode !== "reset" && mode !== "verify" && (
                <label className="block text-sm font-semibold">
                  {text("Password", "Nenosiri") /* field label, not a secret: ggignore */}
                  <Input
                    type="password"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    minLength={8}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-2 h-12"
                  />
                </label>
              )}
              {mode === "signup" && (
                <>
                  <label className="block text-sm font-semibold">
                    {text("Date of birth (18+)", "Tarehe ya kuzaliwa (18+)")}
                    <Input
                      type="date"
                      required
                      value={birth}
                      onChange={(e) => setBirth(e.target.value)}
                      className="mt-2 h-12"
                    />
                  </label>
                  <label className="flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      required
                      checked={accepted}
                      onChange={(e) => setAccepted(e.target.checked)}
                      className="mt-1 size-5 shrink-0 accent-primary"
                    />
                    <span>
                      {text(
                        "I am 18 or older and accept the",
                        "Nina miaka 18 au zaidi na nakubali",
                      )}{" "}
                      <DomainLink destination="site" to="/terms" className="text-primary underline">
                        {text("terms", "masharti")}
                      </DomainLink>{" "}
                      {text("and", "na")}{" "}
                      <DomainLink
                        destination="site"
                        to="/privacy"
                        className="text-primary underline"
                      >
                        {text("privacy policy", "sera ya faragha")}
                      </DomainLink>
                      .
                    </span>
                  </label>
                </>
              )}
              <Button
                type="submit"
                disabled={busy || (mode === "reset" && cooldown.left > 0)}
                className="h-12 w-full"
              >
                {method === "phone" && mode !== "verify" ? <Smartphone /> : <Mail />}
                {submitLabel}
              </Button>
            </form>
            {mode === "verify" && (
              <div className="mt-4 flex flex-col items-center gap-1">
                <Button
                  variant="link"
                  className="min-h-11"
                  disabled={busy || cooldown.left > 0}
                  onClick={() => void resendCode()}
                >
                  {cooldown.left > 0
                    ? text(
                        `Send a new code in ${cooldown.left}s`,
                        `Tuma msimbo mpya baada ya sekunde ${cooldown.left}`,
                      )
                    : text("Send a new code", "Tuma msimbo mpya")}
                </Button>
              </div>
            )}
            {mode === "reset" && cooldown.left > 0 && (
              <p className="mt-3 text-center text-[13px] text-muted-foreground" aria-live="polite">
                {text(
                  `You can request another link in ${cooldown.left}s.`,
                  `Unaweza kuomba kiungo kingine baada ya sekunde ${cooldown.left}.`,
                )}
              </p>
            )}
            {showCooldownNote && (
              <p className="mt-3 rounded-[14px] bg-muted p-4 text-[15px] text-muted-foreground">
                {text(
                  "Emails can take a few minutes to arrive. Check your spam or promotions folder. If nothing comes after 5 minutes, check the address and send it again.",
                  "Barua pepe zinaweza kuchukua dakika chache kufika. Angalia folda ya spam au matangazo. Kama hakuna kitu baada ya dakika 5, hakiki anwani na utume tena.",
                )}
              </p>
            )}
            {googleOn && method === "email" && (mode === "login" || mode === "signup") && (
              <div className="mt-5 space-y-3 border-t pt-5">
                <p className="text-[13px] text-muted-foreground">
                  {text(
                    "Social sign-in requires adult registration before personal tools can be used.",
                    "Kuingia kupitia huduma nyingine kunahitaji usajili wa mtu mzima kabla ya kutumia zana binafsi.",
                  )}
                </p>
                <Button
                  variant="outline"
                  className="h-12 w-full"
                  disabled={busy}
                  onClick={() => void social("google")}
                >
                  {text("Continue with Google", "Endelea kwa Google")}
                </Button>
              </div>
            )}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {mode === "verify" ? (
                <Button
                  variant="link"
                  className="min-h-11"
                  onClick={() => {
                    setMode("login");
                    clear();
                  }}
                >
                  {text("Back to sign in", "Rudi kuingia")}
                </Button>
              ) : (
                <>
                  <Button
                    variant="link"
                    className="min-h-11"
                    onClick={() => {
                      setMode(mode === "signup" ? "login" : "signup");
                      clear();
                    }}
                  >
                    {text(
                      mode === "signup" ? "Already have an account? Sign in" : "Create account",
                      mode === "signup" ? "Una akaunti? Ingia" : "Fungua akaunti",
                    )}
                  </Button>
                  {method === "email" && (
                    <Button
                      variant="link"
                      className="min-h-11"
                      onClick={() => {
                        setMode(mode === "reset" ? "login" : "reset");
                        clear();
                      }}
                    >
                      {text(
                        mode === "reset" ? "Back to sign in" : "Forgot password?",
                        mode === "reset" ? "Rudi kuingia" : "Umesahau nenosiri?",
                      )}
                    </Button>
                  )}
                </>
              )}
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="mt-4 text-[15px] text-destructive">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="mt-4 rounded-lg bg-mint p-4 text-[15px]">
            {message}
          </p>
        )}
        <p className="mt-6 flex gap-2 text-[13px] text-muted-foreground">
          <LockKeyhole className="h-4 w-4 shrink-0" />
          {text(
            "Adults 18+ only in this pilot. Education is open to guests.",
            "Watu wazima 18+ pekee katika majaribio. Elimu iko wazi kwa wageni.",
          )}
        </p>
      </div>
    </AppShell>
  );
}
