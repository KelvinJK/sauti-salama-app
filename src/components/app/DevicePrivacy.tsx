import { useState } from "react";
import { Download, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppText } from "@/lib/app-copy";
import { buildDeviceExport } from "@/lib/account-export";
import { readDeviceNutrition, readDeviceRecords, wipeDeviceVault } from "@/lib/device-vault";
import { useVault } from "./VaultProvider";

function saveJson(name: string, data: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Guests: export or erase everything the encrypted vault holds on this device.
export function DevicePrivacyControls() {
  const text = useAppText();
  const vault = useVault();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [done, setDone] = useState(""),
    [deleting, setDeleting] = useState(false),
    [confirmation, setConfirmation] = useState("");
  if (!vault.configured && !done) return null;
  async function download() {
    setBusy(true);
    setError("");
    try {
      const key = await vault.ensureKey();
      const [records, nutrition] = await Promise.all([
        readDeviceRecords(vault.owner, key),
        readDeviceNutrition(vault.owner, key),
      ]);
      saveJson(
        "sautisalama-device-records.json",
        buildDeviceExport(vault.owner, records, nutrition),
      );
    } catch {
      setError(text("The download could not be prepared.", "Upakuaji haukuandaliwa."));
    } finally {
      setBusy(false);
    }
  }
  async function erase() {
    setBusy(true);
    setError("");
    try {
      await wipeDeviceVault(vault.owner);
      vault.lock();
      vault.changed();
      setDeleting(false);
      setConfirmation("");
      setDone(
        text(
          "Everything saved on this device has been deleted, including your PIN.",
          "Kila kitu kilichohifadhiwa kwenye kifaa hiki kimefutwa, pamoja na PIN yako.",
        ),
      );
    } catch {
      setError(
        text(
          "Device data could not be deleted. Please try again.",
          "Data ya kifaa haikufutwa. Jaribu tena.",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-labelledby="device-privacy" className="mt-10 border-t pt-7">
      <h2 id="device-privacy" className="mb-2 flex items-center gap-2 text-xl font-bold">
        <ShieldCheck className="text-teal" aria-hidden />
        {text("Data on this device", "Data kwenye kifaa hiki")}
      </h2>
      {done ? (
        <p role="status" className="text-base">
          {done}
        </p>
      ) : (
        <>
          <p className="mb-5 text-[15px] text-muted-foreground">
            {text(
              "Records you saved as a guest are encrypted on this device only. Download a copy or delete them all. Downloaded files are not encrypted; keep them safe.",
              "Kumbukumbu ulizohifadhi kama mgeni zimesimbwa kwenye kifaa hiki pekee. Pakua nakala au uzifute zote. Faili zilizopakuliwa hazijasimbwa; zilinde.",
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="outline"
              className="min-h-11"
              disabled={busy}
              onClick={() => void download()}
            >
              <Download />
              {text("Download data on this device", "Pakua data ya kifaa hiki")}
            </Button>
            <Button
              variant="destructive"
              className="min-h-11"
              disabled={busy}
              onClick={() => setDeleting(true)}
            >
              <Trash2 />
              {text("Delete data on this device", "Futa data ya kifaa hiki")}
            </Button>
          </div>
          {deleting && (
            <div
              role="group"
              aria-label={text("Delete data on this device", "Futa data ya kifaa hiki")}
              className="mt-5 space-y-4 rounded-lg border border-destructive p-5"
            >
              <p className="font-semibold">
                {text(
                  "This permanently deletes every record, meal plan and your PIN on this device. It cannot be undone. Type DELETE to confirm.",
                  "Hii inafuta kabisa kila kumbukumbu, mpango wa chakula na PIN yako kwenye kifaa hiki. Haiwezi kurejeshwa. Andika DELETE kuthibitisha.",
                )}
              </p>
              <Input
                aria-label={text("Deletion confirmation", "Uthibitisho wa kufuta")}
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                className="h-12"
              />
              <div className="flex gap-3">
                <Button
                  variant="destructive"
                  className="min-h-11"
                  disabled={confirmation !== "DELETE" || busy}
                  onClick={() => void erase()}
                >
                  {text("Delete permanently", "Futa kabisa")}
                </Button>
                <Button variant="outline" className="min-h-11" onClick={() => setDeleting(false)}>
                  {text("Cancel", "Ghairi")}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-4 text-destructive">
          {error}
        </p>
      )}
    </section>
  );
}
