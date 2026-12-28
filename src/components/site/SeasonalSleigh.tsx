import santaSleigh from "@/assets/santa-sleigh.png";
import { seasonalTheme } from "@/lib/seasonal";
import { cn } from "@/lib/utils";

/** The December sleigh above the hero and the footer. Hidden unless VITE_SEASONAL_THEME allows it. */
export function SeasonalSleigh({ placement }: { placement: "hero" | "footer" }) {
  if (seasonalTheme() !== "december") return null;
  const footer = placement === "footer";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none relative h-28 w-full overflow-hidden sm:h-32 md:h-36",
        footer && "md:-mt-4",
      )}
    >
      <div
        className={cn(
          "santa-sleigh-flight absolute left-0 top-2 sm:top-3",
          footer ? "santa-sleigh-flight-footer" : "santa-sleigh-flight-hero",
        )}
      >
        <img
          src={santaSleigh}
          alt=""
          loading={footer ? "lazy" : undefined}
          width={728}
          height={320}
          className={cn(
            "santa-sleigh-bob h-24 w-auto max-w-none select-none sm:h-28 md:h-32",
            footer
              ? "drop-shadow-[0_10px_24px_rgba(0,0,0,0.45)]"
              : "drop-shadow-[0_12px_20px_rgba(32,12,64,0.18)]",
          )}
        />
      </div>
    </div>
  );
}
