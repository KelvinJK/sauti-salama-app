import { describe, expect, it } from "vitest";
import { activeTab } from "@/components/app/AppShell";

describe("App tab highlighting", () => {
  it.each([
    ["/app/home", "/app/home"],
    ["/app/journal/new", "/app/cycle"],
    ["/app/check-ins", "/app/cycle"],
    ["/app/growth", "/app/care"],
    ["/app/pregnancy", "/app/care"],
    ["/app/profile", "/app/menu"],
    ["/app/learn", "/app/learn"],
  ])("%s lights the %s tab", (path, tab) => {
    expect(activeTab(path)).toBe(tab);
  });
  it("does not match look-alike paths or pages outside the tabs", () => {
    expect(activeTab("/app/homework")).toBeUndefined();
    expect(activeTab("/app/search")).toBeUndefined();
  });
});
