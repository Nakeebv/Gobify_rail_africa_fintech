/** Captures settled screenshots of key routes for review. */
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
const BASE = "http://127.0.0.1:3100";
const OUT = "/tmp/globify-shots";
mkdirSync(OUT, { recursive: true });

const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const p = await ctx.newPage();

await p.goto(`${BASE}/`, { waitUntil: "networkidle" });
await p.waitForTimeout(1200);
await p.screenshot({ path: `${OUT}/10-hero.png` });
await p.locator("#assets").scrollIntoViewIfNeeded();
await p.waitForTimeout(600);
await p.screenshot({ path: `${OUT}/11-assets.png` });

// signed-in
await p.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await p.fill('input[name="email"]', "demo@globify.app");
await p.fill('input[name="password"]', "Globify#2026");
await p.click('button[type="submit"]');
await p.waitForFunction(() => location.pathname === "/app", null, { timeout: 15000 });
await p.waitForTimeout(1000);
await p.goto(`${BASE}/app/cards`, { waitUntil: "networkidle" });
await p.waitForTimeout(600);
await p.screenshot({ path: `${OUT}/12-cards-parked.png` });

await b.close();
console.log("shots written");
