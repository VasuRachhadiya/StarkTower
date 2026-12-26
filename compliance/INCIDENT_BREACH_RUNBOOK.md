# Incident & Data Breach Response Runbook — Velta Tower

Applies to **India CERT-In Directions (6-hour window)**, **India DPDP Act 2023 / Rules 2025 (72-hour Board/User window)**, and **EU GDPR Art. 33–34 (72-hour supervisory authority window)**.

> **Current Risk Profile:** Velta Tower is currently a static, zero-backend, zero-account, zero-analytics client-side web app. The primary realistic incidents today are: (1) static host / CDN compromise, (2) malicious supply-chain dependency update, or (3) future grievance backend exposure once wired.

## Phase 1 — Containment (Minutes 0–60)
1. **Verify & Triage:** Confirm whether production files (`dist/`), DNS, GitHub repository, or hosting credentials were modified or exposed.
2. **Isolate:** Revoke compromised hosting tokens, rotate GitHub/CI credentials, roll back hosting to the last clean signed commit, or take affected routes offline.
3. **Preserve Evidence:** Export hosting/CDN access logs, deployment audit logs, and affected file checksums without destroying raw records.

## Phase 2 — India CERT-In Reporting (Within **6 Hours** of Noticing)
For covered cybersecurity incidents (unauthorized access, supply-chain compromise, defacement, data leak, malicious code injection):
- Notify **CERT-In** (`incident@cert-in.org.in` / official CERT-In reporting portal) with:
  - Entity name (`legalEntityName` from `compliance.config.ts`) & contact details
  - Incident detection timestamp (UTC & IST)
  - Affected systems/URLs and suspected attack vector
  - Immediate containment actions taken
- Maintain ICT logs securely for the mandated retention window (minimum 180 days rolling in India for applicable entities; 365 days recommended once a backend is added).

## Phase 3 — DPDP Board & EU GDPR Notification (Within **72 Hours**)
If personal data was compromised (e.g., after connecting a backend or ticketing database):
1. File notification with the **Data Protection Board of India** (DPDP Rules) containing nature of breach, likely consequences, affected count, and mitigation steps.
2. If EU/EEA data subjects are affected, notify the relevant **EU Supervisory Authority** within 72 hours (GDPR Art. 33).
3. Notify affected individuals without undue delay where high risk applies (GDPR Art. 34 / DPDP intimation).

## Phase 4 — Post-Incident Review
- Audit dependencies (`npm audit`), regenerate clean builds, update `security_audit_logs` (if backend enabled), document root cause & corrective actions, and confirm Grievance Officer email monitoring (`grievanceOfficerEmail`).

---

## User Notification Email Template (Use Only If Personal Data Was Exposed)
```text
Subject: Security Notice regarding [App Name] — Action Recommended

Hello,

On [DATE/TIME UTC], we detected a security incident affecting [DESCRIPTION OF AFFECTED SYSTEM] for Velta Tower ([LEGAL_ENTITY_NAME]).

What happened:
[Brief factual summary.]

What data was affected:
[Exact fields affected — or confirm passwords/payment details were NOT affected.]

What we have done:
[Containment, credential rotation, patch deployment.]

What you should do:
[Specific recommended user steps.]

For questions or grievances, contact our Grievance Officer:
[GRIEVANCE_OFFICER_NAME] — [GRIEVANCE_OFFICER_EMAIL]
Reference ID: [INCIDENT_ID]
```
