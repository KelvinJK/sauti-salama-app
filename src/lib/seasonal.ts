// Holiday graphics on the public site, switched by VITE_SEASONAL_THEME at build time:
//   none      never show them
//   december  always show the December sleigh
//   auto      (default, or unset) show it during December only
export type SeasonalTheme = "none" | "december";

export function seasonalTheme(
  setting: string | undefined = import.meta.env["VITE_SEASONAL_THEME"] as string | undefined,
  today: Date = new Date(),
): SeasonalTheme {
  const value = (setting ?? "auto").trim().toLowerCase();
  if (value === "none" || value === "off") return "none";
  if (value === "december") return "december";
  return today.getMonth() === 11 ? "december" : "none";
}
