/** Captures a settled walkthrough of every key screen for review. */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";

const B = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const OUT = "/tmp/globify-tour";
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));

const shot = async (name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}.png` });
};

// marketing
await page.goto(`${B}/`, { waitUntil: "networkidle" });
await shot("01-landing");
await page.goto(`${B}/pricing`, { waitUntil: "networkidle" });
await shot("02-pricing");
await page.goto(`${B}/login`, { waitUntil: "networkidle" });
await shot("03-login");

// customer
await page.fill('input[name="email"]', "demo@globify.app");
await page.fill('input[name="password"]', "Globify#2026");
await page.click('button[type="submit"]');
await page.waitForFunction(() => location.pathname === "/app", null, { timeout: 20000 });
await shot("04-overview");

await page.goto(`${B}/app/wallets`, { waitUntil: "networkidle" });
await shot("05-wallets");
await page.goto(`${B}/app/transfers`, { waitUntil: "networkidle" });
await shot("06-transfers");
await page.goto(`${B}/app/receive`, { waitUntil: "networkidle" });
await shot("07-receive-gated");
await page.goto(`${B}/app/kyc`, { waitUntil: "networkidle" });
await shot("08-verification");

// logout, then staff
await page.goto(`${B}/app`, { waitUntil: "networkidle" });
await page.click('button[aria-label="Account menu"]');
await page.waitForTimeout(300);
await page.click('button:has-text("Log out")');
await page.waitForFunction(() => location.pathname === "/login", null, { timeout: 15000 });

await page.goto(`${B}/admin/login`, { waitUntil: "networkidle" });
await shot("09-admin-login");
await page.fill('input[name="email"]', "owner@globify.app");
await page.fill('input[name="password"]', "Globify#2026");
await page.click('button[type="submit"]');
await page.waitForFunction(() => location.pathname === "/admin", null, { timeout: 20000 });
await shot("10-admin-overview");
await page.goto(`${B}/admin/transfers`, { waitUntil: "networkidle" });
await shot("11-admin-transfers");

console.log("console errors:", errors.length ? errors.slice(0, 3) : "none");
await browser.close();
