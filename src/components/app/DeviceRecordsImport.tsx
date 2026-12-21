import { useEffect, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Smartphone, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveRecord } from "@/lib/app.functions";
import { useAppText } from "@/lib/app-copy";
import { unlockVault, validPin, vaultConfigured } from "@/lib/device-vault";
import { GUEST_OWNER, deviceHasData, moveDeviceRecordsToAccount } from "@/lib/device-import";
import { saveNutrition } from "@/lib/nutrition.functions";

// Shown to a registered account holder when this device still holds records
// saved before they signed in. Those records only exist on this device until moved.
export function DeviceRecordsImport() {
  const text = useAppText();
  const save = useServerFn(saveRecord);
  const savePlan = useServerFn(saveNutrition);
  const queryClient = useQueryClient();
  const [hasVault, setHasVault] = useState(false);
  const [pin, setPin] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState("");
  useEffect(() => {
    void vaultConfigured(GUEST_OWNER)
      .then(setHasVault)
      .catch(() => setHasVault(false));
  }, []);
  if (!hasVault && !done) return null;
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setDone("");
    if (!validPin(pin)) {
      setError(
        text(
          "Enter the six-digit PIN you used on this device.",
          "Weka PIN ya tarakimu sita uliyotumia kwenye kifaa hiki.",
        ),
      );
      return;
    }
    setBusy(true);
    try {
      const key = await unlockVault(GUEST_OWNER, pin);
      if (!(await deviceHasData(key))) {
        setDone(
          text(
            "There are no device records left to move.",
            "Hakuna kumbukumbu za kifaa zilizobaki kuhamisha.",
          ),
        );
        setHasVault(false);
        return;
      }
      const moved = await moveDeviceRecordsToAccount(
        key,
        (input) => save({ data: input }) as Promise<{ id: string }>,
        GUEST_OWNER,
        (input) => savePlan({ data: input }),
      );
      await queryClient.invalidateQueries({ queryKey: ["records"] });
      await queryClient.invalidateQueries({ queryKey: ["nutrition"] });
      const plan = moved.nutrition
        ? text(" Your child meal plan moved too.", " Mpango wa chakula wa mtoto nao umehamishwa.")
        : "";
      setDone(
        text(
          `${moved.records} records moved to your account. They are now kept safely even if you change phones.`,
          `Kumbukumbu ${moved.records} zimehamishiwa kwenye akaunti yako. Sasa zimehifadhiwa hata ukibadilisha simu.`,
        ) + plan,
      );
      setHasVault(false);
    } catch (e) {
      const message = e instanceof Error ? e.message : "";
      setError(
        /PIN|Wait|attempts/.test(message)
          ? message
          : text(
              "Some records were not moved. Nothing was lost — try again.",
              "Baadhi ya kumbukumbu hazijahamishwa. Hakuna kilichopotea — jaribu tena.",
            ),
      );
    } finally {
      setBusy(false);
      setPin("");
    }
  }
  return (
    <section
      className="mb-8 rounded-2xl border border-primary/30 bg-primary/5 p-5"
      aria-labelledby="device-import-title"
    >
      <h2 id="device-import-title" className="flex items-center gap-2 text-lg font-bold">
        <Smartphone className="h-5 w-5" />
        {text("Records saved on this device", "Kumbukumbu zilizohifadhiwa kwenye kifaa hiki")}
      </h2>
      {done ? (
        <p role="status" className="mt-3 text-base">
          {done}
        </p>
      ) : (
        <>
          <p className="mt-2 text-base text-muted-foreground">
            {text(
              "Before you signed in, you saved private records on this device. Move them into your account so they are not lost if this phone is lost, reset or changed.",
              "Kabla ya kuingia, ulihifadhi kumbukumbu binafsi kwenye kifaa hiki. Zihamishe kwenye akaunti yako ili zisipotee simu ikipotea, ikifutwa au ukibadilisha.",
            )}
          </p>
          <form onSubmit={submit} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block flex-1 text-sm font-semibold">
              {text("Device PIN (6 digits)", "PIN ya kifaa (tarakimu 6)")}
              <Input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                pattern="[0-9]{6}"
                maxLength={6}
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="mt-2 h-12"
              />
            </label>
            <Button type="submit" disabled={busy} className="h-12">
              <UploadCloud />
              {text(
                busy ? "Moving…" : "Move to my account",
                busy ? "Inahamisha…" : "Hamishia akaunti yangu",
              )}
            </Button>
          </form>
        </>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
