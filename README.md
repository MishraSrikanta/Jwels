# Aurevia

A premium jewellery **storefront + inventory + billing SaaS platform**, built around
three genuinely distinct brand experiences (Gold, Silver, Diamond) and a
developer-controlled entitlement system that decides what each business can see
and do.

```
Customer storefront   →  beauty · trust · product · price · purchase
Owner console         →  stock · sales · profit · billing · customers
Developer console     →  businesses · plans · features · permissions · system
```

---

## Quick start

```bash
npm install
npm run dev
```

| Surface | URL |
| --- | --- |
| Storefront | http://localhost:5173 |
| Sign in | http://localhost:5173/login |
| API | http://localhost:4000/api/health |

The database seeds itself on first run. `npm run seed` rebuilds the demo data
from scratch.

### Demo accounts

| Role | Email | Password | What it demonstrates |
| --- | --- | --- | --- |
| Owner — Enterprise | `owner@aurevia.io` | `owner123` | Gold + Silver + Diamond, every module |
| Owner — Starter | `owner@kalyani.io` | `owner123` | Gold only; GST, PDF and reports locked |
| Staff | `staff@aurevia.io` | `staff123` | Can bill, cannot change settings or prices |
| Platform developer | `dev@aurevia.io` | `developer123` | Super-admin — every business, plan and permission |

One door for everyone: sign in from the storefront's **Sign In** button with an
email and password. The account's role decides where you land — developers in
the platform console, owners and staff in the store console — and the sign-in
response already carries the user, their business and the resolved entitlements.

Sign the two owners in side by side to see the entitlement system at work: the
Starter account has no GST tab, no PDF download and no Silver or Diamond
collection — on the storefront *and* in the API.

---

## Rebranding: one file

Everything user-visible lives in **`shared/site.config.js`**, imported by both
the server and the client. Change it once and the whole product follows.

| Section | Controls |
| --- | --- |
| `platform` | Product name, tagline, description, currency, locale |
| `store` | The flagship shop: name, address, GST, billing, rates, social |
| `secondaryStore` | The second demo tenant used to show gating |
| `collections` | Labels, taglines and swatches for Gold / Silver / Diamond |
| `images` | Every photograph and video on the site |
| `copy` | Every headline, paragraph, button and empty state |
| `demoAccounts` | Seeded logins, and the quick-login buttons on `/login` |
| `plans` | Subscription tiers, prices, limits and bundled features |
| `defaults` | New-business defaults: GST rate, HSN, payment methods, rates |
| `seedCatalogue` | The demo products, customers and stock levels |

Set `demoAccounts.showOnLogin: false` before any real deployment to hide the
quick-login buttons.

### Images and video — local or remote

Every image and video field accepts either form:

| Form | Example |
| --- | --- |
| Local file | `'media/hero-gold.jpg'` → `client/public/media/hero-gold.jpg` |
| Root-relative | `'/media/hero-gold.jpg'` |
| Remote URL | `'https://cdn.example.com/necklace.jpg'` |
| Uploaded in-app | `'/uploads/<businessId>/abc.jpg'` |
| Inline | `'data:image/png;base64,…'` |

Absolute values pass through untouched, so local and remote mix freely. To move
every local asset to a CDN, set `media.basePath` — nothing else changes.

See `client/public/media/README.md` for recommended sizes. The homepage film
ships as a local `showcase.mp4`; replace it with your own footage and the
section picks it up on the next reload.

---

## The three experiences

Not three colour variations — three type systems, three radius scales, three
shadow languages and three decorative treatments, switched by a single
`data-theme` attribute on `<html>`.

| | Gold | Silver | Diamond |
| --- | --- | --- | --- |
| Register | Warm luxury | Modern minimalism | Crystal elegance |
| Display | Cormorant Garamond | Space Grotesk | Bodoni Moda |
| Script accent | Pinyon Script | Italianno | Parisienne |
| UI | Jost | Inter | Manrope |
| Corners | 2px | 14px | 4px |
| Signature | Floating gold dust | A single cool sweep | Prism refraction |

Design tokens live in `client/src/index.css`; the labels and copy live in the
shared config.

---

## Entitlements — the core idea

```
Plan features  ∪  business.featureOverrides.grant
               \  business.featureOverrides.revoke
               =  what this business can actually do
```

Plans are **data**, not code — the developer creates and edits them at runtime.
Per-business overrides sit on top, so a single customer can be given a Diamond
trial without inventing a new plan. A suspended or expired business resolves to
zero capabilities regardless of its plan.

**The UI hides what is not entitled; the API refuses it independently.** Every
business-scoped route passes through `tenant()`, which pins the business from
the *token* — never from the request body — and `requireFeature()`, which
re-resolves entitlements on every call. Hiding a button is not authorization.

Try it: in the developer console open **Kalyani Jewels → Permission matrix** and
switch on *Diamond Category*. The owner can immediately create diamond products
and the collection appears on their storefront. Switch it off and the API starts
returning `403 FEATURE_NOT_ENTITLED` on the next request.

---

## Pricing engine

Configurable end to end — no rate, slab or policy is hard-coded in a component.

```
metal value   = net weight × rate per gram (by purity)
making charge = fixed | per gram | % of metal value
gross         = metal + making + stone + hallmark + other
discount      = % of total | flat amount | % of making charges
taxable       = gross − discount
tax           = taxable × GST%   → CGST + SGST (intra-state) or IGST (inter-state)
total         = taxable + tax, rounded to the rupee (round-off carried)
```

Intra- vs inter-state is decided by comparing the seller's and customer's state
codes on the server, never by the client. Cart-level discounts are apportioned
across lines pro-rata so the per-line GST stays consistent with the footer.

The product editor previews this live as you type, using the same formula the
server uses — and the POS reads its totals from `/sales/quote`, so the number
read out at the counter is exactly the number that gets printed.

---

## Invoicing

- Gapless per-tenant numbering: `AUR-2026-27-000123`, from an in-process counter
  that cannot collide between concurrent checkouts.
- Prefix is locked once the first invoice is issued on a series.
- A4 PDF via PDFKit, with amount in words in the Indian numbering system
  (Lakh / Crore), full tax summary and per-line breakdown.
- Invoiced orders cannot be silently cancelled — they require a sales return.

---

## Architecture

```
shared/site.config.js      one file: branding, copy, imagery, plans, seed data
│
├── server/                Express (ESM)
│   ├── lib/               store · entitlements · pricing · auth · invoicePdf
│   └── routes/            auth · business · products · inventory · customers
│                          sales · invoices · reports · storefront · developer · uploads
└── client/                Vite · React · TypeScript · Tailwind · Framer Motion
    ├── store/             public storefront (three themes)
    ├── owner/             business console
    └── dev/               platform super-admin
```

Persistence is a JSON document store behind a repository-shaped API
(`server/src/lib/store.js`) with atomic writes. Everything else talks to that
interface, so moving to Postgres or Mongo means reimplementing one file rather
than rewriting the routes.

### Security

- bcrypt password hashing; JWTs carry a `tokenVersion` so a password change
  invalidates every existing session.
- Business-level data isolation pinned from the token on every scoped route.
- Server-side entitlement checks on every write path.
- Zod validation on every request body.
- Uploads: extension + MIME allow-list, magic-byte sniffing, generated random
  filenames, per-tenant folders, 25 MB cap.
- Rate limiting on the API and — tighter — on the login route.
- Audit log for every privileged action.
- Helmet, CORS allow-list, no stack traces in responses.

Before deploying: set `JWT_SECRET`, change every seeded password, and set
`demoAccounts.showOnLogin: false`.

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API + client with hot reload |
| `npm run build` | Production client build into `client/dist` |
| `npm start` | Serve API and the built client from one process on `:4000` |
| `npm run seed` | Rebuild the demo dataset from `shared/site.config.js` |
| `npm --workspace client run typecheck` | Full TypeScript check |

---

## Accessibility & performance

- `prefers-reduced-motion` is honoured throughout: reveals, parallax, the hero
  video and the showcase film all stand down.
- The showcase film only downloads once it approaches the viewport and pauses
  when scrolled away; it never loads on touch devices or under Save-Data.
- Hover-revealed product detail becomes always-visible on touch, so nothing is
  hidden behind an interaction a phone cannot perform.
- Owner and developer bundles are lazily loaded — a customer browsing the
  storefront never downloads the back office.
