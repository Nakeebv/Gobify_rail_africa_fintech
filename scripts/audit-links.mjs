/**
 * Dead-link audit: collects every internal href rendered on each page while
 * signed in, then requests each one. A route crawl cannot find these because
 * the link only breaks when followed.
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";

const CUSTOMER_PAGES = ["/app", "/app/wallets", "/app/transfers", "/app/cards", "/app/usd-account", "/app/kyc", "/app/settings", "/app/support", "/app/notifications"];
const ADMIN_PAGES = ["/admin", "/admin/transfers", "/admin/payouts", "/admin/reconciliation", "/admin/ledger", "/admin/users", "/admin/kyc", "/admin/compliance", "/admin/wallets", "/admin/cards", "/admin/providers", "/admin/webhooks", "/admin/rates", "/admin/team", "/admin/audit", "/admin/settings"];

const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = new Map();

async function collect(ctx, pages, label) {
  const page = await ctx.newPage();
  for (const route of pages) {
    await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });
    const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
    for (const h of hrefs) {
      if (!h || !h.startsWith("/") || h.startsWith("//")) continue;
      const clean = h.split("#")[0].split("?")[0];
      if (!clean) continue;
      if (!results.has(clean)) results.set(clean, { from: route, kind: label });
    }
  }
  await page.close();
}

// customer
const cctx = await browser.newContext({ reducedMotion: "reduce" });
{
  const p = await cctx.newPage();
  await p.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  await p.fill('input[name="email"]', "demo@globify.app");
  await p.fill('input[name="password"]', "Globify#2026");
  await p.click('button[type="submit"]');
  await p.waitForFunction(() => location.pathname === "/app", null, { timeout: 20000 });
  await p.close();
}
await collect(cctx, CUSTOMER_PAGES, "customer");

// admin
const actx = await browser.newContext({ reducedMotion: "reduce" });
{
  const p = await actx.newPage();
  await p.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await p.fill('input[name="email"]', "owner@globify.app");
  await p.fill('input[name="password"]', "Globify#2026");
  await p.click('button[type="submit"]');
  await p.waitForFunction(() => location.pathname === "/admin", null, { timeout: 20000 });
  await p.close();
}
await collect(actx, ADMIN_PAGES, "admin");

// request every collected link in both sessions
const broken = [];
for (const [href, meta] of results) {
  for (const ctx of [cctx, actx]) {
    const p = await ctx.newPage();
    const res = await p.goto(`${BASE}${href}`, { waitUntil: "domcontentloaded" }).catch(() => null);
    const status = res?.status() ?? 0;
    await p.close();
    if (status >= 400) broken.push({ href, status, ...meta });
  }
}

await browser.close();

const unique = [...new Map(broken.map((b) => [`${b.href}|${b.kind}`, b])).values()];
console.log(`\nchecked ${results.size} unique internal links`);
if (unique.length === 0) {
  console.log("no dead links");
} else {
  console.log(`\n${unique.length} dead links:\n`);
  for (const b of unique) console.log(`  ${b.status}  ${b.href.padEnd(42)} (linked from ${b.from}, ${b.kind})`);
}
process.exit(0);
