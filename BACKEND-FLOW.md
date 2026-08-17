# Backend architecture — brand onboarding, generated credentials, client self-service

Implementation spec for `server/`. Everything below is the contract the existing
client already speaks, plus the new surface this flow needs. Paths are shown
without the `/api` prefix that the client's fetch wrapper adds
(`client/src/lib/api.ts` prepends it).

Stack fixed by `package-lock.json`: **Express 4 (ESM) · MongoDB · jsonwebtoken ·
bcryptjs · zod · multer · pdfkit · helmet · express-rate-limit · dotenv**.

---

## 1. The flow in four phases

```
PHASE A — intake            developer fills the brand form
  POST /developer/businesses          brand + address + GST + plan + owner details
        │
        ▼
PHASE B — generation        server-side, inside the same request
  · derive slug             Aurevia Maison        → aurevia-maison
  · derive login email      owner@aurevia-maison.aurevia.io
  · derive display userId   AUREVIA-MAISON-OWN-01
  · generate password       24 bits of entropy, human-readable
  · bcrypt hash + store     mustChangePassword: true
  · seed defaults           rate card, invoice series, entitlements
        │
        ▼
PHASE C — reveal            plaintext returned ONCE in the 201 body
  GET /developer/businesses/:id       client data, users, entitlements
  GET /developer/businesses/:id/users login list (never a password)
        │
        ▼
PHASE D — client self-service
  POST /auth/login                    → mustChangePassword: true
  POST /auth/change-password          → clears the flag, bumps tokenVersion
  PATCH /business, PUT /business/gst, …  owner writes their own data
```

Running alongside all of it:

```
PHASE E — developer settings (any time, any client)
  POST   /developer/businesses/:id/users              new login for any client
  POST   /developer/businesses/:id/features/:key      add / remove any feature
  PATCH  /developer/businesses/:id                    plan, status, limits, brand
```

---

## 2. Middleware chain

Order matters — each layer assumes the one above it ran.

```
helmet()
cors({ origin: allowlist })
express.json({ limit: '1mb' })
rateLimit(api)                    600 req / 15 min / IP
  └─ rateLimit(login)              10 req / 15 min / IP   on /auth/login
requireAuth()                     verifies JWT, loads user, checks tokenVersion
  ├─ requireRole('developer')     platform routes
  ├─ requireActivated()           403 PASSWORD_CHANGE_REQUIRED unless the
  │                               route is /auth/change-password or /auth/me
  ├─ tenant()                     pins businessId FROM THE TOKEN, never the body
  └─ requireFeature(key)          re-resolves entitlements on every call
zod validation per route
errorHandler                      no stack traces in responses
```

Two rules that must not be relaxed:

- **`tenant()` reads `businessId` off the verified token.** A body or query
  parameter naming a business is ignored on every owner-scoped route.
- **`requireFeature()` re-resolves from the database per request.** Nothing is
  cached in the token; revoking a capability takes effect on the next call.

---

## 3. Data model

MongoDB collections. `_id` is a string ULID unless noted.

### `businesses`

```jsonc
{
  "_id": "biz_01J…",
  "name": "Aurevia Maison",
  "slug": "aurevia-maison",          // unique, immutable after first invoice
  "legalName": "Aurevia Maison Pvt Ltd",
  "ownerName": "Srikanta Mishra",
  "email": "contact@aureviamaison.com",
  "phone": "+91 98765 43210",
  "website": "https://aureviamaison.com",
  "tagline": "Hand-made since 1974",
  "logoUrl": null,
  "faviconUrl": null,

  "address": { "line1": "", "line2": "", "city": "", "district": "",
               "state": "", "country": "India", "pincode": "" },

  "gst": { "registered": false, "gstin": "", "legalName": "", "tradeName": "",
           "state": "", "stateCode": "", "defaultRate": 3 },

  "settings": {
    "billing":    { "invoicePrefix": "INV", "invoiceStartNumber": 1,
                    "currency": "INR", "paymentMethods": ["cash","upi","card"],
                    "roundOff": true, "prefixLocked": false },
    "storefront": { "defaultTheme": "gold", "showPrices": true,
                    "hiddenCategories": [], "heroHeadline": "",
                    "heroSubtext": "", "aboutText": "" },
    "rates":      { "gold": { "24K": 7450, "22K": 6830, "18K": 5590 },
                    "silver": { "925": 88, "999": 95 } }
  },

  "planId": "plan_starter",
  "status": "trial",                 // active | trial | suspended | expired
  "trialEndsAt": "2026-08-27T00:00:00.000Z",

  "featureOverrides": { "grant": [], "revoke": [] },
  "limitOverrides":   {},

  "onboardingComplete": false,       // owner has finished the setup wizard
  "createdBy": "usr_dev_01",
  "createdAt": "2026-08-13T…",
  "updatedAt": "2026-08-13T…"
}
```

### `users`

```jsonc
{
  "_id": "usr_01J…",
  "userId": "AUREVIA-MAISON-OWN-01", // display handle, unique, never used to log in
  "name": "Srikanta Mishra",
  "email": "owner@aurevia-maison.aurevia.io",   // unique, lowercased — the login
  "passwordHash": "$2a$12$…",
  "role": "owner",                   // developer | owner | staff
  "businessId": "biz_01J…",          // null for developers
  "active": true,

  "mustChangePassword": true,        // set on every generated / reset password
  "passwordSetAt": null,
  "tokenVersion": 1,                 // ++ invalidates every existing session
  "lastLoginAt": null,
  "createdBy": "usr_dev_01",
  "createdAt": "2026-08-13T…"
}
```

Indexes: `{ email: 1 } unique`, `{ userId: 1 } unique`,
`{ businessId: 1, role: 1 }`.

### `credentialIssues`

An audit trail of *what was issued to whom*, deliberately **without the
password**. Lets the console show "issued 3 days ago, never used" without ever
being able to re-reveal a secret.

```jsonc
{
  "_id": "cred_01J…",
  "businessId": "biz_01J…",
  "userId": "usr_01J…",
  "email": "owner@aurevia-maison.aurevia.io",
  "handle": "AUREVIA-MAISON-OWN-01",
  "role": "owner",
  "reason": "business_created",      // business_created | login_added | password_reset
  "issuedBy": "usr_dev_01",
  "issuedAt": "2026-08-13T…",
  "claimedAt": null                  // set when mustChangePassword clears
}
```

### `plans`, `subscriptions`, `auditLogs`

Unchanged from the existing console contract — `plans` carries
`{ name, tier, description, priceMonthly, priceYearly, features[], limits{}, active }`;
`auditLogs` carries `{ at, userId, userEmail, role, businessId, action, detail }`.

---

## 4. Credential generation

One function, `lib/credentials.js`, used by all three issue paths.

```js
slugify(name)          // "Aurevia Maison"  → "aurevia-maison"
                       // strip diacritics, lowercase, [^a-z0-9] → "-", collapse,
                       // trim, cap 40 chars; on collision append -2, -3, …

loginEmail(slug, role, seq)
                       // owner@aurevia-maison.aurevia.io
                       // staff2@aurevia-maison.aurevia.io
                       // domain from MAIL_DOMAIN (default: platform.website host)

handle(slug, role, seq)
                       // AUREVIA-MAISON-OWN-01   OWN | STF | MGR
                       // slug uppercased, capped at 18 chars

generatePassword()     // 4 syllable blocks + 2 digits, e.g. "Toka-Vinu-Rema-47"
                       // crypto.randomBytes only — never Math.random
                       // ≥ 2^80 keyspace, readable over a phone
```

Rules:

1. The plaintext password exists **only** in the response body of the request
   that created it. It is bcrypt-hashed (`cost 12`) before the document is
   written and is never logged, never stored, never re-derivable.
2. Every generated password sets `mustChangePassword: true`.
3. If the developer supplied an explicit `owner.email`, use it verbatim (still
   lowercased and uniqueness-checked) — the derived address is only a fallback.
4. `POST /auth/change-password` sets `mustChangePassword: false`,
   `passwordSetAt: now`, `tokenVersion++`, and stamps `claimedAt` on the open
   `credentialIssues` row.

---

## 5. API surface

### 5.1 Auth — `server/src/routes/auth.js`

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/auth/login` | none, rate-limited 10/15m | Email + password → JWT **and everything the console needs** |
| GET | `/auth/me` | bearer | Rehydrate the same payload from a stored token |
| **POST** | **`/auth/change-password`** | **bearer** | **Activation. The only route reachable while `mustChangePassword` is true** |
| POST | `/auth/logout` | bearer | Audit-log the sign-out |

There is **one door**. No platform access password, no gate token, no second
secret — every role signs in with email and password, and the account's `role`
decides where the client sends them (`developer` → `/dev`, otherwise `/app`).

The demo quick-login buttons fill in owner and staff accounts and submit. A
developer account fills in the **email only** and stops for the password to be
typed by hand, so the platform console is never one click from every tenant's
data. That is a client-side courtesy — the server treats all logins identically.

**`POST /auth/login`**

The response is deliberately complete: one round trip returns the token, the
user, their business, and the fully resolved entitlements, so the console can
render without a follow-up call.

```jsonc
// request
{ "email": "owner@aurevia-maison.aurevia.io",
  "password": "Toka-Vinu-Rema-47" }

// 200
{ "token": "eyJ…",
  "user": { "id": "usr_01J…", "userId": "AUREVIA-MAISON-OWN-01",
            "name": "Srikanta Mishra",
            "email": "owner@aurevia-maison.aurevia.io",
            "role": "owner", "businessId": "biz_01J…",
            "mustChangePassword": true },
  "business": {
    "id": "biz_01J…", "name": "Aurevia Maison", "slug": "aurevia-maison",
    "legalName": "…", "ownerName": "…", "email": "…", "phone": "…",
    "website": "…", "tagline": "…", "logoUrl": null, "faviconUrl": null,
    "address": { … }, "gst": { … }, "settings": { … },
    "onboardingComplete": false,
    "entitlements": { "features": ["theme.gold", "catalog.gold", …],
                      "limits": { "products": 50, "users": 1, … },
                      "status": "trial",
                      "plan": { "id": "plan_starter", "name": "Starter",
                                "tier": "starter" } }
  } }
```

For a developer account `business` is `null` — the platform console loads its
own data from the `/developer/*` routes.

- `active: false` → `403 ACCOUNT_DISABLED`.
- Business `suspended`/`expired` → sign-in succeeds, entitlements resolve empty.
- JWT payload: `{ sub, role, businessId, tokenVersion }`, 12 h expiry.

**`POST /auth/change-password`** — new

```jsonc
// request
{ "currentPassword": "Toka-Vinu-Rema-47", "password": "…min 8 chars…" }

// 200 — the old token is dead, the client must use this one
{ "token": "eyJ…",
  "user": { …, "mustChangePassword": false } }
```

Rejects `password === currentPassword` with `400 PASSWORD_REUSED`. Increments
`tokenVersion` so every other session drops. Audit: `auth.password_changed`.

### 5.2 Developer — clients — `server/src/routes/developer.js`

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/developer/overview` | Platform tiles, signup series, plan distribution, top businesses |
| GET | `/developer/businesses` | List. Query: `search`, `status` |
| **POST** | **`/developer/businesses`** | **Phase A + B — create client and issue credentials** |
| GET | `/developer/businesses/:id` | Full detail: business, row, resolved, catalogue, users, overrides |
| PATCH | `/developer/businesses/:id` | Update *any* client — brand fields, plan, status, limits |
| DELETE | `/developer/businesses/:id` | Requires `?confirm=<slug>` |

**`POST /developer/businesses`** — the intake call

```jsonc
// request
{
  "brand": {
    "name": "Aurevia Maison",            // required, 2–80
    "slug": "aurevia-maison",            // optional → derived from name
    "legalName": "Aurevia Maison Pvt Ltd",
    "tagline": "Hand-made since 1974",
    "phone": "+91 98765 43210",          // required
    "email": "contact@aureviamaison.com",
    "website": "https://aureviamaison.com"
  },
  "address": { "line1": "12 Temple Street", "city": "Chennai",
               "district": "Chennai", "state": "Tamil Nadu",
               "country": "India", "pincode": "600001" },
  "gst": { "registered": true, "gstin": "33AAGCA1234K1ZP",
           "stateCode": "33", "defaultRate": 3 },
  "owner": {
    "name": "Srikanta Mishra",           // required
    "email": null,                       // null → generated
    "phone": "+91 98765 43210"
  },
  "planId": "plan_starter",              // null → the default starter plan
  "status": "trial",                     // trial | active
  "trialDays": 14,
  "grantFeatures": ["catalog.diamond"],  // optional extras on top of the plan
  "generateCredentials": true
}

// 201 — the ONLY time the password is ever returned
{
  "business": { "id": "biz_01J…", "name": "Aurevia Maison",
                "slug": "aurevia-maison", "status": "trial", … },
  "credentials": [
    { "userId": "AUREVIA-MAISON-OWN-01",
      "name": "Srikanta Mishra",
      "email": "owner@aurevia-maison.aurevia.io",
      "password": "Toka-Vinu-Rema-47",
      "role": "owner",
      "mustChangePassword": true,
      "loginUrl": "https://…/login" }
  ],
  "storefrontUrl": "/store/aurevia-maison"
}
```

Server-side work inside this one request, in a transaction:

1. Validate with zod; `409 SLUG_TAKEN` / `409 EMAIL_TAKEN` on collision.
2. Insert `businesses` with `onboardingComplete: false`.
3. Generate the owner credential, insert `users`, insert `credentialIssues`.
4. Seed the default rate card, invoice series and payment methods from
   `shared/site.config.js → defaults`.
5. If `status: 'trial'`, set `trialEndsAt = now + trialDays`.
6. Apply `grantFeatures` into `featureOverrides.grant`.
7. Audit `dev.business_created` with the business id and issued handle —
   **never the password**.

Response is an **array** even though only the owner is generated today; adding
staff logins later needs no shape change on the client.

**`PATCH /developer/businesses/:id`** — the "developer can change anything"
route. Every field optional; only what is sent is written.

```jsonc
{ "name": "…", "legalName": "…", "ownerName": "…", "email": "…", "phone": "…",
  "website": "…", "tagline": "…", "logoUrl": "…", "address": { … },
  "planId": "plan_pro" | null,
  "status": "active" | "trial" | "suspended" | "expired",
  "limitOverrides": { "products": 500, "users": 5 },
  "onboardingComplete": true }
```

`slug` is **not** patchable once an invoice exists (`409 SLUG_LOCKED`).
Audit `dev.business_updated` with a field-level diff.

### 5.3 Developer — logins for any client (new group)

This is the "create a new ID for any customer" surface.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/developer/businesses/:id/users` | Every login on the client |
| **POST** | **`/developer/businesses/:id/users`** | **Issue a new login for this client** |
| PATCH | `/developer/businesses/:id/users/:userId` | Change `name`, `role`, `active` |
| POST | `/developer/businesses/:id/users/:userId/reset-password` | Re-issue a temporary password |
| DELETE | `/developer/businesses/:id/users/:userId` | Remove a login (never the last owner) |
| GET | `/developer/businesses/:id/credentials` | Issue history — metadata only |

**`GET /developer/businesses/:id/users`**

```jsonc
{ "users": [
  { "id": "usr_01J…", "userId": "AUREVIA-MAISON-OWN-01",
    "name": "Srikanta Mishra", "email": "owner@aurevia-maison.aurevia.io",
    "role": "owner", "active": true,
    "mustChangePassword": true,          // still un-activated
    "lastLoginAt": null, "createdAt": "2026-08-13T…" }
] }
```

**`POST /developer/businesses/:id/users`**

```jsonc
// request
{ "name": "Priya R", "role": "staff",
  "email": null,                 // null → staff2@aurevia-maison.aurevia.io
  "password": null }             // null → generated

// 201
{ "user": { … }, "credentials": { "userId": "AUREVIA-MAISON-STF-02",
                                  "email": "staff2@…", "password": "Nera-Suvi-Doka-19",
                                  "role": "staff", "mustChangePassword": true } }
```

Enforces the plan's `users` limit → `403 LIMIT_REACHED`.
Audit `dev.login_issued`.

**`POST …/users/:userId/reset-password`**

```jsonc
// request  — omit password to have one generated
{ "password": null }

// 200
{ "credentials": { "email": "owner@…", "password": "Ropa-Miva-Teka-63",
                   "mustChangePassword": true } }
```

Sets `mustChangePassword: true` and `tokenVersion++` — every session of that
user drops immediately. Audit `dev.password_reset`.

### 5.4 Developer — features and entitlements

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/developer/features` | The catalogue: `{ features[], groups[{ group, items[] }] }` |
| POST | `/developer/businesses/:id/features/:key` | Add or remove one capability for one client |
| GET | `/developer/plans` · POST · PATCH `/:id` · DELETE `/:id` | Plans are data, edited at runtime |
| GET | `/developer/subscriptions` · POST · PATCH `/:id` | Billing cycles |
| GET | `/developer/audit` | Query: `action` |

**`POST /developer/businesses/:id/features/:key`**

```jsonc
{ "enabled": true }
// 200 → { "resolved": { "features": [...], "limits": {...} },
//         "overrides": { "grant": [...], "revoke": [...] } }
```

Semantics — the toggle writes an *override*, it does not edit the plan:

```
enabled: true   → if the plan already has it, clear it from revoke
                  else add to grant
enabled: false  → if the plan has it, add to revoke
                  else clear it from grant
```

**Entitlement resolution** — one pure function, `lib/entitlements.js`, called by
`requireFeature()` and by `/auth/me`:

```
if status is suspended | expired          → { features: [], limits: zeroed }
features = (plan.features ∪ grant) \ revoke
limits   = { ...plan.limits, ...business.limitOverrides }
```

Feature keys the client already reads:

```
theme.gold  theme.silver  theme.diamond
catalog.gold  catalog.silver  catalog.diamond
module.inventory  module.billing  module.customers  module.storefront
module.gst  module.reports
billing.custom_invoice_prefix  billing.pdf_invoice
brand.custom_branding
```

### 5.5 Owner self-service — `server/src/routes/business.js`

Phase D. All `tenant()`-scoped: the business comes from the token.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/business` | The caller's own business |
| PATCH | `/business` | Name, legal name, owner name, phone, email, website, tagline, address, `onboardingComplete` |
| PUT | `/business/gst` | Requires `module.gst` |
| PATCH | `/business/settings/billing` | `invoicePrefix` requires `billing.custom_invoice_prefix` |
| PATCH | `/business/settings/storefront` | Categories **re-filtered server-side** against `catalog.*` |

The setup wizard calls these five in order and then `PATCH /business
{ onboardingComplete: true }` — see `client/src/owner/SetupWizard.tsx:76`.

Two things the server must not trust from the client:

- `tagline` is dropped unless `brand.custom_branding` is entitled.
- `storefront.categories` is intersected with the entitled `catalog.*` set
  before it is written, whatever the body claims.

---

## 6. Error codes

The client's `ApiError` reads `payload.code`. These are load-bearing:

| Code | Status | Raised when |
| --- | --- | --- |
| `PASSWORD_CHANGE_REQUIRED` | 403 | Any route other than activation while `mustChangePassword` |
| `PASSWORD_REUSED` | 400 | New password equals the temporary one |
| `ACCOUNT_DISABLED` | 403 | `active: false` |
| `FEATURE_NOT_ENTITLED` | 403 | `requireFeature()` failed |
| `LIMIT_REACHED` | 403 | Plan limit hit (products, users, invoices) |
| `SLUG_TAKEN` / `EMAIL_TAKEN` | 409 | Uniqueness collision on create |
| `SLUG_LOCKED` | 409 | Slug change attempted after the first invoice |
| `LAST_OWNER` | 409 | Deleting or demoting the only owner |

`FEATURE_NOT_ENTITLED` and `LIMIT_REACHED` are already special-cased by
`ApiError.isEntitlement` in `client/src/lib/api.ts:25`.

---

## 7. Audit events

Written by every privileged action; surfaced at `/dev/audit`.

```
auth.login  auth.login_failed  auth.logout  auth.password_changed
dev.business_created  dev.business_updated  dev.business_deleted
dev.login_issued  dev.password_reset  dev.user_updated  dev.user_deleted
dev.feature_toggled  dev.plan_changed  dev.limits_changed
```

`detail` never carries a password or a hash.

---

## 8. Environment

```
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/aurevia
JWT_SECRET=<32+ random bytes>
MAIL_DOMAIN=aurevia.io          # generated logins: <role>@<slug>.<MAIL_DOMAIN>
CORS_ORIGINS=http://localhost:5173
UPLOAD_DIR=./server/uploads
```

---

## 9. Build order

1. `lib/db.js`, `lib/store.js` — Mongo connection, repository-shaped accessors.
2. `lib/auth.js` — hashing, JWT, `requireAuth`, `requireRole`, `requireActivated`, `tenant`.
3. `lib/entitlements.js` — the resolution function and `requireFeature`.
4. `lib/credentials.js` — `slugify`, `loginEmail`, `handle`, `generatePassword`.
5. `routes/auth.js` — including the new `change-password`.
6. `routes/developer.js` — businesses, **users/credentials**, features, plans.
7. `routes/business.js` — owner self-service.
8. `seed.js` — from `shared/site.config.js`; the demo accounts in that file must
   land with `mustChangePassword: false` or every demo login hits activation.

---

## 10. What the client already expects

The whole client half of this flow is built and building clean. Every call it
makes is in the tables above — nothing else is expected of the server.

| File | Calls | Notes |
| --- | --- | --- |
| `dev/Onboarding.tsx` | `POST /developer/businesses` | The four-step intake wizard and the reveal-once `CredentialsPanel`. Expects `credentials` as an **array** |
| `dev/ClientAccess.tsx` | `POST`/`PATCH`/`DELETE …/users`, `…/users/:userId/reset-password` | Issue a login for any client, reset, suspend, remove |
| `dev/ClientSettings.tsx` | `GET …/businesses/:id`, `POST …/features/:key`, `PATCH …/businesses/:id` | `/dev/settings` — plan, status, limits, capabilities, logins for any client |
| `dev/DevPages.tsx` | `PATCH /developer/businesses/:id` | Brand-profile tab; `slug` is rendered read-only |
| `pages/Login.tsx` | `POST /auth/login` | One door. Reads `user.role` and `user.mustChangePassword` off the response |
| `pages/Activate.tsx` | `POST /auth/change-password` | Forced first-run password replacement |
| `owner/SetupWizard.tsx` | `PATCH /business`, `PUT /business/gst`, … | The owner filling in their own data |

Three response shapes the client depends on literally:

- `POST /developer/businesses` → `{ business, credentials: [ … ] }` — an array
  even for one owner.
- `POST …/users` → `{ user, credentials: { … } }` — a single object.
- `POST …/users/:userId/reset-password` → `{ credentials: { … } }`.

`GET /developer/businesses/:id` must return
`{ business, row, resolved, catalogue, users, overrides }`, where `users[]`
carries `id, userId, name, email, role, active, mustChangePassword, lastLoginAt`
— the access panel renders its state column from `active` and
`mustChangePassword`.
