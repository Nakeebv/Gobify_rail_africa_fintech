/**
 * Interaction audit.
 *
 * Many console pages navigate on row click rather than rendering an anchor, so a
 * link crawler misses them. This clicks real rows and checks the destination
 * for soft-404 text, which returns HTTP 200 and is therefore invisible to a
 * status-code audit.
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const DEAD = /not found|could not be found|nothing selected|no customer|no transfers yet|no payouts here|no entries match|no customers match/i;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const page = await ctx.newPage();

await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
await page.fill('input[name="email"]', "owner@globify.app");
await page.fill('input[name="password"]', "Globify#2026");
await page.click('button[type="submit"]');
await page.waitForFunction(() => location.pathname === "/admin", null, { timeout: 20000 });

const findings = [];

async function clickFirstRow(from, label) {
  await page.goto(`${BASE}${from}`, { waitUntil: "networkidle" });
  const row = page.locator("tbody tr").first();
  if (!(await row.count())) {
    findings.push({ from, label, result: "no rows to click" });
    return;
  }
  const before = page.url();
  await row.click();
  await page.waitForTimeout(900);
  const url = page.url();
  const text = await page.locator("body").innerText().catch(() => "");
  const dead = DEAD.test(text);
  findings.push({
    from, label,
    navigatedTo: url === before ? "(no navigation)" : url.replace(BASE, ""),
    softNotFound: dead,
    snippet: dead ? text.replace(/\s+/g, " ").slice(0, 140) : undefined,
  });
}

await clickFirstRow("/admin/payouts", "payout row");
await clickFirstRow("/admin/users", "customer row");
await clickFirstRow("/admin/reconciliation", "reconciliation run row");
await clickFirstRow("/admin/transfers", "transfer row");
await clickFirstRow("/admin/compliance", "AML alert row");
await clickFirstRow("/admin/webhooks", "webhook row");

// The live overview links to a customer by UUID; the users detail page still
// reads fixtures, so this is the most likely soft 404 in the product.
await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
const customerLink = page.locator('a[href^="/admin/users/"]').first();
if (await customerLink.count()) {
  const href = await customerLink.getAttribute("href");
  await customerLink.click();
  await page.waitForTimeout(900);
  const text = await page.locator("body").innerText().catch(() => "");
  findings.push({
    from: "/admin (overview)", label: "newest customer link",
    navigatedTo: (await page.url()).replace(BASE, ""),
    expected: href,
    softNotFound: /not found/i.test(text),
    snippet: /not found/i.test(text) ? text.replace(/\s+/g, " ").slice(0, 140) : undefined,
  });
} else {
  findings.push({ from: "/admin", label: "newest customer link", result: "no customer link rendered" });
}

await browser.close();

console.log("");
for (const f of findings) {
  // An empty table is a legitimate state on a database-backed page, and a row
  // that opens a drawer (compliance, webhooks) is navigation-free by design.
  // Only a soft 404 is a defect.
  const bad = f.softNotFound;
  const note = f.result?.startsWith("no rows") ? " (empty table — nothing to click)" : "";
  console.log(`${bad ? "BAD " : "ok  "} ${f.label.padEnd(24)} ${f.from}${note}`);
  if (f.navigatedTo) console.log(`      -> ${f.navigatedTo}`);
  if (f.result) console.log(`      ${f.result}`);
  if (f.softNotFound) console.log(`      SOFT 404: ${f.snippet}`);
}
process.exit(0);
