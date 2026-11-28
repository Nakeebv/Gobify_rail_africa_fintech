/**
 * Local verification of the auth primitives.
 *
 * Prints whether the seeded password verifies, whether a wrong password is
 * rejected, and mints one session token so the HTTP read path can be checked
 * with curl. Development tool — not part of the app bundle.
 */
import "../src/db/load-env";
import { createHash, randomBytes } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { db, pingDatabase } from "../src/db";
import { customers, sessions } from "../src/db/schema";
import { hashSecret, verifySecret } from "../src/lib/auth/password";

const sha256 = (v: string) => createHash("sha256").update(v).digest("hex");

async function main() {
  await pingDatabase();

  const rows = await db
    .select({ id: customers.id, hash: customers.passwordHash })
    .from(customers)
    .where(eq(sql`lower(${customers.email})`, "demo@globify.app"))
    .limit(1);

  const c = rows[0];
  if (!c) throw new Error("seeded customer missing — run npx tsx src/db/seed.ts");

  console.log("customer found     :", true);
  console.log("correct password   :", await verifySecret("Globify#2026", c.hash));
  console.log("wrong password     :", await verifySecret("wrong-password", c.hash));
  console.log("empty password     :", await verifySecret("", c.hash));
  console.log("salted (two differ):", (await hashSecret("x")) !== (await hashSecret("x")));

  const token = randomBytes(32).toString("base64url");
  await db.insert(sessions).values({
    customerId: c.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 3600_000),
    ip: "127.0.0.1",
    userAgent: "verify-script",
  });
  console.log("TOKEN=" + token);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
