// Sandbox sample data. Nothing here is a real customer, balance or rate.
import { BRAND } from "./brand";
import { NOW } from "./format";

const ago = (mins: number) => new Date(NOW.getTime() - mins * 60000).toISOString();

/* ---------------------------------------------------------------- chains */
export type ChainId = "tron" | "bsc" | "polygon" | "base" | "ethereum" | "solana";
export type ChainInfo = { id: ChainId; name: string; std: string; feeUsd: number; confirmations: number; hint: string; example: string; test: RegExp; eta: string };
const EVM = /^0x[a-fA-F0-9]{40}$/;
export const CHAINS: Record<ChainId, ChainInfo> = {
  tron: { id: "tron", name: "Tron", std: "TRC20", feeUsd: 1.0, confirmations: 20, hint: "Tron addresses start with T and are 34 characters", example: "TJ9aXq7V2mRkYh5sNwDz3LpFbC8uEoG4tA", test: /^T[1-9A-HJ-NP-Za-km-z]{33}$/, eta: "about 1 minute" },
  bsc: { id: "bsc", name: "BNB Smart Chain", std: "BEP20", feeUsd: 0.3, confirmations: 15, hint: "BNB Smart Chain addresses start with 0x and are 42 characters", example: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F", test: EVM, eta: "under 1 minute" },
  polygon: { id: "polygon", name: "Polygon", std: "PoS", feeUsd: 0.1, confirmations: 30, hint: "Polygon addresses start with 0x and are 42 characters", example: "0x4e83362442B8d1beC281594cEa3050c8EB01311C", test: EVM, eta: "about 2 minutes" },
  base: { id: "base", name: "Base", std: "L2", feeUsd: 0.05, confirmations: 12, hint: "Base addresses start with 0x and are 42 characters", example: "0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF", test: EVM, eta: "under 1 minute" },
  ethereum: { id: "ethereum", name: "Ethereum", std: "ERC20", feeUsd: 6.5, confirmations: 12, hint: "Ethereum addresses start with 0x and are 42 characters", example: "0x6813Eb9362372EEF6200f3b1dbC3f819671cBA69", test: EVM, eta: "about 3 minutes" },
  solana: { id: "solana", name: "Solana", std: "SPL", feeUsd: 0.02, confirmations: 32, hint: "Solana addresses are 32 to 44 characters", example: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU", test: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, eta: "under 1 minute" },
};
export const SUPPORTED_ASSETS: Record<string, ChainId[]> = { USDT: ["tron", "bsc", "polygon"], USDC: ["polygon", "base", "bsc"] };
export const ALL_NETWORKS = ["Ethereum (ERC20)", "Arbitrum", "Tron (TRC20)", "Solana", "Stellar", "BNB Smart Chain (BEP20)", "Avalanche", "Plasma", "Tempo", "Arc", "Polygon", "Base", "Optimism", "Celo", "Asset Chain"];

/* ----------------------------------------------------------------- rates */
export const MARKET: Record<string, number> = { USDT: 1512.4, USDC: 1509.8, USD: 1511.0 };
export const SELL_SPREAD = 0.013; // crypto to naira, user receives less than market
export const BUY_SPREAD = 0.012; // naira to crypto, user pays more than market
export const sellRate = (sym: string) => MARKET[sym] * (1 - SELL_SPREAD);
export const buyRate = (sym: string) => MARKET[sym] * (1 + BUY_SPREAD);
export const RATE_HISTORY = [1498, 1501, 1504, 1503, 1507, 1511, 1509, 1506, 1510, 1514, 1513, 1511, 1512, 1512.4];

/* ----------------------------------------------------------------- users */
export const ME = { id: "u_01", name: "Adaeze Okonkwo", email: `adaeze@sandbox.${BRAND.domain}`, phone: "+234 803 555 0142", tier: 2, joined: "2026-03-02T09:00:00Z", handle: "adaeze" };

export type Wallet = { id: string; sym: "USDT" | "USDC"; chain: ChainId; balance: number; address: string; memo?: string; pending: number };
export const WALLETS: Wallet[] = [
  { id: "w_usdt_tron", sym: "USDT", chain: "tron", balance: 1842.55, address: "TJ9aXq7V2mRkYh5sNwDz3LpFbC8uEoG4tA", pending: 250 },
  { id: "w_usdt_bsc", sym: "USDT", chain: "bsc", balance: 320.1, address: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F", pending: 0 },
  { id: "w_usdc_polygon", sym: "USDC", chain: "polygon", balance: 915.0, address: "0x4e83362442B8d1beC281594cEa3050c8EB01311C", pending: 0 },
  { id: "w_usdc_base", sym: "USDC", chain: "base", balance: 64.75, address: "0x2B5AD5c4795c026514f8317c7a215E218DcCD6cF", pending: 0 },
];
export const NGN_BALANCE = 428300.5;
export const USD_ACCOUNT_BALANCE = 1286.4;

/* ---------------------------------------------------------- transactions */
export type TxType = "deposit" | "convert" | "ngn_payout" | "crypto_withdrawal" | "card_funding" | "usd_deposit" | "sweep";
export type TxStatus = "completed" | "pending" | "confirming" | "processing" | "failed" | "review" | "reversed";
export type Tx = { id: string; ref: string; type: TxType; status: TxStatus; userId: string; asset: string; chain?: ChainId; amount: number; fee: number; ngnValue: number; createdAt: string; counterparty: string; note?: string };
export const TX_LABEL: Record<TxType, string> = { deposit: "Crypto deposit", convert: "Conversion", ngn_payout: "Naira payout", crypto_withdrawal: "Crypto withdrawal", card_funding: "Card funding", usd_deposit: "USD account deposit", sweep: "Sweep to master wallet" };

type Seed = [TxType, TxStatus, string, string, ChainId | undefined, number, number, string, string?];
const seeds: Seed[] = [
  ["deposit", "confirming", "u_01", "USDT", "tron", 250, 6, "TXr4...9aQe", "14 of 20 confirmations"],
  ["convert", "completed", "u_01", "USDT", "tron", 500, 95, "Rate 1,492.74"],
  ["ngn_payout", "completed", "u_01", "NGN", undefined, 746370, 96, "GTBank 0124 Adaeze Okonkwo"],
  ["deposit", "completed", "u_01", "USDC", "polygon", 915, 410, "0x9fA2...41c7"],
  ["card_funding", "completed", "u_01", "USD", undefined, 60, 780, "Card ending 4417 (US billing)"],
  ["crypto_withdrawal", "completed", "u_01", "USDT", "bsc", 120, 1500, "0x5aE1...b09D"],
  ["deposit", "completed", "u_01", "USDT", "bsc", 440, 1720, "0xc3D8...72aF"],
  ["convert", "completed", "u_01", "USDC", "base", 300, 2900, "Rate 1,490.15"],
  ["ngn_payout", "failed", "u_01", "NGN", undefined, 447000, 2905, "Kuda 7710 Tunde Okonkwo", "Account name mismatch, reversed"],
  ["usd_deposit", "completed", "u_01", "USD", undefined, 1500, 4300, "Wire from Upwork Escrow"],
  ["deposit", "completed", "u_01", "USDT", "tron", 1100, 5800, "TQa9...c2Lw"],
  ["card_funding", "completed", "u_01", "USD", undefined, 40, 7200, "Card ending 1209 (NG billing)"],
  ["convert", "completed", "u_01", "USDT", "tron", 800, 8800, "Rate 1,491.62"],
  ["ngn_payout", "completed", "u_01", "NGN", undefined, 1193296, 8801, "Access Bank 0098 Adaeze Okonkwo"],
  ["crypto_withdrawal", "reversed", "u_01", "USDT", "tron", 90, 10100, "TLk2...x4Pq", "Wrong network, returned"],
  ["deposit", "completed", "u_01", "USDC", "base", 64.75, 12000, "0x7Bc1...e90a"],
  ["usd_deposit", "completed", "u_01", "USD", undefined, 300, 14400, "ACH from Gumroad"],
  ["convert", "completed", "u_01", "USDT", "bsc", 250, 17000, "Rate 1,489.80"],
  ["deposit", "review", "u_02", "USDT", "tron", 48000, 25, "TNb8...91Fz", "Held for AML review"],
  ["convert", "processing", "u_03", "USDT", "bsc", 3200, 11, "Rate 1,492.74"],
  ["ngn_payout", "processing", "u_03", "NGN", undefined, 4776768, 10, "Zenith 2201 Chinedu Eze"],
  ["ngn_payout", "completed", "u_04", "NGN", undefined, 612500, 55, "Moniepoint 8120 Amina Yusuf"],
  ["deposit", "pending", "u_05", "USDC", "polygon", 700, 14, "0xe1F3...7a20"],
  ["crypto_withdrawal", "processing", "u_06", "USDT", "tron", 1500, 22, "TWp5...m8Ke"],
  ["convert", "completed", "u_07", "USDC", "polygon", 1250, 140, "Rate 1,490.15"],
  ["ngn_payout", "failed", "u_07", "NGN", undefined, 1862500, 141, "Fidelity 6612 Emeka Obi", "Bank timeout, retry queued"],
  ["card_funding", "completed", "u_08", "USD", undefined, 200, 190, "Card ending 8830 (US billing)"],
  ["sweep", "completed", "u_02", "USDT", "tron", 1200, 200, "Child to master Main-Tron-Test"],
  ["sweep", "pending", "u_09", "USDC", "base", 310, 35, "Child to master Main-Base-Test", "Waiting for gas top up"],
  ["usd_deposit", "completed", "u_10", "USD", undefined, 2750, 310, "Wire from Toptal"],
  ["deposit", "completed", "u_11", "USDT", "polygon", 90, 380, "0x3Ac9...c10B"],
  ["convert", "completed", "u_12", "USDT", "tron", 5000, 520, "Rate 1,492.74"],
  ["ngn_payout", "completed", "u_12", "NGN", undefined, 7463700, 521, "UBA 1109 Folake Adeyemi"],
  ["crypto_withdrawal", "failed", "u_13", "USDC", "base", 330, 640, "0x0000...0000", "Burn address blocked"],
  ["deposit", "completed", "u_14", "USDT", "tron", 760, 800, "TJd7...q0Nn"],
  ["convert", "review", "u_15", "USDT", "tron", 14500, 60, "Rate 1,492.74", "Above single trade limit"],
  ["deposit", "completed", "u_16", "USDC", "polygon", 410, 900, "0x8Dc2...19e4"],
];
export const TXS: Tx[] = seeds.map(([type, status, userId, asset, chain, amount, mins, cp, note], i) => {
  const unit = asset === "NGN" ? 1 : MARKET[asset] ?? MARKET.USD;
  const fee = type === "ngn_payout" ? 50 : type === "crypto_withdrawal" ? (chain ? CHAINS[chain].feeUsd : 1) : type === "convert" ? +(amount * SELL_SPREAD).toFixed(2) : type === "card_funding" ? +(amount * 0.015).toFixed(2) : type === "usd_deposit" ? +(amount * 0.005).toFixed(2) : 0;
  return { id: `tx_${1042 - i}`, ref: `${BRAND.refPrefix}-${(7300 + i * 37).toString(36).toUpperCase()}${(i * 91 + 1000).toString(36).toUpperCase()}`, type, status, userId, asset, chain, amount, fee, ngnValue: amount * unit, createdAt: ago(mins), counterparty: cp, note };
});
export const MY_TXS = TXS.filter((t) => t.userId === "u_01");

/* ---------------------------------------------------------------- admin */
export type UserRow = { id: string; name: string; email: string; phone: string; tier: 0 | 1 | 2 | 3; status: "active" | "suspended" | "in review"; kyc: "verified" | "pending" | "rejected"; joined: string; ngn: number; volume30d: number; risk: "low" | "medium" | "high"; device: string };
const names = ["Adaeze Okonkwo", "Tunde Bakare", "Chinedu Eze", "Amina Yusuf", "Ifeanyi Nwosu", "Zainab Lawal", "Emeka Obi", "Folake Adeyemi", "Musa Abdullahi", "Ngozi Umeh", "Seyi Balogun", "Halima Sani", "Kelechi Okafor", "Bisi Ogunleye", "Olumide Fashola", "Temitope Ajayi"];
export const USERS: UserRow[] = names.map((name, i) => ({
  id: `u_${String(i + 1).padStart(2, "0")}`,
  name,
  email: `${name.split(" ")[0].toLowerCase()}@example.ng`,
  phone: `+234 80${(i % 9) + 1} 555 ${String(1000 + i * 137).slice(-4)}`,
  tier: ([2, 1, 3, 2, 1, 0, 2, 3, 1, 2, 1, 0, 2, 1, 2, 3] as const)[i],
  status: i === 1 ? "suspended" : i === 14 ? "in review" : "active",
  kyc: i === 5 || i === 11 ? "pending" : i === 8 ? "rejected" : "verified",
  joined: ago(60 * 24 * (3 + i * 9)),
  ngn: [428300.5, 12000, 3102900, 88200, 0, 0, 650400, 1980000, 5500, 240000, 31200, 0, 74000, 9900, 1220000, 450000][i],
  volume30d: [4620, 320, 38200, 1100, 90, 0, 7400, 21000, 140, 3300, 410, 0, 1350, 260, 15800, 8900][i] * 1,
  risk: i === 1 || i === 14 ? "high" : i === 6 || i === 2 ? "medium" : "low",
  device: ["iPhone 15, Lagos", "Android, Abuja", "MacBook, Lagos", "Android, Kano", "Android, Enugu", "iPhone 13, Ibadan", "Windows, Lagos", "iPhone 14, Lagos", "Android, Kaduna", "iPhone 12, Port Harcourt", "Android, Lagos", "Android, Abuja", "iPhone 15, Lagos", "Android, Ilorin", "MacBook, Abuja", "iPhone 14, Lagos"][i],
}));

export type KycCase = { id: string; userId: string; name: string; submitted: string; method: "BVN" | "NIN"; tier: number; status: "pending" | "approved" | "rejected" | "review"; checks: { label: string; result: "pass" | "fail" | "warn"; detail: string }[] };
export const KYC_CASES: KycCase[] = [
  { id: "kyc_301", userId: "u_06", name: "Zainab Lawal", submitted: ago(32), method: "BVN", tier: 2, status: "pending", checks: [{ label: "BVN name match", result: "pass", detail: "Exact match on first and last name" }, { label: "Date of birth", result: "pass", detail: "Matches BVN record" }, { label: "Selfie liveness", result: "pass", detail: "Score 0.97" }, { label: "Face match to ID", result: "warn", detail: "Score 0.81, below auto approve threshold of 0.85" }, { label: "Sanctions and PEP", result: "pass", detail: "No hits" }] },
  { id: "kyc_302", userId: "u_12", name: "Halima Sani", submitted: ago(95), method: "NIN", tier: 2, status: "pending", checks: [{ label: "NIN name match", result: "pass", detail: "Match with middle name omitted" }, { label: "Date of birth", result: "pass", detail: "Matches NIN record" }, { label: "Selfie liveness", result: "pass", detail: "Score 0.93" }, { label: "Face match to ID", result: "pass", detail: "Score 0.90" }, { label: "Sanctions and PEP", result: "pass", detail: "No hits" }] },
  { id: "kyc_303", userId: "u_09", name: "Musa Abdullahi", submitted: ago(240), method: "BVN", tier: 2, status: "review", checks: [{ label: "BVN name match", result: "fail", detail: "Surname differs: Abdulahi vs Abdullahi" }, { label: "Date of birth", result: "pass", detail: "Matches BVN record" }, { label: "Selfie liveness", result: "pass", detail: "Score 0.95" }, { label: "Face match to ID", result: "pass", detail: "Score 0.88" }, { label: "Sanctions and PEP", result: "pass", detail: "No hits" }] },
  { id: "kyc_304", userId: "u_17", name: "Gbenga Adewale", submitted: ago(400), method: "NIN", tier: 3, status: "pending", checks: [{ label: "NIN name match", result: "pass", detail: "Exact match" }, { label: "Proof of address", result: "warn", detail: "Utility bill dated 4 months ago, limit is 3" }, { label: "Selfie liveness", result: "pass", detail: "Score 0.96" }, { label: "Sanctions and PEP", result: "pass", detail: "No hits" }] },
  { id: "kyc_305", userId: "u_18", name: "Ruth Ekanem", submitted: ago(1500), method: "BVN", tier: 2, status: "approved", checks: [{ label: "BVN name match", result: "pass", detail: "Exact match" }, { label: "Selfie liveness", result: "pass", detail: "Score 0.98" }, { label: "Sanctions and PEP", result: "pass", detail: "No hits" }] },
  { id: "kyc_306", userId: "u_19", name: "Dayo Ibrahim", submitted: ago(2800), method: "NIN", tier: 2, status: "rejected", checks: [{ label: "NIN name match", result: "fail", detail: "No record found for the number supplied" }, { label: "Selfie liveness", result: "fail", detail: "Spoof suspected, screen replay" }] },
];

/* --------------------------------------------------------- reconciliation */
export type ReconRun = { id: string; date: string; status: "matched" | "break" | "in review"; items: number; matched: number; breaks: number; diffNgn: number; finished: string };
export const RECON_RUNS: ReconRun[] = [
  { id: "rc_0713", date: "2026-07-13", status: "break", items: 412, matched: 407, breaks: 5, diffNgn: 47500, finished: ago(560) },
  { id: "rc_0712", date: "2026-07-12", status: "in review", items: 388, matched: 386, breaks: 2, diffNgn: 11200, finished: ago(2000) },
  { id: "rc_0711", date: "2026-07-11", status: "matched", items: 402, matched: 402, breaks: 0, diffNgn: 0, finished: ago(3440) },
  { id: "rc_0710", date: "2026-07-10", status: "matched", items: 371, matched: 371, breaks: 0, diffNgn: 0, finished: ago(4880) },
  { id: "rc_0709", date: "2026-07-09", status: "matched", items: 349, matched: 349, breaks: 0, diffNgn: 0, finished: ago(6320) },
  { id: "rc_0708", date: "2026-07-08", status: "matched", items: 355, matched: 354, breaks: 1, diffNgn: 0, finished: ago(7760) },
  { id: "rc_0707", date: "2026-07-07", status: "matched", items: 330, matched: 330, breaks: 0, diffNgn: 0, finished: ago(9200) },
];
export type Break = { id: string; runId: string; kind: string; source: string; ref: string; currency: string; ledger: number; provider: number; status: "open" | "investigating" | "resolved" | "written off" | "escalated"; assignee: string; opened: string; note: string };
export const BREAKS: Break[] = [
  { id: "br_901", runId: "rc_0713", kind: "Amount mismatch", source: "Fincra payouts", ref: `${BRAND.refPrefix}-1KQ2-77`, currency: "NGN", ledger: 1862500, provider: 1862450, status: "open", assignee: "Unassigned", opened: ago(540), note: "Provider deducted a 50 naira fee that the ledger did not book." },
  { id: "br_902", runId: "rc_0713", kind: "Missing in ledger", source: "Blockradar deposits", ref: "0xc3D8...72aF", currency: "USDT", ledger: 0, provider: 440, status: "investigating", assignee: "Kemi A.", opened: ago(535), note: "Webhook received twice, second delivery failed signature check." },
  { id: "br_903", runId: "rc_0713", kind: "Missing at provider", source: "Fincra payouts", ref: `${BRAND.refPrefix}-2PX9-12`, currency: "NGN", ledger: 4776768, provider: 0, status: "escalated", assignee: "Kemi A.", opened: ago(530), note: "Payout shows processing in ledger, no reference at Fincra after 24 hours." },
  { id: "br_904", runId: "rc_0713", kind: "Late settlement", source: "Yellow Card liquidity", ref: "YC-88213", currency: "USDT", ledger: 3200, provider: 3200, status: "open", assignee: "Unassigned", opened: ago(520), note: "Settlement landed on the next day, value is correct." },
  { id: "br_905", runId: "rc_0713", kind: "Duplicate webhook", source: "Blockradar deposits", ref: "0x9fA2...41c7", currency: "USDC", ledger: 915, provider: 1830, status: "open", assignee: "Unassigned", opened: ago(510), note: "Same transaction hash delivered twice. Idempotency key missing on one event." },
  { id: "br_896", runId: "rc_0712", kind: "Amount mismatch", source: "Bridgecard funding", ref: "BC-5502", currency: "USD", ledger: 200, provider: 198.5, status: "investigating", assignee: "Tobi O.", opened: ago(2000), note: "FX rounding on card funding." },
  { id: "br_897", runId: "rc_0712", kind: "Missing at provider", source: "Blockradar sweeps", ref: "sweep_4411", currency: "USDC", ledger: 310, provider: 0, status: "open", assignee: "Unassigned", opened: ago(1990), note: "Gas top up pending on Base child address." },
];
export type BalanceCheck = { account: string; provider: string; currency: string; ledger: number; provider_balance: number };
export const BALANCE_CHECKS: BalanceCheck[] = [
  { account: "Master wallet Main-Tron-Test", provider: "Blockradar", currency: "USDT", ledger: 184220.4, provider_balance: 184220.4 },
  { account: "Master wallet Main-BNB-Test", provider: "Blockradar", currency: "USDT", ledger: 61880.12, provider_balance: 62320.12 },
  { account: "Master wallet Main-Polygon-Test", provider: "Blockradar", currency: "USDC", ledger: 77410.0, provider_balance: 77410.0 },
  { account: "Master wallet Main-Base-Test", provider: "Blockradar", currency: "USDC", ledger: 18020.75, provider_balance: 18020.75 },
  { account: "Naira payout float", provider: "Fincra", currency: "NGN", ledger: 96420000, provider_balance: 96372500 },
  { account: "Liquidity account", provider: "Yellow Card", currency: "USDT", ledger: 42000, provider_balance: 42000 },
  { account: "Card issuing balance", provider: "Bridgecard", currency: "USD", ledger: 12480.5, provider_balance: 12480.5 },
  { account: "USD account pool", provider: "Partner bank", currency: "USD", ledger: 233900.0, provider_balance: 233900.0 },
];

/* ----------------------------------------------------------------- ledger */
export type Journal = { id: string; time: string; ref: string; memo: string; lines: { account: string; debit?: number; credit?: number; currency: string }[] };
export const JOURNALS: Journal[] = [
  { id: "jr_5001", time: ago(6), ref: "tx_1042", memo: "Deposit pending, funds held in clearing", lines: [{ account: "Assets:Clearing:USDT-TRC20", debit: 250, currency: "USDT" }, { account: "Liabilities:Users:u_01:USDT-TRC20:pending", credit: 250, currency: "USDT" }] },
  { id: "jr_5002", time: ago(95), ref: "tx_1041", memo: "Conversion USDT to NGN, quote q_88a1", lines: [{ account: "Liabilities:Users:u_01:USDT-TRC20", debit: 500, currency: "USDT" }, { account: "Liabilities:Users:u_01:NGN", credit: 746370, currency: "NGN" }, { account: "Revenue:Spread:USDT-NGN", credit: 9830, currency: "NGN" }, { account: "Assets:Liquidity:YellowCard", debit: 756200, currency: "NGN" }] },
  { account: "", id: "jr_5003", time: ago(96), ref: "tx_1040", memo: "Naira payout to GTBank", lines: [{ account: "Liabilities:Users:u_01:NGN", debit: 746420, currency: "NGN" }, { account: "Assets:Float:Fincra", credit: 746370, currency: "NGN" }, { account: "Revenue:Fees:Payout", credit: 50, currency: "NGN" }] } as Journal,
  { id: "jr_5004", time: ago(410), ref: "tx_1039", memo: "Deposit credited after 30 confirmations", lines: [{ account: "Assets:Master:Polygon:USDC", debit: 915, currency: "USDC" }, { account: "Liabilities:Users:u_01:USDC-Polygon", credit: 915, currency: "USDC" }] },
  { id: "jr_5005", time: ago(780), ref: "tx_1038", memo: "Card funding, US billing card 4417", lines: [{ account: "Liabilities:Users:u_01:USDT-TRC20", debit: 60.9, currency: "USD" }, { account: "Liabilities:Cards:4417", credit: 60, currency: "USD" }, { account: "Revenue:Fees:CardFunding", credit: 0.9, currency: "USD" }] },
  { id: "jr_5006", time: ago(1500), ref: "tx_1037", memo: "Crypto withdrawal BEP20 including network fee", lines: [{ account: "Liabilities:Users:u_01:USDT-BEP20", debit: 120.3, currency: "USDT" }, { account: "Assets:Master:BSC:USDT", credit: 120, currency: "USDT" }, { account: "Revenue:Fees:Network", credit: 0.3, currency: "USDT" }] },
  { id: "jr_5007", time: ago(2905), ref: "tx_1034", memo: "Reversal of failed payout (name mismatch)", lines: [{ account: "Assets:Float:Fincra", debit: 447000, currency: "NGN" }, { account: "Liabilities:Users:u_01:NGN", credit: 447000, currency: "NGN" }] },
  { id: "jr_5008", time: ago(200), ref: "tx_1015", memo: "Sweep from child address to master wallet", lines: [{ account: "Assets:Master:Tron:USDT", debit: 1200, currency: "USDT" }, { account: "Assets:Clearing:USDT-TRC20", credit: 1200, currency: "USDT" }] },
].map((j) => ({ id: j.id, time: j.time, ref: j.ref, memo: j.memo, lines: j.lines }));
export const TRIAL_BALANCE = [
  { account: "Assets:Master wallets", debit: 341531.27, credit: 0, group: "Assets" },
  { account: "Assets:Float:Fincra", debit: 96420000, credit: 0, group: "Assets" },
  { account: "Assets:Liquidity:YellowCard", debit: 63500000, credit: 0, group: "Assets" },
  { account: "Liabilities:Users:crypto", debit: 0, credit: 318420.55, group: "Liabilities" },
  { account: "Liabilities:Users:NGN", debit: 0, credit: 154210000, group: "Liabilities" },
  { account: "Liabilities:Cards", debit: 0, credit: 12480.5, group: "Liabilities" },
  { account: "Revenue:Spread", debit: 0, credit: 5812400, group: "Revenue" },
  { account: "Revenue:Fees", debit: 0, credit: 612300, group: "Revenue" },
];

/* ------------------------------------------------------------------ cards */
export type CardRow = { id: string; name: string; last4: string; expiry: string; region: "US" | "NG"; skin: "forest" | "accent" | "paper"; balance: number; status: "active" | "frozen" | "terminated"; limit: number; pan: string; cvv: string; created: string; address: { line1: string; city: string; state: string; zip: string; country: string } };
export const CARDS: CardRow[] = [
  { id: "c_4417", name: "Subscriptions", last4: "4417", expiry: "07/29", region: "US", skin: "forest", balance: 215.4, status: "active", limit: 1000, pan: "5412 7512 3412 4417", cvv: "318", created: "2026-04-11T10:00:00Z", address: { line1: "1209 Orange Street", city: "Wilmington", state: "DE", zip: "19801", country: "United States" } },
  { id: "c_1209", name: "Local spend", last4: "1209", expiry: "11/28", region: "NG", skin: "accent", balance: 48.0, status: "active", limit: 500, pan: "5412 7512 8801 1209", cvv: "742", created: "2026-05-02T14:00:00Z", address: { line1: "14 Adeola Odeku Street", city: "Victoria Island", state: "Lagos", zip: "101241", country: "Nigeria" } },
  { id: "c_8830", name: "Ads budget", last4: "8830", expiry: "03/29", region: "US", skin: "paper", balance: 0, status: "frozen", limit: 2000, pan: "5412 7512 4410 8830", cvv: "095", created: "2026-06-18T08:30:00Z", address: { line1: "1209 Orange Street", city: "Wilmington", state: "DE", zip: "19801", country: "United States" } },
];
export const CARD_TXS = [
  { id: "ct_1", merchant: "Figma", category: "Software", amount: 15, status: "completed", at: ago(300) },
  { id: "ct_2", merchant: "Amazon Web Services", category: "Cloud", amount: 38.22, status: "completed", at: ago(1600) },
  { id: "ct_3", merchant: "Namecheap", category: "Domains", amount: 12.98, status: "completed", at: ago(3200) },
  { id: "ct_4", merchant: "Spotify", category: "Music", amount: 4.99, status: "completed", at: ago(5100) },
  { id: "ct_5", merchant: "Notion", category: "Software", amount: 10, status: "failed", at: ago(7300) },
  { id: "ct_6", merchant: "Apple", category: "Apps", amount: 9.99, status: "completed", at: ago(9100) },
];

/* ------------------------------------------------------------ recipients */
export const BANKS = ["Access Bank", "GTBank", "Zenith Bank", "First Bank", "UBA", "Kuda", "OPay", "Moniepoint", "PalmPay", "Wema Bank", "Sterling Bank", "Fidelity Bank", "Stanbic IBTC", "Union Bank", "FCMB", "Polaris Bank"];
export const BANK_RECIPIENTS = [
  { id: "r1", bank: "GTBank", number: "0124557701", name: "Adaeze Okonkwo", last: ago(96) },
  { id: "r2", bank: "Access Bank", number: "0098123344", name: "Adaeze Okonkwo", last: ago(8801) },
  { id: "r3", bank: "Kuda", number: "7710022198", name: "Tunde Okonkwo", last: ago(2905) },
  { id: "r4", bank: "Moniepoint", number: "8120455991", name: "Ugo Nwosu Stores", last: ago(30000) },
];
export const CRYPTO_RECIPIENTS = [
  { id: "a1", label: "Ledger cold wallet", chain: "bsc" as ChainId, address: "0x5aE1C0d3B9f7e2A4D8b6C1f09e3A7d54b09D5aE1", sym: "USDT", whitelisted: true },
  { id: "a2", label: "Binance deposit TRC20", chain: "tron" as ChainId, address: "TLk2Qv8nXp4Ze7YcRb1HsM6dGfW3uJx4Pq", sym: "USDT", whitelisted: true },
  { id: "a3", label: "Team payroll", chain: "polygon" as ChainId, address: "0x9fA2C7e4b1D03a58F6c2E9d7B4a1c0F841c7aB30", sym: "USDC", whitelisted: false },
];

/* ---------------------------------------------------------- notifications */
export const NOTIFS = [
  { id: "n1", title: "Deposit detected", body: "250 USDT on Tron, 14 of 20 confirmations.", at: ago(6), unread: true, kind: "deposit" },
  { id: "n2", title: "Payout sent", body: "₦746,370.00 sent to GTBank 0124.", at: ago(96), unread: true, kind: "payout" },
  { id: "n3", title: "New login from Lagos", body: "iPhone 15, Safari. If this was not you, freeze your account.", at: ago(600), unread: false, kind: "security" },
  { id: "n4", title: "Rate alert", body: "USDT to NGN rose above ₦1,510.", at: ago(1900), unread: false, kind: "rate" },
  { id: "n5", title: "Tier 2 approved", body: "Your daily limit is now ₦5,000,000.", at: ago(60 * 24 * 40), unread: false, kind: "kyc" },
];

export const TICKETS = [
  { id: "T-2041", subject: "Naira payout failed with name mismatch", status: "resolved", updated: ago(2800), messages: 4 },
  { id: "T-2103", subject: "Raise my card limit to $2,000", status: "open", updated: ago(300), messages: 2 },
];
export const SESSIONS = [
  { id: "s1", device: "iPhone 15, Safari", place: "Lagos, Nigeria", at: ago(4), current: true },
  { id: "s2", device: "MacBook Pro, Chrome", place: "Lagos, Nigeria", at: ago(1300), current: false },
  { id: "s3", device: "Pixel 8, Chrome", place: "Abuja, Nigeria", at: ago(9000), current: false },
];
export const TIERS = [
  { tier: 1, name: "Starter", needs: "Phone, email and BVN", daily: 500000, monthly: 3000000, cardLimit: 0, usdAccount: false },
  { tier: 2, name: "Standard", needs: "NIN or ID card, selfie liveness", daily: 5000000, monthly: 30000000, cardLimit: 2000, usdAccount: true },
  { tier: 3, name: "Pro", needs: "Proof of address and source of funds", daily: 25000000, monthly: 150000000, cardLimit: 10000, usdAccount: true },
];

/* ------------------------------------------------- admin infrastructure */
export type MasterWallet = { id: string; name: string; chain: ChainId; env: "test" | "live"; assets: string[]; description: string; balance: number; children: number; gas: { sym: string; amount: number; low: number }; created: string; status: "active" | "degraded" };
export const MASTER_WALLETS: MasterWallet[] = [
  { id: "mw_1", name: "Main-Tron-Test", chain: "tron", env: "test", assets: ["USDT"], description: "User deposit master wallet for USDT on Tron (testnet).", balance: 184220.4, children: 1842, gas: { sym: "TRX", amount: 4200, low: 1500 }, created: "2026-03-01T09:00:00Z", status: "active" },
  { id: "mw_2", name: "Main-BNB-Test", chain: "bsc", env: "test", assets: ["USDT", "USDC"], description: "User deposit master wallet for USDT and USDC on BNB Smart Chain (testnet).", balance: 61880.12, children: 960, gas: { sym: "BNB", amount: 0.41, low: 0.5 }, created: "2026-03-04T09:00:00Z", status: "active" },
  { id: "mw_3", name: "Main-Polygon-Test", chain: "polygon", env: "test", assets: ["USDC"], description: "User deposit master wallet for USDC on Polygon (testnet).", balance: 77410, children: 702, gas: { sym: "POL", amount: 310, low: 100 }, created: "2026-03-09T09:00:00Z", status: "active" },
  { id: "mw_4", name: "Main-Base-Test", chain: "base", env: "test", assets: ["USDC"], description: "User deposit master wallet for USDC on Base (testnet).", balance: 18020.75, children: 311, gas: { sym: "ETH", amount: 0.02, low: 0.05 }, created: "2026-03-15T09:00:00Z", status: "degraded" },
];
export const PROVIDERS = [
  { id: "p1", name: "Blockradar", role: "Wallets and signing", status: "healthy", latency: "212 ms", env: "Test mode", lastEvent: ago(2) },
  { id: "p2", name: "Yellow Card", role: "Crypto to naira liquidity", status: "healthy", latency: "340 ms", env: "Sandbox", lastEvent: ago(11) },
  { id: "p3", name: "Fincra", role: "Naira payouts and virtual accounts", status: "degraded", latency: "1.9 s", env: "Sandbox", lastEvent: ago(7) },
  { id: "p4", name: "Bridgecard", role: "Virtual USD cards", status: "healthy", latency: "290 ms", env: "Sandbox", lastEvent: ago(48) },
  { id: "p5", name: "Smile ID", role: "BVN, NIN and liveness", status: "healthy", latency: "620 ms", env: "Sandbox", lastEvent: ago(32) },
  { id: "p6", name: "Partner bank", role: "USD account numbers", status: "healthy", latency: "410 ms", env: "Sandbox", lastEvent: ago(120) },
];
export const VENDOR_CHECKS = [
  { id: "v1", item: "Gas sponsorship or gas station", detail: "Moving tokens from child addresses needs TRX, BNB or ETH. Ask if gas is sponsored and how it is billed.", done: false },
  { id: "v2", item: "Key management and recovery", detail: "Who holds key shares, how signing works, backup and recovery process. Needed before any live wallet.", done: false },
  { id: "v3", item: "Child address limits and pricing", detail: "Is there a cap per master wallet, and the price per address.", done: false },
  { id: "v4", item: "Mainnet access requirements", detail: "KYB, signed agreement, minimum balance.", done: false },
  { id: "v5", item: "Metadata on child addresses", detail: "Confirm a userId can be attached so webhooks map back to users.", done: true },
  { id: "v6", item: "Separate API key per environment", detail: "Test and live keys stored server side, webhook signatures verified.", done: true },
  { id: "v7", item: "Lawyer review of agreement", detail: "Indemnity is one sided and no liability cap is shown. SLA credits are small.", done: false },
];
export const WEBHOOKS = [
  { id: "wh_1", provider: "Blockradar", event: "deposit.confirmed", code: 200, at: ago(2), attempt: 1, signature: "valid", ref: "0x9fA2...41c7" },
  { id: "wh_2", provider: "Blockradar", event: "deposit.pending", code: 200, at: ago(6), attempt: 1, signature: "valid", ref: "TXr4...9aQe" },
  { id: "wh_3", provider: "Fincra", event: "payout.failed", code: 200, at: ago(141), attempt: 1, signature: "valid", ref: `${BRAND.refPrefix}-1KQ2-77` },
  { id: "wh_4", provider: "Blockradar", event: "deposit.confirmed", code: 401, at: ago(535), attempt: 2, signature: "invalid", ref: "0xc3D8...72aF" },
  { id: "wh_5", provider: "Bridgecard", event: "card.transaction", code: 200, at: ago(300), attempt: 1, signature: "valid", ref: "BC-5502" },
  { id: "wh_6", provider: "Fincra", event: "payout.processing", code: 500, at: ago(530), attempt: 3, signature: "valid", ref: `${BRAND.refPrefix}-2PX9-12` },
  { id: "wh_7", provider: "Smile ID", event: "kyc.completed", code: 200, at: ago(32), attempt: 1, signature: "valid", ref: "kyc_301" },
];
export const AML_ALERTS = [
  { id: "al_71", user: "Tunde Bakare", userId: "u_02", rule: "Deposit from address linked to a mixer", severity: "high", score: 91, amount: "48,000 USDT", status: "investigating", at: ago(25) },
  { id: "al_72", user: "Olumide Fashola", userId: "u_15", rule: "Single trade above tier limit", severity: "medium", score: 64, amount: "14,500 USDT", status: "open", at: ago(60) },
  { id: "al_73", user: "Emeka Obi", userId: "u_07", rule: "Five deposits under limit within two hours", severity: "medium", score: 58, amount: "6,200 USDT", status: "open", at: ago(300) },
  { id: "al_74", user: "Ifeanyi Nwosu", userId: "u_05", rule: "Sanctions list fuzzy match on name", severity: "low", score: 32, amount: "90 USDT", status: "resolved", at: ago(2900) },
];
export const AUDIT = [
  { id: "a1", actor: "Kemi Adebayo", action: "Resolved reconciliation break br_890", target: "rc_0711", ip: "102.89.34.20", at: ago(1200) },
  { id: "a2", actor: "Tobi Ogunde", action: "Changed USDT sell spread from 1.5% to 1.3%", target: "Rates", ip: "102.89.34.41", at: ago(2200) },
  { id: "a3", actor: "Kemi Adebayo", action: "Approved KYC tier 2", target: "Ruth Ekanem", ip: "102.89.34.20", at: ago(1500) },
  { id: "a4", actor: "Sade Williams", action: "Rejected KYC tier 2", target: "Dayo Ibrahim", ip: "105.112.7.8", at: ago(2800) },
  { id: "a5", actor: "Tobi Ogunde", action: "Created master wallet Main-Base-Test", target: "Wallets", ip: "102.89.34.41", at: ago(60 * 24 * 120) },
  { id: "a6", actor: "Sade Williams", action: "Suspended user", target: "Tunde Bakare", ip: "105.112.7.8", at: ago(900) },
];
export const TEAM = [
  { id: "t1", name: "Tobi Ogunde", email: `tobi@${BRAND.domain}`, role: "Owner", status: "active", last: ago(10), twofa: true },
  { id: "t2", name: "Kemi Adebayo", email: `kemi@${BRAND.domain}`, role: "Operations", status: "active", last: ago(40), twofa: true },
  { id: "t3", name: "Sade Williams", email: `sade@${BRAND.domain}`, role: "Compliance", status: "active", last: ago(200), twofa: true },
  { id: "t4", name: "Ifeoma Nwankwo", email: `ifeoma@${BRAND.domain}`, role: "Support", status: "invited", last: ago(60 * 24 * 3), twofa: false },
];
export const ROLE_PERMS = ["View transactions", "Approve payouts", "Review KYC", "Resolve reconciliation breaks", "Change rates and spreads", "Create master wallets", "Manage team"];
export const SPREAD_TIERS = [
  { id: "s1", name: "Standard", from: 0, spread: 1.3 },
  { id: "s2", name: "Active trader", from: 5000, spread: 1.1 },
  { id: "s3", name: "High volume", from: 25000, spread: 0.8 },
  { id: "s4", name: "OTC desk", from: 100000, spread: 0.5 },
];
export const VOLUME_14D = [112, 124, 98, 141, 156, 132, 118, 149, 171, 164, 138, 182, 177, 196];
export const VOLUME_LABELS = ["Jul 1", "Jul 2", "Jul 3", "Jul 4", "Jul 5", "Jul 6", "Jul 7", "Jul 8", "Jul 9", "Jul 10", "Jul 11", "Jul 12", "Jul 13", "Jul 14"];
export const REVENUE_MONTHS = [18, 24, 31, 29, 42, 51];
export const REVENUE_LABELS = ["Feb", "Mar", "Apr", "May", "Jun", "Jul"];
export const CARD_PROGRAM = [
  { id: "cp1", name: "Virtual USD, US billing address", issuer: "Bridgecard", cards: 412, status: "active", fee: 3 },
  { id: "cp2", name: "Virtual USD, Nigerian billing address", issuer: "Bridgecard", cards: 238, status: "active", fee: 3 },
];
export const USD_ACCOUNT = { name: "Adaeze Okonkwo", number: "9015 4421 8830", routing: "110 000 000", bank: "Partner bank (sandbox)", address: "1209 Orange Street, Wilmington, DE 19801" };
