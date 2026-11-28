/**
 * End-to-end auth smoke test in a real Chrome.
 *
 * Verifies the paths a user actually takes: sign in, reach the app, sign out,
 * console sign in, and that a protected route bounces an anonymous visitor.
 */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const OUT = "/tmp/globify-shots";
mkdirSync(OUT, { recursive: true });

const waitForPath = async (page, path) => {
  // Server-action redirects are soft navigations: there is no "load" event, so
  // waitForURL({ waitUntil: "load" }) would time out even though the URL changed.
  await page.waitForFunction((p) => location.pathname === p, path, { timeout: 15000 });
};

const results = [];
const check = (name, pass, detail = "") => {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
};

const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, reducedMotion: "reduce" });
const page = await context.newPage();
const consoleErrors = [];
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));
page.on("pageerror", (e) => consoleErrors.push(String(e)));

try {
  // 1. Anonymous visit to the app redirects to login.
  await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  check("anonymous /app redirects to /login", page.url().endsWith("/login"), page.url());

  // 2. Wrong password is rejected with a message and stays on /login.
  await page.fill('input[name="email"]', "demo@globify.app");
  await page.fill('input[name="password"]', "definitely-not-the-password");
  await page.click('button[type="submit"]');
  const rejectedVisible = await page
    .waitForSelector("text=do not match an account", { timeout: 15000 })
    .then(() => true)
    .catch(() => false);
  check("wrong password rejected", rejectedVisible && page.url().endsWith("/login"), page.url());

  // 3. Correct credentials reach the app. Wait for the action to settle first,
  // otherwise the second click lands on a button that is still disabled.
  await page.waitForFunction(() => {
    const b = document.querySelector('button[type="submit"]');
    return b && !b.disabled;
  }, { timeout: 15000 });
  await page.fill('input[name="password"]', "Globify#2026");
  await page.click('button[type="submit"]');
  await waitForPath(page, "/app");
  check("valid login reaches /app", page.url().endsWith("/app"), page.url());

  const greeting = await page.locator("h1").first().innerText().catch(() => "");
  check("app greets the signed-in customer", /Adaeze/.test(greeting), greeting);
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/01-app-overview.png`, fullPage: false });

  // 4. Console is refused for a customer session.
  await page.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
  check("customer session cannot open /admin", page.url().endsWith("/admin/login"), page.url());

  // 5. Log out returns to /login and the app is closed again.
  await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  await page.click('button[aria-label="Account menu"]');
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/02-account-menu.png` });
  await page.click('button:has-text("Log out")');
  await waitForPath(page, "/login");
  check("logout returns to /login", page.url().endsWith("/login"), page.url());

  await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  check("app closed after logout", page.url().endsWith("/login"), page.url());

  // 6. Console sign in.
  await page.goto(`${BASE}/admin/login`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${OUT}/03-admin-login.png` });
  await page.fill('input[name="email"]', "owner@globify.app");
  await page.fill('input[name="password"]', "Globify#2026");
  await page.click('button[type="submit"]');
  await waitForPath(page, "/admin");
  check("staff login reaches /admin", page.url().endsWith("/admin"), page.url());
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/04-admin-overview.png` });

  // 7. Marketing site renders for anonymous visitors.
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const brand = await page.locator("header").first().innerText();
  check("landing shows Globify wordmark", /Globify/.test(brand), brand.replace(/\s+/g, " ").slice(0, 60));
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/05-landing.png` });

  await page.goto(`${BASE}/pricing`, { waitUntil: "networkidle" });
  await page.screenshot({ path: `${OUT}/06-pricing.png` });

  check("no console errors", consoleErrors.length === 0, consoleErrors.slice(0, 2).join(" | "));
} catch (error) {
  check("script completed", false, String(error).slice(0, 200));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length === 0 ? 0 : 1);
