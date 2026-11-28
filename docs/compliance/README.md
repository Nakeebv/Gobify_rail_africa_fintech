# Compliance policies — implementation notes

## Where the documents live

| Policy | Reference | Canonical file |
|---|---|---|
| AML / CFT / CPF | `GLOB-COM-AML-001` | `docs/compliance/GLOBIFY_GLOBAL_AML_CFT_CPF_POLICY.md` |
| KYC / CDD | `GLOB-COM-KYC-001` | `docs/compliance/GLOBIFY_GLOBAL_KYC_CDD_POLICY.md` |

The `.md` file is the canonical text. The application renders it; it does not
contain a second copy. Changing the file without republishing leaves the
registry pointing at the old hash, and the publish script refuses to overwrite
an already-published version.

> **Source text note.** The founder's supplied policy wording was not attached
> to the implementation request. Both documents were therefore drafted from the
> requirements in the specification and from the controls that actually exist in
> this repository. **They must be replaced with the approved legal text before
> publication, and reviewed by Nigerian counsel.** No wording has been presented
> as legally approved.

## How a version is published

```bash
npx tsx scripts/publish-policies.ts              # publish v1.0 and activate
npx tsx scripts/publish-policies.ts --draft      # register as draft, not active
npx tsx scripts/publish-policies.ts --version=1.1
```

The script:

1. reads the canonical file bytes;
2. computes SHA-256 over those bytes;
3. refuses if `(policy_code, version)` already exists with a **different** hash
   — published versions are immutable, so a change requires a new version;
4. deactivates the previous version of that code and inserts the new row as
   active, `status = published`, `legal_review = pending`.

`effective_at` is deliberately left null until a version is formally approved.
The public page shows "Not yet assigned" rather than inventing a date.

## How the hash is calculated

SHA-256 over the raw file bytes, in the publish script, at publication time. The
hash is stored in `policy_documents.content_hash` and copied into every
acceptance row, so the exact text a customer agreed to can be reproduced even
after the file is superseded. A test asserts the stored hash equals the hash of
the file on disk.

## How acceptance is recorded

`customer_policy_acceptances`, one row per customer per policy document:

- `customer_id`, `policy_document_id`
- `policy_code`, `policy_version`, `policy_content_hash` (denormalised, so the
  row is self-describing)
- `accepted_at` — **server-generated**, never taken from the request
- `method` — `registration` or `reacceptance`
- `ip_address`, `user_agent` — evidential, restricted (see below)

Enforced by the database:

- unique `(customer_id, policy_document_id)`
- foreign keys to both customer and policy document
- no update or delete path anywhere in the application

## Server-side enforcement

Registration (`src/lib/auth/actions.ts`) independently:

1. loads the active AML and KYC versions from the registry;
2. refuses if either is missing, unpublished, or does not require acceptance;
3. requires both consent booleans in the submitted payload;
4. refuses a form whose rendered version differs from the active version;
5. writes customer, both acceptances and the audit event **in one transaction**;
6. ignores any client-supplied timestamp.

A browser cannot bypass this: the action runs on the server and resolves the
version itself. A disabled button is a convenience, not the control.

## New versions and reacceptance

- A material change is published as a **new version**, never an edit.
- Publishing a new version makes the previous one inactive, so every customer
  with only the old acceptance becomes outstanding.
- `acceptanceStatus()` therefore reports `satisfied: false` and the `/app`
  layout redirects to `/accept-policies`.
- Accepting creates a **new row** for the new document; the historical row is
  untouched.
- Nothing silently marks existing customers as having accepted a new version.

## What is restricted without acceptance

Everything under `/app` redirects to `/accept-policies`: wallets, receive,
convert, withdraw, transfers, recipients. Still available:

- `/legal/aml-policy` and `/legal/kyc-policy` (full text)
- `/accept-policies` itself
- logout
- public pages

## Admin access

`/admin/policies` lists acceptance evidence: customer, policy code, version,
hash, method, timestamp, plus the published-version registry.

- IP address and user agent are **not** rendered on this page, because it is
  available to every signed-in staff member. They remain in the table for
  compliance personnel with direct database access.
- There is deliberately **no control that can mark a customer as having
  accepted**. Fabricated consent is worse than a visible gap.

## Lawful basis, access and retention

- **Purpose** — evidencing agreement to terms, and demonstrating regulatory
  control. Basis: contract performance and legal obligation.
- **Minimisation** — only IP and user agent are stored. No device fingerprinting,
  no behavioural data.
- **Access** — compliance role only for the raw IP/user-agent values; aggregate
  evidence visible to staff.
- **Retention** — retained with the customer record for the period required by
  applicable law, and for the longer of that and seven years after the
  relationship ends.
- **Deletion** — honoured only where no legal retention obligation applies. The
  obligation is recorded on the record if deletion is refused.

## Verifying the controls

```bash
npx tsx scripts/verify-policies.ts    # 16 registry, acceptance and corridor checks
node scripts/verify-signup.mjs        # 14 browser checks incl. enforcement
```

## Pending

- Founder's approved policy text and Nigerian counsel review.
- Board approval and `effective_at` assignment.
- Retention automation and legal hold.
- Role-restricted view for raw IP/user-agent values.
