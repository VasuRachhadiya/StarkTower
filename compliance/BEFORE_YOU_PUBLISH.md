# Before You Publish — Velta Tower Compliance Checklist

This checklist reflects the **actual auto-discovered codebase** as of `policyVersion: 1.0.0`.
> **Legal Review Note:** These templates are engineering baselines, not legal advice. Have qualified counsel review before commercial launch.

## Auto-Detected Feature Flags
| Flag | Value | Basis in Codebase |
| --- | --- | --- |
| `hasUserAccounts` | `false` | No login, signup, auth SDK, or user tables exist |
| `hasBackendOrDatabase` | `false` | Pure static client-side Vite + React + Three.js SPA |
| `hasAnalyticsOrAds` | `false` | Zero analytics, AdMob, GA, Meta Pixel, or external trackers |
| `hasPaymentsOrSubscriptions` | `false` | Zero payment gateways, checkout, or subscriptions |
| `hasAiFeatures` | `false` | V.E.R.A. emits static scripted HUD notifications only (zero LLM APIs) |
| `isAndroidOrPlayStore` | `false` | Web only (no `android/`, Capacitor, RN, or Flutter) |

*(Account deletion `/delete-account`, data-rights portal `/privacy-rights`, 365-day backend audit tables, age gate, Play runtime permission dialogs, AI API disclosures, and PCI subscription links are intentionally skipped because those features do not exist in this app.)*

---

## 1. Fill All `TODO_*` Values in Central Config
Update these fields in **`src/compliance/compliance.config.ts`** (or via `.env` / hosting environment variables matching `.env.example`):

- [ ] `legalEntityName` — currently `TODO_LEGAL_NAME`
- [ ] `registeredLocation` — currently `TODO_CITY_STATE_INDIA`
- [ ] `supportEmail` — currently `TODO_SUPPORT_EMAIL@example.com`
- [ ] `grievanceOfficerName` — currently `TODO_GRIEVANCE_OFFICER_NAME`
- [ ] `grievanceOfficerEmail` — currently `TODO_GRIEVANCE_EMAIL@example.com`
- [ ] `VITE_PUBLIC_BASE_URL` — set to your live HTTPS production origin (e.g., `https://veltatower.example`)

## 2. Hosting, SPA Routing & Security Headers
- [ ] Host the built `dist/` bundle over **HTTPS** with **HSTS** enabled (`Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`).
- [ ] Configure your static host (Vercel / Netlify / Cloudflare Pages / Nginx) to rewrite unknown paths to `/index.html` so direct links to `/privacy-policy`, `/terms`, `/cookies`, `/grievance`, `/accessibility`, and `/licenses` return HTTP `200`.
- [ ] Copy the production security headers from `vite.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`) into your production host config (and tighten `script-src` by removing `'unsafe-eval'` / `'unsafe-inline'` if compatible with your production build).

## 3. Wire Real Grievance Email / Backend Ticketing
- [ ] Currently `/grievance` saves a masked ticket receipt in `localStorage` (`velta_tower_grievance_tickets_v1`) with zero server transmission. Before public commercial launch, connect the form to an encrypted backend endpoint or ticket desk and sign DPAs with your email/ticketing vendor.

## 4. Intellectual Property / Brand Check (Pre-Launch)
- [ ] All third-party copyrighted names, character names, vehicle brands, and logos have been replaced with original fictional IP (`Velta Tower`, `Velta Dynamics`, `Horizon H`, `V.E.R.A.`, `Pulse Reactor`, `VTOL Interceptor`, `Exo-Suit Bay`).
- [ ] Note: Consider renaming the local folder / GitHub repository slug from `StarkTower` to `velta-tower-3d` (optional) so public repository URLs also reflect the original brand name.
- [ ] Confirm any future `.glb` assets dropped into `/public/models/` are generated from `/blender_scripts/` or carry commercial licenses.
- [ ] External Google Fonts and remote HDRI presets were removed; zero third-party network requests fire on initial load.

## 5. Tax, GST & Commercial Monetization (Only If Added Later)
- [ ] Currently free/unmonetized. If you add ads, paid assets, or subscriptions later: re-run this compliance audit, enable the relevant feature flags in `compliance.config.ts`, wire official hosted gateways (Stripe / Razorpay / Google Play Billing), add GST invoicing if applicable in India, and execute vendor DPAs.
