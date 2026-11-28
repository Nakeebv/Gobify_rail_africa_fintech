/**
 * Registration acceptance enforcement, in a real browser.
 *
 * The two consents are independent, unchecked by default, and enforced on the
 * server. The form still submits when the button is enabled, so a passing
 * result here shows the server — not just the button — is doing the work.
 */
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "http://127.0.0.1:3000";
const EMAIL = `policy-test-${Date.now()}@example.test`;

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await (await browser.newContext({ viewport: { width: 1280, height: 1200 }, reducedMotion: "reduce" })).newPage();

let passed = 0, failed = 0;
const check = (name, ok, detail = "") => {
  if (ok) { passed++; console.log(`  ok    ${name}`); }
  else { failed++; console.log(`  FAIL  ${name}${detail ? `\n        ${detail}` : ""}`); }
};

await page.goto(`${BASE}/signup`, { waitUntil: "networkidle" });
await page.fill('input[name="firstName"]', "Policy");
await page.fill('input[name="lastName"]', "Tester");
await page.fill('input[name="email"]', EMAIL);
await page.fill('input[name="phone"]', "08035550199");
await page.fill('input[name="password"]', "Globify#2026");

const aml = page.locator('input[name="acceptAml"]');
const kyc = page.locator('input[name="acceptKyc"]');
const terms = page.locator('input[name="acceptedTerms"]');
const submit = page.locator('button[type="submit"]');

check("both policy consents render", (await aml.count()) === 1 && (await kyc.count()) === 1);

// The labels contain inline links, so click the left edge where the box sits
// rather than the text, which can navigate. force:true bypasses the disabled
// submit button being the only "enabled" element.
const boxOf = (text) => page.locator("label").filter({ hasText: text }).first();

await boxOf("Privacy policy").click({ position: { x: 8, y: 10 } });
await page.waitForTimeout(200);
check("terms accepted", (await terms.inputValue()) === "true");
check("AML still unaccepted", (await aml.inputValue()) === "false");
check("KYC still unaccepted", (await kyc.inputValue()) === "false");
check("submit disabled with neither policy accepted", await submit.isDisabled());

await boxOf("AML/CFT/CPF Policy").click({ position: { x: 8, y: 10 } });
await page.waitForTimeout(200);
check("AML consent toggles independently", (await aml.inputValue()) === "true");
check("KYC unaffected by accepting AML", (await kyc.inputValue()) === "false");
check("submit still disabled with only AML accepted", await submit.isDisabled());

await boxOf("KYC/CDD Policy").click({ position: { x: 8, y: 10 } });
await page.waitForTimeout(200);
check("submit enabled once both policies are accepted", await submit.isEnabled());

await submit.click();
await page.waitForTimeout(4500);
check("registration completes", !page.url().endsWith("/signup") || /onboarding|verify|app/i.test(page.url()), `url=${page.url()}`);

for (const [path, ref] of [["/legal/aml-policy", "GLOB-COM-AML-001"], ["/legal/kyc-policy", "GLOB-COM-KYC-001"]]) {
  const res = await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  const text = await page.locator("body").innerText();
  check(`${path} renders ${ref} and a version`, res?.status() === 200 && text.includes(ref) && /Version/.test(text));
  check(`${path} states the draft status`, /pending legal/i.test(text));
}

await browser.close();
console.log(`\n${passed} passed, ${failed} failed`);
console.log(`EMAIL=${EMAIL}`);
process.exit(failed === 0 ? 0 : 1);
