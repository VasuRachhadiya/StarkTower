import { create } from 'zustand';
import { COMPLIANCE_CONFIG } from './compliance.config';

export const CONSENT_STORAGE_KEY = 'velta_tower_consent_v1';

export interface ConsentPreferences {
  essential: true; // Always required to store privacy preferences and render app
  optionalDiagnostics: boolean; // Defaults OFF — future optional analytics/telemetry blocked until opt-in
  optionalPersonalization: boolean; // Defaults OFF — future optional preference syncing blocked until opt-in
}

export interface ConsentRecord {
  policyVersion: string;
  decidedAtUtc: string;
  source: 'banner' | 'settings' | 'gpc_auto';
  gpcDetected: boolean;
  preferences: ConsentPreferences;
}

function detectGpc(): boolean {
  if (typeof navigator === 'undefined') return false;
  return Boolean((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl);
}

function loadStoredRecord(): ConsentRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ConsentRecord;
    if (parsed.policyVersion !== COMPLIANCE_CONFIG.policyVersion) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveRecord(record: ConsentRecord): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Storage unavailable (private browsing quota exceeded)
  }
}

interface ConsentState {
  record: ConsentRecord | null;
  gpcDetected: boolean;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  acceptAll: (source?: 'banner' | 'settings') => void;
  rejectNonEssential: (source?: 'banner' | 'settings') => void;
  saveCustom: (prefs: Omit<ConsentPreferences, 'essential'>, source?: 'banner' | 'settings') => void;
  withdrawConsent: () => void;
  canUseCategory: (category: 'essential' | 'optionalDiagnostics' | 'optionalPersonalization') => boolean;
}

const initialGpc = detectGpc();
const initialStored = loadStoredRecord();

// CCPA Global Privacy Control: automatically opt out of non-essential tracking when GPC is enabled
const effectiveInitial: ConsentRecord | null =
  initialGpc && (!initialStored || initialStored.preferences.optionalDiagnostics || initialStored.preferences.optionalPersonalization)
    ? {
        policyVersion: COMPLIANCE_CONFIG.policyVersion,
        decidedAtUtc: new Date().toISOString(),
        source: 'gpc_auto',
        gpcDetected: true,
        preferences: {
          essential: true,
          optionalDiagnostics: false,
          optionalPersonalization: false,
        },
      }
    : initialStored;

if (effectiveInitial && initialGpc && effectiveInitial !== initialStored) {
  saveRecord(effectiveInitial);
}

export const useConsentStore = create<ConsentState>((set, get) => ({
  record: effectiveInitial,
  gpcDetected: initialGpc,
  settingsOpen: false,

  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),

  acceptAll: (source = 'banner') => {
    const gpc = detectGpc();
    const record: ConsentRecord = {
      policyVersion: COMPLIANCE_CONFIG.policyVersion,
      decidedAtUtc: new Date().toISOString(),
      source,
      gpcDetected: gpc,
      preferences: {
        essential: true,
        // Respect browser GPC even if user clicks quickly unless changed explicitly in settings
        optionalDiagnostics: !gpc || source === 'settings',
        optionalPersonalization: !gpc || source === 'settings',
      },
    };
    saveRecord(record);
    set({ record, settingsOpen: false, gpcDetected: gpc });
  },

  rejectNonEssential: (source = 'banner') => {
    const record: ConsentRecord = {
      policyVersion: COMPLIANCE_CONFIG.policyVersion,
      decidedAtUtc: new Date().toISOString(),
      source,
      gpcDetected: detectGpc(),
      preferences: {
        essential: true,
        optionalDiagnostics: false,
        optionalPersonalization: false,
      },
    };
    saveRecord(record);
    set({ record, settingsOpen: false });
  },

  saveCustom: (prefs, source = 'settings') => {
    const record: ConsentRecord = {
      policyVersion: COMPLIANCE_CONFIG.policyVersion,
      decidedAtUtc: new Date().toISOString(),
      source,
      gpcDetected: detectGpc(),
      preferences: {
        essential: true,
        optionalDiagnostics: Boolean(prefs.optionalDiagnostics),
        optionalPersonalization: Boolean(prefs.optionalPersonalization),
      },
    };
    saveRecord(record);
    set({ record, settingsOpen: false });
  },

  withdrawConsent: () => {
    get().rejectNonEssential('settings');
  },

  canUseCategory: (category) => {
    if (category === 'essential') return true;
    const rec = get().record;
    if (!rec) return false; // Block all non-essential categories until explicit opt-in
    return Boolean(rec.preferences[category]);
  },
}));
