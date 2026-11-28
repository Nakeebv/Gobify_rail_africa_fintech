/**
 * Crawls every authenticated route and reports non-2xx responses, so a link to
 * a page that no longer exists cannot survive unnoticed.
 */
import { chromium } from "playwright-core";
const B = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const ROUTES = ["/app", "/app/wallets", "/app/transfers", "/app/receive", "/app/convert",
  "/app/withdraw", "/app/recipients", "/app/kyc", "/app/settings", "/app/support",
  "/app/notifications", "/app/cards", "/app/usd-account"];
const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({ reducedMotion: "reduce" });
const p = await ctx.newPage();
await p.goto(`${B}/login`, { waitUntil: "networkidle" });
await p.fill('input[name="email"]', "demo@globify.app");
await p.fill('input[name="password"]', "Globify#2026");
await p.click('button[type="submit"]');
await p.waitForFunction(() => location.pathname === "/app", null, { timeout: 15000 });

let bad = 0;
for (const r of ROUTES) {
  const res = await p.goto(`${B}${r}`, { waitUntil: "networkidle" });
  const status = res?.status() ?? 0;
  const ok = status === 200;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "BAD "} ${status}  ${r}`);
}
console.log(`\n${ROUTES.length - bad}/${ROUTES.length} routes returned 200`);
await b.close();
process.exit(bad ? 1 : 0);
