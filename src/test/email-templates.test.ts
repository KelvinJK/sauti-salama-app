import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JS build script without types
import { EMAILS, render } from "../../scripts/build-emails.mjs";

const read = (f: string) => readFileSync(f, "utf8");
const compose = read("selfhost/docker-compose.yml");

describe("account emails", () => {
  for (const [name, email] of Object.entries(
    EMAILS as Record<string, { code?: boolean; button?: string[] }>,
  )) {
    const html = read(`supabase/templates/${name}.html`);
    it(`${name} is built from the script, connected, and has its code or link`, () => {
      expect(html).toBe(render(email));
      expect(compose).toContain(`/templates/${name}.html`);
      expect(html.includes("{{ .Token }}")).toBe(!!email.code);
      if (email.button) expect(html).toContain(`href="${email.button[2]}"`);
      expect(html).toContain('lang="sw"');
    });
  }
});
