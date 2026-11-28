/**
 * Single source of truth for brand identity.
 *
 * Every user-visible mention of the product name, company, domain or
 * reference prefix resolves here, so a change is one line rather than a
 * search across 11 files.
 *
 * NOTE: `domain` and the email addresses are placeholders until the client
 * confirms the production domain (see audit §6.2 / decision 4). They are
 * intentionally not derived from a company registration, which has not been
 * supplied and must not be invented.
 */
export const BRAND = {
  name: "Globify",
  company: "Damco Space Inc.",
  tagline: "Your money. Your world. One wallet.",
  /** Placeholder pending domain confirmation. */
  domain: "globify.app",
  supportEmail: "support@globify.app",
  complianceEmail: "compliance@globify.app",
  opsEmail: "operations@globify.app",
  /** Prefix for internal transaction references, e.g. GLB-1KQ2-77. */
  refPrefix: "GLB",
} as const;

export type Brand = typeof BRAND;
