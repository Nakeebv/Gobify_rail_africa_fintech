/**
 * Controlled policy publication.
 *
 * Computes the SHA-256 of the canonical document bytes and records that version
 * in the registry. Publication is the only way a policy becomes active for
 * acceptance, so the hash a customer consents to is always the hash of a real
 * file that a reviewer can open.
 *
 * Usage:
 *   npx tsx scripts/publish-policies.ts            # publish and activate v1.0
 *   npx tsx scripts/publish-policies.ts --draft    # register as draft (not active)
 *   npx tsx scripts/publish-policies.ts --version=1.1
 *
 * Published versions are immutable: re-running with the same version and a
 * different hash is refused rather than silently overwritten.
 */
import "../src/db/load-env";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { and, eq, ne } from "drizzle-orm";
import { db, pingDatabase } from "../src/db";
import { policyDocuments } from "../src/db/schema";

const args = process.argv.slice(2);
const isDraft = args.includes("--draft");
const versionArg = args.find((a) => a.startsWith("--version="))?.split("=")[1];

const DOCS = [
  {
    type: "aml" as const,
    policyCode: "GLOB-COM-AML-001",
    title: "Globify Global Anti-Money Laundering, Counter-Terrorist Financing and Counter-Proliferation Financing Policy",
    contentPath: "docs/compliance/GLOBIFY_GLOBAL_AML_CFT_CPF_POLICY.md",
  },
  {
    type: "kyc" as const,
    policyCode: "GLOB-COM-KYC-001",
    title: "Globify Global Know Your Customer and Customer Due Diligence Policy",
    contentPath: "docs/compliance/GLOBIFY_GLOBAL_KYC_CDD_POLICY.md",
  },
];

async function main() {
  await pingDatabase();

  for (const doc of DOCS) {
    const bytes = await readFile(doc.contentPath);
    const hash = createHash("sha256").update(bytes).digest("hex");

    // Version is taken from the document's own control block so the registry
    // cannot disagree with the file.
    const text = bytes.toString("utf8");
    const fromDoc = /\|\s*\*\*Version\*\*\s*\|\s*([0-9.]+)\s*\|/.exec(text)?.[1];
    const version = versionArg ?? fromDoc ?? "1.0";

    const existing = await db
      .select({ id: policyDocuments.id, hash: policyDocuments.contentHash, status: policyDocuments.status })
      .from(policyDocuments)
      .where(and(eq(policyDocuments.policyCode, doc.policyCode), eq(policyDocuments.version, version)))
      .limit(1);

    if (existing[0]) {
      if (existing[0].hash !== hash) {
        throw new Error(
          `${doc.policyCode} v${version} already published with hash ${existing[0].hash.slice(0, 12)}… ` +
            `but the file now hashes to ${hash.slice(0, 12)}…. Published versions are immutable; ` +
            `bump the version instead.`,
        );
      }
      console.log(`${doc.policyCode} v${version} unchanged (${hash.slice(0, 12)}…)`);
      continue;
    }

    // Only one active version per code.
    if (!isDraft) {
      await db
        .update(policyDocuments)
        .set({ isActive: false })
        .where(and(eq(policyDocuments.policyCode, doc.policyCode), ne(policyDocuments.id, "00000000-0000-0000-0000-000000000000")));
    }

    await db.insert(policyDocuments).values({
      policyCode: doc.policyCode,
      type: doc.type,
      title: doc.title,
      version,
      contentPath: doc.contentPath,
      contentHash: hash,
      status: isDraft ? "draft" : "published",
      legalReview: "pending",
      publishedAt: isDraft ? null : new Date(),
      effectiveAt: null, // assigned only when legally approved
      requiresAcceptance: true,
      isActive: !isDraft,
    });

    console.log(`${isDraft ? "drafted" : "published"} ${doc.policyCode} v${version} (${hash.slice(0, 12)}…)`);
  }

  const rows = await db.select().from(policyDocuments);
  console.log("\nregistry:");
  for (const r of rows) {
    console.log(
      `  ${r.policyCode} v${r.version}  ${r.status.padEnd(9)} legal:${r.legalReview.padEnd(8)} active:${r.isActive ? "yes" : "no "}  ${r.contentHash.slice(0, 12)}…`,
    );
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error("\n" + (e instanceof Error ? e.message : e));
    process.exit(1);
  });
