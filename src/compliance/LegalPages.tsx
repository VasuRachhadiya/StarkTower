import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Shield } from 'lucide-react';
import { COMPLIANCE_CONFIG } from './compliance.config';
import { useConsentStore } from './consentStore';
import { LEGAL_ROUTES, navigateTo, type LegalRoutePath } from './legalRoutes';
import { OPEN_SOURCE_LICENSES } from './licenses';
import { maskEmail, scrubPii } from './piiScrubber';

const GRIEVANCE_KEY = 'velta_tower_grievance_tickets_v1';

interface TicketRecord {
  id: string;
  submittedAtUtc: string;
  category: string;
  maskedEmail: string;
  summary: string;
}

function loadTickets(): TicketRecord[] {
  try {
    const raw = window.localStorage.getItem(GRIEVANCE_KEY);
    return raw ? (JSON.parse(raw) as TicketRecord[]) : [];
  } catch {
    return [];
  }
}

const GrievanceForm: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('privacy');
  const [message, setMessage] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState<TicketRecord | null>(null);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please complete your name, email, and grievance description.');
      return;
    }
    setError('');
    const dateStamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const code = Math.random().toString(36).slice(2, 6).toUpperCase();
    const ticket: TicketRecord = {
      id: `VLT-${dateStamp}-${code}`,
      submittedAtUtc: new Date().toISOString(),
      category,
      maskedEmail: maskEmail(email),
      summary: scrubPii(message.trim()).slice(0, 240),
    };
    try {
      const prev = loadTickets();
      window.localStorage.setItem(GRIEVANCE_KEY, JSON.stringify([ticket, ...prev].slice(0, 10)));
    } catch {
      // Ignore storage restrictions
    }
    setSubmittedTicket(ticket);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-slate-900/80 border border-cyan-500/30 p-4 text-sm space-y-1">
        <p>
          <strong>Grievance Officer:</strong> {COMPLIANCE_CONFIG.grievanceOfficerName}
        </p>
        <p>
          <strong>Email:</strong>{' '}
          <a
            href={`mailto:${COMPLIANCE_CONFIG.grievanceOfficerEmail}`}
            className="text-cyan-300 underline hover:text-cyan-100"
          >
            {COMPLIANCE_CONFIG.grievanceOfficerEmail}
          </a>
        </p>
        <p>
          <strong>Entity &amp; Location:</strong> {COMPLIANCE_CONFIG.legalEntityName} —{' '}
          {COMPLIANCE_CONFIG.registeredLocation}
        </p>
        <p className="text-slate-300 pt-1">
          Response SLAs: Acknowledgment within <strong>{COMPLIANCE_CONFIG.sla.grievanceAckHours} hours</strong> •
          Consumer grievance resolution within <strong>{COMPLIANCE_CONFIG.sla.consumerResolutionDays} days</strong> •
          DPDP Act grievance maximum <strong>{COMPLIANCE_CONFIG.sla.dpdpMaxDays} days</strong>.
        </p>
      </div>

      {submittedTicket && (
        <div
          role="status"
          className="rounded-lg bg-emerald-950/70 border border-emerald-400/50 p-4 text-sm text-emerald-100 flex items-start gap-2.5"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">Ticket Logged: {submittedTicket.id}</p>
            <p className="text-xs text-emerald-200 mt-1">
              Recorded locally in this pre-publish build ({submittedTicket.submittedAtUtc}, contact:{' '}
              {submittedTicket.maskedEmail}). No external email server is attached until production deployment. Keep
              your Ticket ID for follow-up via {COMPLIANCE_CONFIG.grievanceOfficerEmail}.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3 max-w-xl" noValidate>
        {error && (
          <p role="alert" className="text-sm text-red-200 bg-red-950/60 border border-red-500/40 rounded p-2.5">
            {error}
          </p>
        )}
        <div>
          <label htmlFor="grv-name" className="block text-sm font-medium text-cyan-100 mb-1">
            Full Name
          </label>
          <input
            id="grv-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full rounded-lg bg-slate-900 border border-cyan-500/40 px-3 py-2 text-sm text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="grv-email" className="block text-sm font-medium text-cyan-100 mb-1">
            Contact Email
          </label>
          <input
            id="grv-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-lg bg-slate-900 border border-cyan-500/40 px-3 py-2 text-sm text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="grv-category" className="block text-sm font-medium text-cyan-100 mb-1">
            Issue Category
          </label>
          <select
            id="grv-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-lg bg-slate-900 border border-cyan-500/40 px-3 py-2 text-sm text-slate-100"
          >
            <option value="privacy">Privacy / Data Protection (DPDP / GDPR / CCPA)</option>
            <option value="copyright">Copyright / IP / Takedown Request</option>
            <option value="accessibility">Accessibility (WCAG 2.1 AA)</option>
            <option value="security">Security Vulnerability Report</option>
            <option value="other">Other Grievance</option>
          </select>
        </div>
        <div>
          <label htmlFor="grv-msg" className="block text-sm font-medium text-cyan-100 mb-1">
            Description
          </label>
          <textarea
            id="grv-msg"
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            required
            className="w-full rounded-lg bg-slate-900 border border-cyan-500/40 px-3 py-2 text-sm text-slate-100"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm cursor-pointer"
        >
          Submit Grievance Ticket
        </button>
      </form>
    </div>
  );
};

export const LegalPageView: React.FC<{ route: LegalRoutePath }> = ({ route }) => {
  const setSettingsOpen = useConsentStore((s) => s.setSettingsOpen);

  return (
    <div className="min-h-screen w-full bg-[#020617] text-slate-100 flex flex-col">
      <header className="border-b border-cyan-500/25 bg-slate-950/90 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigateTo('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-200 text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to 3D Tower
            </button>
            <div className="flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-cyan-300" aria-hidden="true" />
              <span className="font-display text-sm tracking-wider text-cyan-200">
                {COMPLIANCE_CONFIG.appName}
              </span>
            </div>
          </div>

          <nav aria-label="Legal documentation navigation" className="flex flex-wrap gap-2 text-xs">
            {LEGAL_ROUTES.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => navigateTo(item.path)}
                className={`px-2.5 py-1 rounded cursor-pointer border ${
                  route === item.path
                    ? 'bg-cyan-500/25 border-cyan-300/70 text-white'
                    : 'bg-slate-900 border-transparent text-slate-300 hover:border-cyan-500/30 hover:text-cyan-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6 text-sm leading-relaxed">
        {route === '/privacy-policy' && (
          <article className="space-y-5">
            <h1 className="font-display text-2xl text-cyan-200">Privacy Policy</h1>
            <p className="text-slate-300">
              Policy Version <strong>{COMPLIANCE_CONFIG.policyVersion}</strong> • Effective Date:{' '}
              <strong>{COMPLIANCE_CONFIG.effectiveDate}</strong> • Operator:{' '}
              <strong>{COMPLIANCE_CONFIG.legalEntityName}</strong> ({COMPLIANCE_CONFIG.registeredLocation})
            </p>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">1. Summary (India DPDP, EU GDPR &amp; US CCPA/CPRA)</h2>
              <p>
                {COMPLIANCE_CONFIG.appName} is a static, client-side interactive 3D web application. We do{' '}
                <strong>not</strong> operate user accounts, backend databases, payment gateways, advertising SDKs,
                analytics trackers, or external LLM/AI APIs. All external font CDNs and remote HDRI requests were removed
                so your IP address is not transmitted to third-party CDNs when loading the scene.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">2. Actual Browser Storage &amp; Data Inventory</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse border border-cyan-500/30 text-xs">
                  <thead className="bg-slate-900 text-cyan-200">
                    <tr>
                      <th className="p-2 border border-cyan-500/20">Key / Probe</th>
                      <th className="p-2 border border-cyan-500/20">Type</th>
                      <th className="p-2 border border-cyan-500/20">Purpose</th>
                      <th className="p-2 border border-cyan-500/20">Retention</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMPLIANCE_CONFIG.storageInventory.map((item) => (
                      <tr key={item.key} className="bg-slate-950/60">
                        <td className="p-2 border border-cyan-500/20 font-mono text-cyan-300">{item.key}</td>
                        <td className="p-2 border border-cyan-500/20">{item.storageType}</td>
                        <td className="p-2 border border-cyan-500/20">{item.purpose}</td>
                        <td className="p-2 border border-cyan-500/20">{item.retention}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">3. No AI Data Sharing &amp; Scripted UI Notice</h2>
              <p>
                The in-scene status assistant (<strong>V.E.R.A.</strong>) displays pre-written static notifications
                inside your browser only. No user prompt or personal data is sent to any external AI provider.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">4. Children&apos;s Privacy</h2>
              <p>
                This architectural viewer collects no personal information or accounts from any user, including minors
                under 13 (COPPA), 16 (GDPR), or 18 (India DPDP Act). Please avoid entering personal data into the local
                grievance form if you are a minor without guardian supervision.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">5. Your Rights &amp; Grievance Redressal</h2>
              <p>
                Under India&apos;s DPDP Act 2023 / Rules 2025, EU GDPR, and US CCPA/CPRA, you may withdraw consent at
                any time, honor browser Global Privacy Control (GPC) opt-out signals, clear local browser data, or file
                a grievance with <strong>{COMPLIANCE_CONFIG.grievanceOfficerName}</strong> (
                <a href={`mailto:${COMPLIANCE_CONFIG.grievanceOfficerEmail}`} className="text-cyan-300 underline">
                  {COMPLIANCE_CONFIG.grievanceOfficerEmail}
                </a>
                ). In India, you also have the right to lodge a complaint with the{' '}
                <strong>Data Protection Board of India</strong> after exhausting internal grievance redressal.
              </p>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="mt-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-100 text-xs font-semibold cursor-pointer"
              >
                Open Your Privacy Choices
              </button>
            </section>
          </article>
        )}

        {route === '/terms' && (
          <article className="space-y-5">
            <h1 className="font-display text-2xl text-cyan-200">Terms of Service &amp; IP Notice</h1>
            <p className="text-slate-300">
              Effective Date: <strong>{COMPLIANCE_CONFIG.effectiveDate}</strong> • Provider:{' '}
              <strong>{COMPLIANCE_CONFIG.legalEntityName}</strong>
            </p>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">1. Original Fictional Concept &amp; Non-Affiliation</h2>
              <p>
                {COMPLIANCE_CONFIG.appName}, Velta Dynamics, Horizon Spire, V.E.R.A., and all procedural 3D models,
                scripts, textures, character names, and room layouts in this application are{' '}
                <strong>original fictional works</strong> created independently. This project is{' '}
                <strong>not affiliated with, endorsed by, or licensed from</strong> any motion-picture studio, comic
                publisher, automobile brand, or landmark owner.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">2. Acceptable Use</h2>
              <p>
                You may explore the 3D application for personal, educational, and portfolio evaluation purposes. Do not
                attempt to exploit, disrupt, scrape, or redistribute the app in violation of applicable laws.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">3. Copyright / DMCA Takedown Notice</h2>
              <p>
                If you believe any content in this project infringes a copyright or trademark you own, notify our
                designated contact at{' '}
                <a href={`mailto:${COMPLIANCE_CONFIG.grievanceOfficerEmail}`} className="text-cyan-300 underline">
                  {COMPLIANCE_CONFIG.grievanceOfficerEmail}
                </a>{' '}
                or submit a ticket via the{' '}
                <button
                  type="button"
                  onClick={() => navigateTo('/grievance')}
                  className="text-cyan-300 underline cursor-pointer"
                >
                  Grievance Portal
                </button>{' '}
                identifying the work and location. Verified claims will be removed or replaced promptly.
              </p>
            </section>
            <section className="space-y-2">
              <h2 className="text-lg font-semibold text-cyan-100">4. Limitation of Liability &amp; Governing Law</h2>
              <p>
                The application is provided &ldquo;as is&rdquo; without warranties of merchantability or fitness for a
                particular purpose. These terms are governed by the laws applicable in{' '}
                <strong>{COMPLIANCE_CONFIG.registeredLocation}</strong>.
              </p>
            </section>
          </article>
        )}

        {route === '/cookies' && (
          <article className="space-y-5">
            <h1 className="font-display text-2xl text-cyan-200">Cookies &amp; Local Storage Notice</h1>
            <p>
              <strong>Cookies set by {COMPLIANCE_CONFIG.appName}: 0 (None).</strong> No advertising pixels, session
              cookies, or third-party tracking scripts are loaded.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border border-cyan-500/30 text-xs">
                <thead className="bg-slate-900 text-cyan-200">
                  <tr>
                    <th className="p-2 border border-cyan-500/20">Identifier</th>
                    <th className="p-2 border border-cyan-500/20">Mechanism</th>
                    <th className="p-2 border border-cyan-500/20">Category</th>
                    <th className="p-2 border border-cyan-500/20">Third-Party</th>
                    <th className="p-2 border border-cyan-500/20">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPLIANCE_CONFIG.storageInventory.map((item) => (
                    <tr key={item.key} className="bg-slate-950/60">
                      <td className="p-2 border border-cyan-500/20 font-mono text-cyan-300">{item.key}</td>
                      <td className="p-2 border border-cyan-500/20">{item.storageType}</td>
                      <td className="p-2 border border-cyan-500/20 capitalize">{item.category}</td>
                      <td className="p-2 border border-cyan-500/20">{item.thirdParty ? 'Yes' : 'No'}</td>
                      <td className="p-2 border border-cyan-500/20">{item.purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-100 text-xs font-semibold cursor-pointer"
            >
              Manage Consent Settings
            </button>
          </article>
        )}

        {route === '/grievance' && (
          <article className="space-y-5">
            <h1 className="font-display text-2xl text-cyan-200">Grievance Redressal Portal</h1>
            <p className="text-slate-300">
              Submit privacy, accessibility, security, or copyright concerns directly. Generated tickets follow our
              documented SLA windows.
            </p>
            <GrievanceForm />
          </article>
        )}

        {route === '/accessibility' && (
          <article className="space-y-5">
            <h1 className="font-display text-2xl text-cyan-200">Accessibility Statement (WCAG 2.1 AA)</h1>
            <p>
              {COMPLIANCE_CONFIG.appName} strives to conform to <strong>WCAG 2.1 Level AA</strong>, US ADA, and EU EAA
              guidelines where applicable to interactive WebGL content:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-slate-200">
              <li>Semantic HTML landmarks (<code>&lt;header&gt;</code>, <code>&lt;main&gt;</code>, <code>&lt;nav&gt;</code>, <code>&lt;footer&gt;</code>) and <code>&lt;html lang=&quot;en&quot;&gt;</code>.</li>
              <li>Visible <code>:focus-visible</code> keyboard outlines and explicit <code>aria-label</code> attributes on icon-only controls.</li>
              <li>Every interactive 3D room door is also accessible via labeled HTML buttons in the Floor Directory panel for non-pointer navigation.</li>
              <li>Keyboard camera movement supported via <code>WASD</code> / Arrow keys and <code>Q</code> / <code>E</code> vertical shift.</li>
            </ul>
            <p>
              Encounter an accessibility barrier? Contact{' '}
              <a href={`mailto:${COMPLIANCE_CONFIG.supportEmail}`} className="text-cyan-300 underline">
                {COMPLIANCE_CONFIG.supportEmail}
              </a>
              .
            </p>
          </article>
        )}

        {route === '/licenses' && (
          <article className="space-y-5">
            <h1 className="font-display text-2xl text-cyan-200">Open-Source Licenses &amp; IP Attribution</h1>
            <p>
              All 3D geometry, procedural canvas textures, and Blender generator scripts in this repository are original
              code authored for {COMPLIANCE_CONFIG.appName}. Below are the verified open-source packages installed in{' '}
              <code>package.json</code>:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse border border-cyan-500/30 text-xs">
                <thead className="bg-slate-900 text-cyan-200">
                  <tr>
                    <th className="p-2 border border-cyan-500/20">Package</th>
                    <th className="p-2 border border-cyan-500/20">Version</th>
                    <th className="p-2 border border-cyan-500/20">License</th>
                    <th className="p-2 border border-cyan-500/20">Scope</th>
                  </tr>
                </thead>
                <tbody>
                  {OPEN_SOURCE_LICENSES.map((pkg) => (
                    <tr key={pkg.name} className="bg-slate-950/60">
                      <td className="p-2 border border-cyan-500/20 font-mono text-cyan-300">{pkg.name}</td>
                      <td className="p-2 border border-cyan-500/20">{pkg.version}</td>
                      <td className="p-2 border border-cyan-500/20">{pkg.license}</td>
                      <td className="p-2 border border-cyan-500/20 capitalize">{pkg.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        )}
      </main>

      <footer className="border-t border-cyan-500/20 bg-slate-950/90 py-3 px-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} {COMPLIANCE_CONFIG.legalEntityName} • {COMPLIANCE_CONFIG.appName} • Policy v
        {COMPLIANCE_CONFIG.policyVersion}
      </footer>
    </div>
  );
};
