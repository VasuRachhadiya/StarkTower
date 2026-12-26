import React, { useState } from 'react';
import { ShieldCheck, SlidersHorizontal, X } from 'lucide-react';
import { COMPLIANCE_CONFIG } from './compliance.config';
import { useConsentStore } from './consentStore';
import { navigateTo } from './legalRoutes';

/**
 * Symmetrical Privacy & Consent Notice (India DPDP Act 2023 / Rules 2025, EU GDPR/ePrivacy, US CCPA/CPRA).
 * - Equal size, contrast & visual weight for Accept All, Reject Non-Essential, and Customize.
 * - Optional toggles default to OFF (opt-in only).
 * - Auto-honors navigator.globalPrivacyControl (GPC).
 */
export const ConsentBanner: React.FC = () => {
  const record = useConsentStore((s) => s.record);
  const gpcDetected = useConsentStore((s) => s.gpcDetected);
  const acceptAll = useConsentStore((s) => s.acceptAll);
  const rejectNonEssential = useConsentStore((s) => s.rejectNonEssential);
  const setSettingsOpen = useConsentStore((s) => s.setSettingsOpen);

  if (record) return null;

  return (
    <section
      role="dialog"
      aria-modal="false"
      aria-label="Privacy and consent notice"
      className="fixed inset-x-3 bottom-14 z-50 max-w-2xl mx-auto vera-glass rounded-xl p-4 text-xs text-slate-100 shadow-2xl"
    >
      <div className="flex items-start gap-2.5">
        <ShieldCheck className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-2 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xs tracking-wider text-cyan-200 uppercase">
              Your Privacy Choices — {COMPLIANCE_CONFIG.appName}
            </h2>
            <span className="text-[11px] text-slate-300">Policy v{COMPLIANCE_CONFIG.policyVersion}</span>
          </div>

          <p className="text-slate-200 leading-relaxed">
            {COMPLIANCE_CONFIG.appName} currently sets <strong>zero cookies</strong>, loads{' '}
            <strong>zero third-party analytics, ads, or external font CDNs</strong>, and runs purely in your browser.
            We only use essential <code>localStorage</code> to save your privacy preferences (and local grievance
            tickets if submitted). Optional future diagnostics and personalization remain <strong>OFF</strong> unless
            you opt in.
          </p>

          {gpcDetected && (
            <p className="text-[11px] text-emerald-200 bg-emerald-950/60 border border-emerald-500/40 rounded px-2.5 py-1">
              Global Privacy Control (GPC) signal detected — non-essential tracking and sharing are automatically opted out.
            </p>
          )}

          <div className="flex flex-wrap gap-3 text-[11px] text-cyan-300">
            <button
              type="button"
              onClick={() => navigateTo('/privacy-policy')}
              className="underline hover:text-cyan-100 cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/cookies')}
              className="underline hover:text-cyan-100 cursor-pointer"
            >
              Cookies &amp; Storage
            </button>
            <button
              type="button"
              onClick={() => navigateTo('/grievance')}
              className="underline hover:text-cyan-100 cursor-pointer"
            >
              Grievance Redressal
            </button>
          </div>

          {/* Symmetrical equal-size, equal-contrast buttons (zero dark patterns!) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              onClick={() => rejectNonEssential('banner')}
              className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-50 font-semibold text-xs cursor-pointer"
            >
              Reject Non-Essential
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-50 font-semibold text-xs cursor-pointer inline-flex items-center justify-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Customize
            </button>
            <button
              type="button"
              onClick={() => acceptAll('banner')}
              className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-50 font-semibold text-xs cursor-pointer"
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export const PrivacySettingsModal: React.FC = () => {
  const settingsOpen = useConsentStore((s) => s.settingsOpen);
  const record = useConsentStore((s) => s.record);
  const gpcDetected = useConsentStore((s) => s.gpcDetected);
  const setSettingsOpen = useConsentStore((s) => s.setSettingsOpen);
  const saveCustom = useConsentStore((s) => s.saveCustom);
  const acceptAll = useConsentStore((s) => s.acceptAll);
  const rejectNonEssential = useConsentStore((s) => s.rejectNonEssential);

  const [optionalDiagnostics, setOptionalDiagnostics] = useState(
    Boolean(record?.preferences.optionalDiagnostics),
  );
  const [optionalPersonalization, setOptionalPersonalization] = useState(
    Boolean(record?.preferences.optionalPersonalization),
  );

  if (!settingsOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-settings-title"
    >
      <div className="vera-glass rounded-xl max-w-lg w-full p-5 text-slate-100 space-y-4 max-h-[90vh] legal-scroll">
        <div className="flex items-center justify-between border-b border-cyan-400/25 pb-3">
          <h2 id="privacy-settings-title" className="font-display text-sm tracking-wider text-cyan-200 uppercase">
            Privacy &amp; Consent Settings
          </h2>
          <button
            type="button"
            onClick={() => setSettingsOpen(false)}
            aria-label="Close privacy settings"
            className="p-1.5 rounded hover:bg-cyan-500/20 text-cyan-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-200 leading-relaxed">
          Manage your itemized consent preferences for {COMPLIANCE_CONFIG.appName} (Policy v
          {COMPLIANCE_CONFIG.policyVersion}, effective {COMPLIANCE_CONFIG.effectiveDate}). Withdrawing consent takes
          effect immediately.
        </p>

        {gpcDetected && (
          <div className="text-xs text-emerald-200 bg-emerald-950/60 border border-emerald-500/40 rounded-lg px-3 py-2">
            Global Privacy Control (GPC) is enabled in your browser. Non-essential tracking defaults to OFF.
          </div>
        )}

        <div className="space-y-2.5 text-xs">
          <div className="rounded-lg bg-slate-950/70 border border-cyan-500/25 p-3 flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-cyan-100">Essential Browser Storage (Required)</div>
              <p className="text-slate-300 mt-0.5">
                Stores consent preferences and local grievance ticket IDs. Zero tracking or profiling.
              </p>
            </div>
            <span className="px-2 py-0.5 rounded bg-cyan-900/60 text-cyan-200 border border-cyan-500/40 text-[11px] shrink-0">
              Always On
            </span>
          </div>

          <label className="rounded-lg bg-slate-950/70 border border-cyan-500/25 p-3 flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-semibold text-slate-100 block">Optional Diagnostics (Inactive)</span>
              <span className="text-slate-300 mt-0.5 block">
                Reserved gate for future opt-in error/performance telemetry. Currently no telemetry SDK is installed.
              </span>
            </div>
            <input
              type="checkbox"
              checked={optionalDiagnostics}
              onChange={(e) => setOptionalDiagnostics(e.target.checked)}
              className="mt-1 w-4 h-4 accent-cyan-400 cursor-pointer shrink-0"
            />
          </label>

          <label className="rounded-lg bg-slate-950/70 border border-cyan-500/25 p-3 flex items-start justify-between gap-3 cursor-pointer">
            <div>
              <span className="font-semibold text-slate-100 block">Optional Personalization (Inactive)</span>
              <span className="text-slate-300 mt-0.5 block">
                Reserved gate for future optional layout/scene persistence. No profiling or ads exist in this app.
              </span>
            </div>
            <input
              type="checkbox"
              checked={optionalPersonalization}
              onChange={(e) => setOptionalPersonalization(e.target.checked)}
              className="mt-1 w-4 h-4 accent-cyan-400 cursor-pointer shrink-0"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-cyan-500/20 text-xs">
          <button
            type="button"
            onClick={() => rejectNonEssential('settings')}
            className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-50 font-semibold cursor-pointer"
          >
            Reject Non-Essential
          </button>
          <button
            type="button"
            onClick={() => saveCustom({ optionalDiagnostics, optionalPersonalization }, 'settings')}
            className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-50 font-semibold cursor-pointer"
          >
            Save Preferences
          </button>
          <button
            type="button"
            onClick={() => acceptAll('settings')}
            className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/50 text-cyan-50 font-semibold cursor-pointer"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
};
