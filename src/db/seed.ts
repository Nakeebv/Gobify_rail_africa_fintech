/**
 * Seed script — development fixtures only.
 *
 * Creates one staff Owner and one demo customer so the console and the app can
 * be exercised locally. Credentials come from env or fall back to documented
 * development values; this script refuses to run when NODE_ENV=production.
 *
 * Run: npx tsx src/db/seed.ts
 */
import "./load-env";
import { and, eq, sql } from "drizzle-orm";
import { db, pingDatabase } from "./index";
import { customerPolicyAcceptances, customers, ledgerAccounts, policyDocuments, staff } from "./schema";
import { hashSecret } from "../lib/auth/password";

const DEV_PASSWORD = "Globify#2026";
const DEV_PIN = "1234";

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed fixtures in production.");
  }

  await pingDatabase();
  console.log("connected");

  // ---------------------------------------------------------------- staff
  const ownerEmail = (process.env.SEED_STAFF_EMAIL ?? "owner@globify.app").toLowerCase();
  const existingStaff = await db.select({ id: staff.id }).from(staff).where(eq(staff.email, ownerEmail)).limit(1);

  if (existingStaff.length === 0) {
    await db.insert(staff).values({
      email: ownerEmail,
      name: "Console Owner",
      passwordHash: await hashSecret(process.env.SEED_STAFF_PASSWORD ?? DEV_PASSWORD),
      role: "owner",
      active: true,
    });
    console.log(`staff created: ${ownerEmail}`);
  } else {
    console.log(`staff exists:  ${ownerEmail}`);
  }

  // ------------------------------------------------------------- customer
  const customerEmail = (process.env.SEED_CUSTOMER_EMAIL ?? "demo@globify.app").toLowerCase();
  const existing = await db
    .select({ id: customers.id })
    .from(customers)
    .where(eq(sql`lower(${customers.email})`, customerEmail))
    .limit(1);

  let customerId = existing[0]?.id;
  if (!customerId) {
    const [created] = await db
      .insert(customers)
      .values({
        email: customerEmail,
        firstName: "Adaeze",
        lastName: "Okonkwo",
        phone: "08035550142",
        passwordHash: await hashSecret(process.env.SEED_CUSTOMER_PASSWORD ?? DEV_PASSWORD),
        pinHash: await hashSecret(DEV_PIN),
        status: "active",
        kyc: "verified",
        tier: 2,
      })
      .returning({ id: customers.id });
    customerId = created.id;
    console.log(`customer created: ${customerEmail}`);
  } else {
    console.log(`customer exists:  ${customerEmail}`);
  }

  // ------------------------------------------------ chart of accounts
  // Only the standing accounts. Per-customer liability accounts are created on
  // first deposit so the chart does not grow unbounded in advance.
  const standing = [
    { code: "assets:clearing", name: "Settlement clearing", type: "asset" as const, currency: "USD" },
    { code: "revenue:fees:payout", name: "Payout fees", type: "revenue" as const, currency: "NGN" },
    { code: "revenue:fees:swap", name: "Swap fees", type: "revenue" as const, currency: "USD" },
    { code: "expenses:network", name: "Network fees", type: "expense" as const, currency: "USD" },
  ];

  for (const account of standing) {
    const found = await db
      .select({ id: ledgerAccounts.id })
      .from(ledgerAccounts)
      .where(eq(ledgerAccounts.code, account.code))
      .limit(1);
    if (found.length === 0) {
      await db.insert(ledgerAccounts).values(account);
      console.log(`ledger account:   ${account.code}`);
    }
  }

  // ------------------------------------------------ policy acceptance
  // Development fixture: the demo customer accepts whichever policy versions are
  // active, so the app can be exercised without walking the gate first. Real
  // customers get these rows only through the registration or reacceptance flow.
  const activePolicies = await db
    .select({
      id: policyDocuments.id,
      policyCode: policyDocuments.policyCode,
      version: policyDocuments.version,
      contentHash: policyDocuments.contentHash,
    })
    .from(policyDocuments)
    .where(and(eq(policyDocuments.isActive, true), eq(policyDocuments.status, "published")));

  for (const policy of activePolicies) {
    const existingAcceptance = await db
      .select({ id: customerPolicyAcceptances.id })
      .from(customerPolicyAcceptances)
      .where(
        and(
          eq(customerPolicyAcceptances.customerId, customerId),
          eq(customerPolicyAcceptances.policyDocumentId, policy.id),
        ),
      )
      .limit(1);

    if (existingAcceptance.length === 0) {
      await db.insert(customerPolicyAcceptances).values({
        customerId,
        policyDocumentId: policy.id,
        policyCode: policy.policyCode,
        policyVersion: policy.version,
        policyContentHash: policy.contentHash,
        method: "registration",
      });
      console.log(`policy accepted:  ${policy.policyCode} v${policy.version}`);
    }
  }
  if (activePolicies.length === 0) {
    console.log("policy accepted:  none active — run npx tsx scripts/publish-policies.ts");
  }

  console.log("\nSeed complete.");
  console.log(`  console:  /admin/login   ${ownerEmail} / ${process.env.SEED_STAFF_PASSWORD ?? DEV_PASSWORD}`);
  console.log(`  customer: /login         ${customerEmail} / ${process.env.SEED_CUSTOMER_PASSWORD ?? DEV_PASSWORD}`);
  console.log(`  pin:      ${DEV_PIN}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
