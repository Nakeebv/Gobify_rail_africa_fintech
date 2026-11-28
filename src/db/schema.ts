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

/* ======================================================================== */
/* Domain expansion: identity, wallets, money movement, compliance, ops      */
/* ======================================================================== */

/* ------------------------------------------------------------- identity */

/** Non-authentication profile data, kept separate from credentials. */
export const userProfiles = pgTable("user_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  dateOfBirth: timestamp("date_of_birth", { withTimezone: true }),
  addressLine: text("address_line"),
  city: text("city"),
  state: text("state"),
  country: text("country").default("NG"),
  /** Base32 TOTP secret, encrypted at rest by the deployment. Null = not enrolled. */
  totpSecret: text("totp_secret"),
  antiPhishingPhrase: text("anti_phishing_phrase"),
  notificationPrefs: jsonb("notification_prefs").$type<Record<string, boolean>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const authenticationTokenKind = pgEnum("authentication_token_kind", [
  "email_verification",
  "password_reset",
]);

/**
 * Single-use tokens. Only the SHA-256 of the token is stored; the raw value
 * exists once, in the link. `consumedAt` makes reuse detectable.
 */
export const authenticationTokens = pgTable(
  "authentication_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    kind: authenticationTokenKind("kind").notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("auth_tokens_hash_uq").on(t.tokenHash),
    index("auth_tokens_customer_idx").on(t.customerId),
  ],
);

/* --------------------------------------------------------------- wallets */

/** One internal wallet per customer per blockchain. */
export const wallets = pgTable(
  "wallets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    blockchainSlug: text("blockchain_slug").notNull(),
    providerWalletId: text("provider_wallet_id"),
    providerAddressId: text("provider_address_id"),
    address: text("address"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("wallets_customer_chain_uq").on(t.customerId, t.blockchainSlug),
    index("wallets_customer_idx").on(t.customerId),
  ],
);

/**
 * Balance-bearing account for one asset inside one wallet.
 *
 * `ledgerAccountId` points at the liability account in the chart of accounts:
 * the balance IS that account, not a column here.
 */
export const walletAssetAccounts = pgTable(
  "wallet_asset_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    walletId: uuid("wallet_id")
      .notNull()
      .references(() => wallets.id, { onDelete: "cascade" }),
    assetSymbol: text("asset_symbol").notNull(),
    ledgerAccountId: uuid("ledger_account_id")
      .notNull()
      .references(() => ledgerAccounts.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("wallet_asset_accounts_uq").on(t.walletId, t.assetSymbol)],
);

/* ------------------------------------------------------------ money in */

export const deposits = pgTable(
  "deposits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    providerTransactionId: text("provider_transaction_id"),
    assetSymbol: text("asset_symbol").notNull(),
    blockchainSlug: text("blockchain_slug"),
    amount: numeric("amount", { precision: 38, scale: 18 }).notNull(),
    confirmations: integer("confirmations").notNull().default(0),
    requiredConfirmations: integer("required_confirmations"),
    txHash: text("tx_hash"),
    senderAddress: text("sender_address"),
    recipientAddress: text("recipient_address"),
    creditedAt: timestamp("credited_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("deposits_provider_tx_uq").on(t.providerTransactionId),
    index("deposits_customer_idx").on(t.customerId),
  ],
);

/* ----------------------------------------------------------- money out */

export const withdrawals = pgTable(
  "withdrawals",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
    providerTransactionId: text("provider_transaction_id"),
    assetSymbol: text("asset_symbol").notNull(),
    blockchainSlug: text("blockchain_slug").notNull(),
    amount: numeric("amount", { precision: 38, scale: 18 }).notNull(),
    networkFee: numeric("network_fee", { precision: 38, scale: 18 }).notNull().default("0"),
    destinationAddress: text("destination_address").notNull(),
    txHash: text("tx_hash"),
    /** Set while funds are held but not yet confirmed on chain. */
    heldAt: timestamp("held_at", { withTimezone: true }),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("withdrawals_customer_idx").on(t.customerId),
    uniqueIndex("withdrawals_provider_tx_uq").on(t.providerTransactionId),
  ],
);

export const conversions = pgTable("conversions", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  fromAsset: text("from_asset").notNull(),
  toAsset: text("to_asset").notNull(),
  fromAmount: numeric("from_amount", { precision: 38, scale: 18 }).notNull(),
  toAmount: numeric("to_amount", { precision: 38, scale: 18 }),
  rate: numeric("rate", { precision: 38, scale: 18 }),
  providerSwapId: text("provider_swap_id"),
  quoteId: uuid("quote_id").references(() => quotes.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------ bank rails */

/** Supported payout banks. Seeded from a verified list, not invented. */
export const bankAccounts = pgTable(
  "bank_accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bankName: text("bank_name").notNull(),
    bankCode: text("bank_code"),
    country: text("country").notNull().default("NG"),
    currency: text("currency").notNull().default("NGN"),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("bank_accounts_name_country_uq").on(t.bankName, t.country)],
);

export const beneficiaryStatus = pgEnum("beneficiary_status", ["pending", "verified", "rejected"]);

export const bankBeneficiaries = pgTable(
  "bank_beneficiaries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    label: text("label"),
    bankName: text("bank_name").notNull(),
    bankCode: text("bank_code"),
    accountNumber: text("account_number").notNull(),
    /** Name returned by the provider's resolve step, not typed by the customer. */
    resolvedAccountName: text("resolved_account_name"),
    status: beneficiaryStatus("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("bank_beneficiaries_customer_idx").on(t.customerId),
    uniqueIndex("bank_beneficiaries_uq").on(t.customerId, t.bankName, t.accountNumber),
  ],
);

export const fiatPayouts = pgTable("fiat_payouts", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  beneficiaryId: uuid("beneficiary_id").references(() => bankBeneficiaries.id, { onDelete: "set null" }),
  providerPayoutId: text("provider_payout_id"),
  /** Provider routing session; binds the quote to the execution. */
  providerSessionId: text("provider_session_id"),
  sourceAsset: text("source_asset").notNull(),
  sourceAmount: numeric("source_amount", { precision: 38, scale: 18 }).notNull(),
  fiatCurrency: text("fiat_currency").notNull().default("NGN"),
  fiatAmount: numeric("fiat_amount", { precision: 20, scale: 2 }).notNull(),
  rate: numeric("rate", { precision: 20, scale: 8 }),
  fee: numeric("fee", { precision: 20, scale: 8 }).notNull().default("0"),
  providerReference: text("provider_reference"),
  failureReason: text("failure_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const virtualAccounts = pgTable("virtual_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  providerAccountId: text("provider_account_id"),
  /** Displayed only after a provider issues it. */
  accountNumber: text("account_number"),
  accountName: text("account_name"),
  bankName: text("bank_name"),
  currency: text("currency").notNull().default("NGN"),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------- fees & quotes */

export const transactionFees = pgTable("transaction_fees", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id")
    .notNull()
    .references(() => transactions.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 38, scale: 18 }).notNull(),
  ledgerAccountId: uuid("ledger_account_id").references(() => ledgerAccounts.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const exchangeQuotes = pgTable(
  "exchange_quotes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    reference: text("reference").notNull(),
    fromAsset: text("from_asset").notNull(),
    toAsset: text("to_asset").notNull(),
    fromAmount: numeric("from_amount", { precision: 38, scale: 18 }).notNull(),
    toAmount: numeric("to_amount", { precision: 38, scale: 18 }).notNull(),
    rate: numeric("rate", { precision: 38, scale: 18 }).notNull(),
    fee: numeric("fee", { precision: 38, scale: 18 }).notNull().default("0"),
    providerSessionId: text("provider_session_id"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("exchange_quotes_reference_uq").on(t.reference)],
);

/* -------------------------------------------------------- compliance */

export const kycRecords = pgTable("kyc_records", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  tier: integer("tier").notNull().default(0),
  status: kycStatus("status").notNull().default("unverified"),
  provider: text("provider"),
  providerReference: text("provider_reference"),
  /** Never store the raw BVN/NIN; keep a masked form and a hash for matching. */
  idType: text("id_type"),
  idLast4: text("id_last4"),
  idHash: text("id_hash"),
  reviewedBy: uuid("reviewed_by").references(() => staff.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  rejectionReason: text("rejection_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const amlScreenings = pgTable("aml_screenings", {
  id: uuid("id").primaryKey().defaultRandom(),
  address: text("address").notNull(),
  blockchainSlug: text("blockchain_slug"),
  provider: text("provider").notNull().default("blockradar"),
  flagged: boolean("flagged").notNull().default(false),
  riskLevel: text("risk_level"),
  raw: jsonb("raw").$type<Record<string, unknown>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const complianceCaseStatus = pgEnum("compliance_case_status", [
  "open",
  "investigating",
  "resolved",
  "escalated",
]);

export const complianceChecks = pgTable("compliance_checks", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "cascade" }),
  transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "set null" }),
  rule: text("rule").notNull(),
  severity: text("severity").notNull().default("low"),
  status: complianceCaseStatus("status").notNull().default("open"),
  detail: text("detail"),
  resolvedBy: uuid("resolved_by").references(() => staff.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userLimits = pgTable(
  "user_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    currency: text("currency").notNull().default("NGN"),
    dailyLimit: numeric("daily_limit", { precision: 20, scale: 2 }),
    monthlyLimit: numeric("monthly_limit", { precision: 20, scale: 2 }),
    singleTransactionLimit: numeric("single_transaction_limit", { precision: 20, scale: 2 }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("user_limits_customer_currency_uq").on(t.customerId, t.currency)],
);

/* ------------------------------------------------------- notifications */

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id").references(() => customers.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href"),
    readAt: timestamp("read_at", { withTimezone: true }),
    /** Set only when a delivery provider confirms it; never assumed. */
    emailDeliveredAt: timestamp("email_delivered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("notifications_customer_idx").on(t.customerId, t.createdAt)],
);

/* --------------------------------------------------- provider records */

export const providerRequests = pgTable(
  "provider_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    provider: text("provider").notNull().default("blockradar"),
    operation: text("operation").notNull(),
    method: text("method").notNull(),
    path: text("path").notNull(),
    /** Request body with secrets and PII redacted before storage. */
    requestBody: jsonb("request_body").$type<Record<string, unknown>>(),
    statusCode: integer("status_code"),
    ok: boolean("ok"),
    durationMs: integer("duration_ms"),
    errorMessage: text("error_message"),
    idempotencyKey: text("idempotency_key"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("provider_requests_created_idx").on(t.createdAt)],
);

export const providerReconciliations = pgTable("provider_reconciliations", {
  id: uuid("id").primaryKey().defaultRandom(),
  provider: text("provider").notNull().default("blockradar"),
  businessDate: timestamp("business_date", { withTimezone: true }).notNull(),
  status: text("status").notNull().default("pending"),
  itemsChecked: integer("items_checked").notNull().default(0),
  breaksFound: integer("breaks_found").notNull().default(0),
  detail: jsonb("detail").$type<Record<string, unknown>>(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const providerBreaks = pgTable("provider_breaks", {
  id: uuid("id").primaryKey().defaultRandom(),
  reconciliationId: uuid("reconciliation_id")
    .notNull()
    .references(() => providerReconciliations.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  reference: text("reference"),
  ledgerAmount: numeric("ledger_amount", { precision: 38, scale: 18 }),
  providerAmount: numeric("provider_amount", { precision: 38, scale: 18 }),
  currency: text("currency"),
  status: text("status").notNull().default("open"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ------------------------------------------------------------- admin */

export const adminRoles = pgTable(
  "admin_roles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("admin_roles_key_uq").on(t.key)],
);

export const adminPermissions = pgTable(
  "admin_permissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => adminRoles.id, { onDelete: "cascade" }),
    permission: text("permission").notNull(),
  },
  (t) => [uniqueIndex("admin_permissions_uq").on(t.roleId, t.permission)],
);

export const systemSettings = pgTable(
  "system_settings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    value: jsonb("value").$type<unknown>(),
    description: text("description"),
    updatedBy: uuid("updated_by").references(() => staff.id, { onDelete: "set null" }),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("system_settings_key_uq").on(t.key)],
);

/** Funds reserved against a pending operation, mirrored in the ledger. */
export const ledgerHolds = pgTable("ledger_holds", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  ledgerAccountId: uuid("ledger_account_id")
    .notNull()
    .references(() => ledgerAccounts.id, { onDelete: "restrict" }),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 38, scale: 18 }).notNull(),
  reason: text("reason").notNull(),
  transactionId: uuid("transaction_id").references(() => transactions.id, { onDelete: "cascade" }),
  releasedAt: timestamp("released_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ======================================================================== */
/* Compliance policies and customer acceptance                              */
/* ======================================================================== */

export const policyType = pgEnum("policy_type", ["aml", "kyc"]);
export const policyStatus = pgEnum("policy_status", ["draft", "published", "retired"]);
export const legalReviewStatus = pgEnum("legal_review_status", ["pending", "approved"]);
export const acceptanceMethod = pgEnum("acceptance_method", ["registration", "reacceptance"]);

/**
 * Controlled policy registry.
 *
 * One row per published version. A version is immutable once published: its
 * content hash is recorded so we can prove exactly which text a customer
 * accepted, even after the file is superseded. `isActive` marks the single
 * version currently required for acceptance.
 */
export const policyDocuments = pgTable(
  "policy_documents",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Stable document reference, e.g. GLOB-COM-AML-001. */
    policyCode: text("policy_code").notNull(),
    type: policyType("type").notNull(),
    title: text("title").notNull(),
    version: text("version").notNull(),
    /** Canonical source in the repository, relative to the repo root. */
    contentPath: text("content_path").notNull(),
    /** SHA-256 of the canonical published bytes. */
    contentHash: text("content_hash").notNull(),
    status: policyStatus("status").notNull().default("draft"),
    /** Separate from `status`: business publication vs legal sign-off. */
    legalReview: legalReviewStatus("legal_review").notNull().default("pending"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    effectiveAt: timestamp("effective_at", { withTimezone: true }),
    lastReviewedAt: timestamp("last_reviewed_at", { withTimezone: true }),
    requiresAcceptance: boolean("requires_acceptance").notNull().default(true),
    isActive: boolean("is_active").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("policy_documents_code_version_uq").on(t.policyCode, t.version),
    // At most one active version per policy code.
    uniqueIndex("policy_documents_one_active").on(t.policyCode).where(sql`${t.isActive}`),
  ],
);

/**
 * Immutable acceptance evidence.
 *
 * The customer id, policy document id, code, version and content hash are all
 * recorded so the row proves what was accepted independently of the registry.
 * Nothing here is customer-writable: there is no update path in the app.
 */
export const customerPolicyAcceptances = pgTable(
  "customer_policy_acceptances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    policyDocumentId: uuid("policy_document_id")
      .notNull()
      .references(() => policyDocuments.id, { onDelete: "restrict" }),
    policyCode: text("policy_code").notNull(),
    policyVersion: text("policy_version").notNull(),
    policyContentHash: text("policy_content_hash").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
    method: acceptanceMethod("method").notNull().default("registration"),
    /** Evidential data: lawful basis and retention documented in the policy. */
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
  },
  (t) => [
    uniqueIndex("customer_policy_acceptances_uq").on(t.customerId, t.policyDocumentId),
    index("customer_policy_acceptances_customer_idx").on(t.customerId),
  ],
);
