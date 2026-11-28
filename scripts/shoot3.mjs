import { chromium } from "playwright-core";
const B = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const b = await chromium.launch({ channel: "chrome", headless: true });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" });
const p = await ctx.newPage();
const errs = [];
p.on("pageerror", (e) => errs.push(String(e)));
await p.goto(`${B}/login`, { waitUntil: "networkidle" });
await p.fill('input[name="email"]', "demo@globify.app");
await p.fill('input[name="password"]', "Globify#2026");
await p.click('button[type="submit"]');
await p.waitForFunction(() => location.pathname === "/app", null, { timeout: 15000 });

await p.goto(`${B}/app/wallets`, { waitUntil: "networkidle" });
await p.waitForTimeout(800);
await p.screenshot({ path: "/tmp/globify-shots/21-wallets.png" });

// Exercise the real integration seam: create an address while the provider is disabled.
const btn = p.locator('button:has-text("Create on")').first();
if (await btn.count()) {
  await btn.click();
  await p.waitForTimeout(2500);
  await p.screenshot({ path: "/tmp/globify-shots/22-address-refused.png" });
  console.log("seam message:", (await p.locator("body").innerText()).match(/Address not issued[\s\S]{0,160}/)?.[0]?.replace(/\s+/g, " "));
}

await p.goto(`${B}/app/transfers`, { waitUntil: "networkidle" });
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/globify-shots/23-transfers.png" });
console.log("pageerrors:", errs.length ? errs.slice(0,2) : "none");
await b.close();
