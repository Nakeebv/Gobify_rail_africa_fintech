/**
 * Globify database schema.
 *
 * Conventions that matter and are deliberate:
 *
 * - Money is never a JS number. Every amount is `numeric` and surfaced as a
 *   string so no float rounding can enter a balance.
 * - `journal_entries` + `journal_lines` are the source of truth for balances.
 *   No table stores a mutable "balance" column that can drift.
 * - Every provider object keeps its Blockradar id alongside our own, so a
 *   reconciliation run can join on either side.
 * - Webhook deliveries are stored before processing; `dedupe_key` is unique so
 *   a replayed delivery cannot post twice.
 */
import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ enums */

export const customerStatus = pgEnum("customer_status", ["active", "suspended", "closed"]);
export const kycStatus = pgEnum("kyc_status", ["unverified", "pending", "verified", "rejected"]);
export const staffRole = pgEnum("staff_role", ["owner", "operations", "compliance", "support"]);
export const environment = pgEnum("environment", ["test", "live"]);

export const txType = pgEnum("tx_type", [
  "deposit",
  "withdrawal",
  "offramp",
  "onramp",
  "swap",
  "sweep",
]);

export const txStatus = pgEnum("tx_status", [
  "draft",
  "awaiting_confirmation",
  "processing",
  "submitted",
  "confirmed",
  "failed",
  "reversed",
  "under_review",
]);

export const ledgerAccountType = pgEnum("ledger_account_type", [
  "asset",
  "liability",
  "revenue",
  "expense",
  "equity",
]);

export const recipientKind = pgEnum("recipient_kind", ["bank", "crypto"]);

export const quoteKind = pgEnum("quote_kind", ["offramp", "swap"]);

/* -------------------------------------------------------------- customers */

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    phone: text("phone"),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    /** scrypt digest — see src/lib/auth/password.ts */
    passwordHash: text("password_hash").notNull(),
    /** scrypt digest of the 4-digit transaction PIN */
    pinHash: text("pin_hash"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    status: customerStatus("status").notNull().default("active"),
    kyc: kycStatus("kyc").notNull().default("unverified"),
    tier: integer("tier").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("customers_email_uq").on(sql`lower(${t.email})`)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    /** SHA-256 of the cookie value. The raw token is never stored. */
    tokenHash: text("token_hash").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("sessions_token_uq").on(t.tokenHash),
    index("sessions_customer_idx").on(t.customerId),
  ],
);

/* ------------------------------------------------------------------ staff */

export const staff = pgTable(
  "staff",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: staffRole("role").notNull().default("support"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("staff_email_uq").on(sql`lower(${t.email})`)],
);

export const staffSessions = pgTable(
  "staff_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staff.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("staff_sessions_token_uq").on(t.tokenHash)],
);

/* ------------------------------------------------------- asset catalogue */

/**
 * Mirrors `GET /v1/blockchains`. We keep Blockradar's UUID as the primary key
 * so provider responses join directly, and `slug` for the keys we use in env.
 */
export const blockchains = pgTable(
  "blockchains",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    symbol: text("symbol"),
    isEvmCompatible: boolean("is_evm_compatible").notNull().default(false),
    isL2: boolean("is_l2").notNull().default(false),
    tokenStandard: text("token_standard"),
    logoUrl: text("logo_url"),
    isActive: boolean("is_active").notNull().default(true),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("blockchains_slug_uq").on(t.slug)],
);

/** Mirrors `GET /v1/assets` — one row per (asset, network) pair. */
export const assets = pgTable(
  "assets",
  {
    id: text("id").primaryKey(),
    blockchainId: text("blockchain_id")
      .notNull()
      .references(() => blockchains.id, { onDelete: "cascade" }),
    symbol: text("symbol").notNull(),
    name: text("name").notNull(),
    decimals: integer("decimals").notNull().default(6),
    standard: text("standard"),
    network: environment("network").notNull().default("test"),
    logoUrl: text("logo_url"),
    isActive: boolean("is_active").notNull().default(true),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("assets_blockchain_idx").on(t.blockchainId),
    uniqueIndex("assets_symbol_chain_uq").on(t.symbol, t.blockchainId),
  ],
);

/**
 * One master wallet per chain. `blockradarWalletId` is the provider id; the API
 * key is resolved from env by `blockchainSlug` and never stored here.
 */
export const masterWallets = pgTable(
  "master_wallets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    blockradarWalletId: text("blockradar_wallet_id").notNull(),
    blockchainSlug: text("blockchain_slug").notNull(),
    name: text("name").notNull(),
    env: environment("env").notNull().default("test"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("master_wallets_chain_env_uq").on(t.blockchainSlug, t.env)],
);

/** A customer's dedicated deposit address (Blockradar child address). */
export const depositAddresses = pgTable(
  "deposit_addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    masterWalletId: uuid("master_wallet_id")
      .notNull()
      .references(() => masterWallets.id, { onDelete: "restrict" }),
    blockradarAddressId: text("blockradar_address_id").notNull(),
    address: text("address").notNull(),
    blockchainSlug: text("blockchain_slug").notNull(),
    autoSweep: boolean("auto_sweep").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("deposit_addresses_customer_chain_uq").on(t.customerId, t.blockchainSlug),
    uniqueIndex("deposit_addresses_provider_uq").on(t.blockradarAddressId),
  ],
);

/* --------------------------------------------------------------- ledger */

/**
 * Chart of accounts. Codes are stable, human-readable and used in reports:
 *   assets:clearing:USDT:TRON
 *   liabilities:customer:<uuid>:USDT
 *   revenue:fees:payout
 */
export const ledgerAccounts = pgTable(
  "ledger_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    type: ledgerAccountType("type").notNull(),
    /** Asset symbol for crypto accounts, ISO code for fiat. */
    currency: text("currency").notNull(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("ledger_accounts_code_uq").on(t.code), index("ledger_accounts_customer_idx").on(t.customerId)],
);

export const journalEntries = pgTable(
  "journal_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Idempotency key: one journal per business event. Unique, enforced. */
    sourceKey: text("source_key").notNull(),
    memo: text("memo").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("journal_entries_source_uq").on(t.sourceKey)],
);

export const journalLines = pgTable(
  "journal_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    journalEntryId: uuid("journal_entry_id")
      .notNull()
      .references(() => journalEntries.id, { onDelete: "cascade" }),
    accountId: uuid("account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "restrict" }),
    debit: numeric("debit", { precision: 38, scale: 18 }).notNull().default("0"),
    credit: numeric("credit", { precision: 38, scale: 18 }).notNull().default("0"),
    currency: text("currency").notNull(),
  },
  (t) => [
    index("journal_lines_entry_idx").on(t.journalEntryId),
    index("journal_lines_account_idx").on(t.accountId),
    // A line is either a debit or a credit, never both, never negative.
    // Enforced by the database so no application bug can post a malformed entry.
    check(
      "journal_lines_one_sided",
      sql`(${t.debit} > 0) <> (${t.credit} > 0)`,
    ),
    check("journal_lines_non_negative", sql`${t.debit} >= 0 and ${t.credit} >= 0`),
  ],
);

/* ---------------------------------------------------------- transactions */

export const transactions = pgTable(
  "transactions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Customer-facing reference, e.g. GLB-1KQ2-77. */
    reference: text("reference").notNull(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    type: txType("type").notNull(),
    status: txStatus("status").notNull().default("draft"),
    assetSymbol: text("asset_symbol").notNull(),
    blockchainSlug: text("blockchain_slug"),
    /** Decimal strings. Never floats. */
    amount: numeric("amount", { precision: 38, scale: 18 }).notNull(),
    fee: numeric("fee", { precision: 38, scale: 18 }).notNull().default("0"),
    fiatCurrency: text("fiat_currency"),
    fiatAmount: numeric("fiat_amount", { precision: 20, scale: 2 }),
    counterparty: text("counterparty"),
    destinationAddress: text("destination_address"),
    txHash: text("tx_hash"),
    confirmations: integer("confirmations").notNull().default(0),
    /** Blockradar transaction id / offramp id, when one exists. */
    providerId: text("provider_id"),
    providerReference: text("provider_reference"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("transactions_reference_uq").on(t.reference),
    index("transactions_customer_idx").on(t.customerId),
    index("transactions_provider_idx").on(t.providerId),
    check("transactions_amount_positive", sql`${t.amount} > 0`),
  ],
);

export const transactionEvents = pgTable(
  "transaction_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => transactions.id, { onDelete: "cascade" }),
    status: txStatus("status").notNull(),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("transaction_events_tx_idx").on(t.transactionId)],
);

/* -------------------------------------------------------------- webhooks */

export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: text("provider").notNull().default("blockradar"),
    /** Provider event id when present; otherwise a stable hash of the body. */
    dedupeKey: text("dedupe_key").notNull(),
    event: text("event").notNull(),
    payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
    signatureValid: boolean("signature_valid").notNull(),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("webhook_events_dedupe_uq").on(t.dedupeKey)],
);

/* ------------------------------------------------------------ recipients */

export const recipients = pgTable(
  "recipients",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    kind: recipientKind("kind").notNull(),
    label: text("label"),
    bankName: text("bank_name"),
    accountNumber: text("account_number"),
    accountName: text("account_name"),
    blockchainSlug: text("blockchain_slug"),
    address: text("address"),
    whitelisted: boolean("whitelisted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("recipients_customer_idx").on(t.customerId)],
);

/* ---------------------------------------------------------------- quotes */

export const quotes = pgTable(
  "quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    kind: quoteKind("kind").notNull(),
    /** Blockradar routing session id; bound until `expiresAt`. */
    sessionId: text("session_id"),
    request: jsonb("request").$type<Record<string, unknown>>(),
    response: jsonb("response").$type<Record<string, unknown>>(),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("quotes_customer_idx").on(t.customerId)],
);

/* ----------------------------------------------------------------- audit */

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorType: text("actor_type").notNull(),
    actorId: text("actor_id"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>(),
    ip: text("ip"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("audit_logs_created_idx").on(t.createdAt)],
);

/* ------------------------------------------------------------ relations */

export const customersRelations = relations(customers, ({ many }) => ({
  sessions: many(sessions),
  depositAddresses: many(depositAddresses),
  transactions: many(transactions),
  recipients: many(recipients),
}));

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  customer: one(customers, { fields: [transactions.customerId], references: [customers.id] }),
  events: many(transactionEvents),
}));

export const journalEntriesRelations = relations(journalEntries, ({ many }) => ({
  lines: many(journalLines),
}));

export const journalLinesRelations = relations(journalLines, ({ one }) => ({
  entry: one(journalEntries, { fields: [journalLines.journalEntryId], references: [journalEntries.id] }),
  account: one(ledgerAccounts, { fields: [journalLines.accountId], references: [ledgerAccounts.id] }),
}));

export const depositAddressesRelations = relations(depositAddresses, ({ one }) => ({
  customer: one(customers, { fields: [depositAddresses.customerId], references: [customers.id] }),
  masterWallet: one(masterWallets, { fields: [depositAddresses.masterWalletId], references: [masterWallets.id] }),
}));

export const assetsRelations = relations(assets, ({ one }) => ({
  blockchain: one(blockchains, { fields: [assets.blockchainId], references: [blockchains.id] }),
}));
