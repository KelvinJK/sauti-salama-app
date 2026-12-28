import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return name === "test" ? [] : files(p);
    return /\.(ts|tsx)$/.test(name) && !name.endsWith(".gen.ts") ? [p] : [];
  });
}

const all = files(root).map((p) => ({ path: relative(root, p), src: readFileSync(p, "utf8") }));
const insideBoundary = (path: string) =>
  path.startsWith("lib/repositories/") || path.startsWith("integrations/");

describe("data boundary", () => {
  it("only the repositories import the browser Supabase client", () => {
    const offenders = all
      .filter((f) => !insideBoundary(f.path))
      .filter((f) => /from\s+["']@\/integrations\/supabase\/client["']/.test(f.src))
      .map((f) => f.path);
    expect(offenders).toEqual([]);
  });

  it("pages, components and server functions do not query tables or call RPCs themselves", () => {
    const offenders = all
      .filter((f) => !insideBoundary(f.path))
      .filter((f) => /\.from\(\s*["'`][a-z_]+["'`]\s*\)|\.rpc\(/.test(f.src))
      .map((f) => f.path);
    expect(offenders).toEqual([]);
  });

  it("no page or component calls supabase.auth directly", () => {
    const offenders = all
      .filter((f) => !insideBoundary(f.path))
      .filter((f) => /\bsupabase\.auth\./.test(f.src))
      .map((f) => f.path);
    expect(offenders).toEqual([]);
  });
});
