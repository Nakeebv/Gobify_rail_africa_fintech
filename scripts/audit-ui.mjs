/**
 * Exhaustive UI audit: signs in as each role and visits every route, recording
 * HTTP status, console errors, page errors and any error-boundary text.
 *
 * Run: node scripts/audit-ui.mjs
 */
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT = "/tmp/globify-audit";
mkdirSync(OUT, { recursive: true });

const CUSTOMER_ROUTES = [
  "/app", "/app/wallets", "/app/receive", "/app/convert", "/app/withdraw",
  "/app/transfers", "/app/recipients", "/app/cards", "/app/cards/new",
  "/app/usd-account", "/app/kyc", "/app/settings", "/app/notifications", "/app/support",
];

const ADMIN_ROUTES = [
  "/admin", "/admin/transfers", "/admin/payouts", "/admin/reconciliation", "/admin/ledger",
  "/admin/users", "/admin/kyc", "/admin/compliance", "/admin/wallets", "/admin/cards",
  "/admin/providers", "/admin/webhooks", "/admin/rates", "/admin/team", "/admin/audit",
  "/admin/settings",
];

const PUBLIC_ROUTES = ["/", "/pricing", "/security", "/help", "/legal/terms", "/login", "/signup"];

const findings = [];

async function signIn(page, email, password, expectPath) {
  await page.goto(`${BASE}/login`, { waitUntil: "networkidle" });
  // admin login lives at a different path
  if (expectPath.startsWith("/admin")) await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForFunction((p) => location.pathname === p, expectPath, { timeout: 20000 });
}

async function visit(page, route, kind) {
  const consoleErrors = [];
  const pageErrors = [];
  const onConsole = (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 200));
  const onPageError = (e) => pageErrors.push(String(e).slice(0, 200));
  page.on("console", onConsole);
  page.on("pageerror", onPageError);

  let status = 0;
  try {
    const res = await page.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 25000 });
    status = res?.status() ?? 0;
    await page.waitForTimeout(400);
  } catch (e) {
    pageErrors.push(`navigation: ${String(e).slice(0, 120)}`);
  }

  const bodyText = await page.locator("body").innerText().catch(() => "");
  const hasBoundary = /Application error|something went wrong|Unhandled Runtime Error|404|This page could not be found/i.test(bodyText);
  const slug = route.replace(/\//g, "_") || "root";

  if (status >= 400 || pageErrors.length || hasBoundary) {
    await page.screenshot({ path: `${OUT}/${kind}${slug}.png` }).catch(() => {});
  }

  findings.push({
    kind, route, status,
    consoleErrors: [...new Set(consoleErrors)],
    pageErrors: [...new Set(pageErrors)],
    errorBoundary: hasBoundary,
    bodySnippet: hasBoundary ? bodyText.replace(/\s+/g, " ").slice(0, 160) : undefined,
  });

  page.off("console", onConsole);
  page.off("pageerror", onPageError);
}

const browser = await chromium.launch({ channel: "chrome", headless: true });

// --- public ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  for (const r of PUBLIC_ROUTES) await visit(page, r, "public");
  await ctx.close();
}

// --- customer ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  try {
    await signIn(page, "demo@globify.app", "Globify#2026", "/app");
    for (const r of CUSTOMER_ROUTES) await visit(page, r, "customer");
  } catch (e) {
    findings.push({ kind: "customer", route: "SIGN-IN", status: 0, pageErrors: [String(e).slice(0, 160)] });
  }
  await ctx.close();
}

// --- admin ---
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  try {
    await signIn(page, "owner@globify.app", "Globify#2026", "/admin");
    for (const r of ADMIN_ROUTES) await visit(page, r, "admin");
  } catch (e) {
    findings.push({ kind: "admin", route: "SIGN-IN", status: 0, pageErrors: [String(e).slice(0, 160)] });
  }
  await ctx.close();
}

await browser.close();

writeFileSync(`${OUT}/findings.json`, JSON.stringify(findings, null, 2));

const bad = findings.filter((f) => f.status >= 400 || f.pageErrors.length || f.errorBoundary);
console.log(`\nvisited ${findings.length} routes, ${bad.length} with problems\n`);
for (const f of findings) {
  const ok = f.status < 400 && !f.pageErrors.length && !f.errorBoundary;
  if (!ok) {
    console.log(`BAD  ${String(f.status).padEnd(4)} ${f.kind.padEnd(9)} ${f.route}`);
    if (f.pageErrors.length) console.log(`     pageerror: ${f.pageErrors[0]}`);
    if (f.consoleErrors.length) console.log(`     console:   ${f.consoleErrors[0]}`);
    if (f.errorBoundary) console.log(`     text:      ${f.bodySnippet}`);
  }
}
const clean = findings.length - bad.length;
console.log(`\n${clean}/${findings.length} routes clean`);
process.exit(0);
