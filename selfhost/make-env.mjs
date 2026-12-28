#!/usr/bin/env node
// Writes selfhost/.env with fresh random secrets, and prints nothing secret.
// Usage: node selfhost/make-env.mjs dev
//        node selfhost/make-env.mjs production https://api.sautisalama.health
import { createHmac, randomBytes } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const [mode, apiUrl] = process.argv.slice(2);
if (
  !["dev", "production"].includes(mode) ||
  (mode === "production" && !apiUrl?.startsWith("https://"))
) {
  console.error("usage: make-env.mjs dev | production https://<api host>");
  process.exit(2);
}
const file = fileURLToPath(new URL(".env", import.meta.url));
if (existsSync(file)) {
  console.error(
    "selfhost/.env already exists. Replacing it would sign everyone out; move it first.",
  );
  process.exit(1);
}
const dev = mode === "dev";
const secret = () => randomBytes(32).toString("hex");
const jwtSecret = secret();
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function key(role) {
  const iat = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ role, iss: "sauti-salama", iat, exp: iat + 5 * 365 * 86400 })}`;
  return `${body}.${createHmac("sha256", jwtSecret).update(body).digest("base64url")}`;
}
const url = dev ? "http://127.0.0.1:55621" : apiUrl.replace(/\/+$/, "");
const values = {
  PUBLIC_API_URL: url,
  SITE_URL: dev ? "http://localhost:3000" : "https://app.sautisalama.health",
  REDIRECT_URLS: dev
    ? "http://localhost:3000/**,http://localhost:4311/**"
    : "https://app.sautisalama.health/**,https://sautisalama.health/**,https://www.sautisalama.health/**",
  DB_HOST: dev ? "host.docker.internal" : "db",
  DB_PORT: 5432,
  DB_NAME: dev ? "sauti_salama_dev" : "sauti_salama",
  DB_ADMIN_PASSWORD: secret(),
  AUTH_DB_PASSWORD: secret(),
  API_DB_PASSWORD: secret(),
  JWT_SECRET: jwtSecret,
  ANON_KEY: key("anon"),
  SERVICE_ROLE_KEY: key("service_role"),
  SMTP_HOST: dev ? "mail" : "smtp.mx.cloudflare.net",
  SMTP_PORT: dev ? 1025 : 465,
  SMTP_USER: dev ? "" : "api_token",
  SMTP_PASS: "",
  SMTP_FROM: "noreply@sautisalama.health",
};
writeFileSync(
  file,
  Object.entries(values)
    .map(([k, v]) => `${k}=${v}`)
    .join("\n") + "\n",
  { mode: 0o600 },
);
console.log(
  `Wrote selfhost/.env for ${mode}.${dev ? "" : " Add the Cloudflare API token as SMTP_PASS."}`,
);
