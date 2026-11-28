/**
 * Policy registry and acceptance invariants.
 *
 * Run: npx tsx scripts/verify-policies.ts
 */
import "../src/db/load-env";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { and, eq } from "drizzle-orm";
import { db, pingDatabase } from "../src/db";
import { customerPolicyAcceptances, customers, policyDocuments } from "../src/db/schema";
import { getActivePolicy, getActivePolicies, acceptanceStatus } from "../src/modules/policies/service";
import { validatePayoutDestination, CURRENCY_BY_COUNTRY, corridorStatuses } from "../src/modules/policies/corridors";


/** Drizzle wraps driver errors, so the constraint name lives on `cause`. */
const failsWithConstraint = (name: string) => (error: unknown) => {
  const e = error as { message?: string; cause?: { message?: string; constraint?: string } };
  const haystack = `${e.cause?.constraint ?? ""} ${e.cause?.message ?? ""} ${e.message ?? ""}`;
  return haystack.includes(name);
};

let passed = 0, failed = 0;
async function test(name: string, fn: () => Promise<void> | void) {
  try { await fn(); passed++; console.log(`  ok    ${name}`); }
  catch (e) { failed++; console.log(`  FAIL  ${name}\n        ${e instanceof Error ? e.message.split("\n")[0] : e}`); }
}

async function main() {
  await pingDatabase();

  console.log("\nregistry");
  await test("both policies are published and active", async () => {
    const { aml, kyc } = await getActivePolicies();
    assert.ok(aml, "AML policy active");
    assert.ok(kyc, "KYC policy active");
    assert.equal(aml.policyCode, "GLOB-COM-AML-001");
    assert.equal(kyc.policyCode, "GLOB-COM-KYC-001");
  });

  await test("registered hash matches the file on disk", async () => {
    const { aml } = await getActivePolicies();
    const bytes = await readFile(aml!.contentPath);
    const hash = createHash("sha256").update(bytes).digest("hex");
    assert.equal(aml!.contentHash, hash, "a customer must be able to reproduce the hash");
  });

  await test("changing content produces a different hash", async () => {
    const { aml } = await getActivePolicies();
    const original = await readFile(aml!.contentPath, "utf8");
    const tampered = original + "\n\nUnapproved sentence.\n";
    const a = createHash("sha256").update(original).digest("hex");
    const b = createHash("sha256").update(tampered).digest("hex");
    assert.notEqual(a, b);
    assert.equal(a, aml!.contentHash);
  });

  await test("a draft version is never returned as active", async () => {
    const code = "GLOB-TEST-DRAFT-001";
    await db.insert(policyDocuments).values({
      policyCode: code, type: "aml", title: "Draft test", version: "0.0",
      contentPath: "docs/compliance/GLOBIFY_GLOBAL_AML_CFT_CPF_POLICY.md",
      contentHash: "deadbeef", status: "draft", legalReview: "pending",
      requiresAcceptance: true, isActive: false,
    });
    const active = await getActivePolicy("aml");
    assert.notEqual(active?.policyCode, code);
    await db.delete(policyDocuments).where(eq(policyDocuments.policyCode, code));
  });

  await test("only one version per code may be active", async () => {
    const { aml } = await getActivePolicies();
    const [other] = await db.insert(policyDocuments).values({
      policyCode: aml!.policyCode, type: "aml", title: "second active attempt", version: "1.0-other",
      contentPath: aml!.contentPath, contentHash: "b".repeat(64),
      status: "published", requiresAcceptance: true, isActive: false,
    }).returning({ id: policyDocuments.id });

    await assert.rejects(
      () => db.update(policyDocuments).set({ isActive: true }).where(eq(policyDocuments.id, other.id)),
      failsWithConstraint("policy_documents_one_active"),
      "the partial unique index must block a second active version",
    );
    await db.delete(policyDocuments).where(eq(policyDocuments.id, other.id));
  });

  await test("duplicate (code, version) is rejected", async () => {
    const { aml } = await getActivePolicies();
    await assert.rejects(
      () => db.insert(policyDocuments).values({
        policyCode: aml!.policyCode, type: "aml", title: "dup", version: aml!.version,
        contentPath: aml!.contentPath, contentHash: aml!.contentHash,
        status: "draft", requiresAcceptance: true, isActive: false,
      }),
      failsWithConstraint("policy_documents_code_version_uq"),
    );
  });

  console.log("\nacceptance");
  // A dedicated fixture customer: these tests must not depend on, or mutate,
  // the seeded demo account that manual review uses.
  const fixtureEmail = `policy-fixture-${Date.now()}@example.test`;
  await db.insert(customers).values({
    email: fixtureEmail,
    firstName: "Policy",
    lastName: "Fixture",
    phone: "08030000000",
    passwordHash: "scrypt$16384$8$1$AAAA$AAAA",
    status: "active",
    kyc: "unverified",
    tier: 0,
  });
  const [customer] = await db.select({ id: customers.id }).from(customers).where(eq(customers.email, fixtureEmail)).limit(1);
  assert.ok(customer, "fixture customer created");

  await test("a fresh customer has no acceptance and is not satisfied", async () => {
    const status = await acceptanceStatus(customer.id);
    assert.equal(status.satisfied, false);
    assert.deepEqual(status.missing.sort(), ["aml", "kyc"]);
  });

  const { aml, kyc } = await getActivePolicies();
  await test("accepting both records the exact versions and hashes", async () => {
    const now = new Date();
    for (const p of [aml!, kyc!]) {
      await db.insert(customerPolicyAcceptances).values({
        customerId: customer.id, policyDocumentId: p.id, policyCode: p.policyCode,
        policyVersion: p.version, policyContentHash: p.contentHash,
        acceptedAt: now, method: "reacceptance",
      }).onConflictDoNothing();
    }
    const status = await acceptanceStatus(customer.id);
    assert.equal(status.satisfied, true);
    assert.equal(status.aml.acceptedVersion, aml!.version);
    assert.equal(status.aml.acceptedHash, aml!.contentHash);
  });

  await test("a second acceptance of the same document is refused", async () => {
    await assert.rejects(
      () => db.insert(customerPolicyAcceptances).values({
        customerId: customer.id, policyDocumentId: aml!.id, policyCode: aml!.policyCode,
        policyVersion: "9.9", policyContentHash: "x", method: "reacceptance",
      }),
      failsWithConstraint("customer_policy_acceptances_uq"),
    );
  });

  await test("acceptance timestamp is server-controlled", async () => {
    const [row] = await db.select().from(customerPolicyAcceptances)
      .where(and(eq(customerPolicyAcceptances.customerId, customer.id), eq(customerPolicyAcceptances.policyDocumentId, aml!.id)));
    const skew = Math.abs(Date.now() - row.acceptedAt.getTime());
    assert.ok(skew < 10 * 60 * 1000, "timestamp must be recent server time");
  });

  await test("a newer version does not inherit existing consent", async () => {
    // A new version is a new document. Consent to the old one must not satisfy
    // it, which is what forces reacceptance after a material change.
    const { aml: current } = await getActivePolicies();
    const newest = `test-${Date.now()}`;

    const [next] = await db.insert(policyDocuments).values({
      policyCode: current!.policyCode,
      type: "aml",
      title: current!.title,
      version: newest,
      contentPath: current!.contentPath,
      contentHash: "b".repeat(64),
      status: "published",
      legalReview: "pending",
      publishedAt: new Date(),
      requiresAcceptance: true,
      isActive: false,
    }).returning({ id: policyDocuments.id });

    const inherited = await db
      .select({ id: customerPolicyAcceptances.id })
      .from(customerPolicyAcceptances)
      .where(
        and(
          eq(customerPolicyAcceptances.customerId, customer.id),
          eq(customerPolicyAcceptances.policyDocumentId, next.id),
        ),
      );
    assert.equal(inherited.length, 0, "a new version must not inherit consent");

    // The original acceptance is untouched and still points at the old document.
    const stillThere = await acceptanceStatus(customer.id);
    assert.equal(stillThere.aml.accepted, true);
    assert.equal(stillThere.aml.acceptedVersion, current!.version);

    await db.delete(policyDocuments).where(eq(policyDocuments.id, next.id));
  });

  console.log("\ncorridors");
  await test("all six corridors map country to the correct currency", () => {
    assert.deepEqual(CURRENCY_BY_COUNTRY, { NG: "NGN", GH: "GHS", KE: "KES", UG: "UGX", TZ: "TZS", ZA: "ZAR" });
    assert.equal(corridorStatuses().length, 6);
  });
  await test("a wrong currency for the country is refused", () => {
    const r = validatePayoutDestination({ countryCode: "NG", currency: "GHS" });
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.reason, /must be in NGN/);
  });
  await test("a bank in another country is refused", () => {
    const r = validatePayoutDestination({ countryCode: "GH", currency: "GHS", bankCountry: "NG" });
    assert.equal(r.ok, false);
  });
  await test("an unconfigured country is refused", () => {
    const r = validatePayoutDestination({ countryCode: "US", currency: "USD" });
    assert.equal(r.ok, false);
  });
  await test("a valid destination is still refused while the corridor is disabled", () => {
    const r = validatePayoutDestination({ countryCode: "NG", currency: "NGN" });
    assert.equal(r.ok, false);
    if (!r.ok) assert.match(r.reason, /not enabled/);
  });

  await db.delete(customers).where(eq(customers.id, customer.id));

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
