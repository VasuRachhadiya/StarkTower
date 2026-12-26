/**
 * Central Compliance & Legal Configuration (SINGLE SOURCE OF TRUTH)
 *
 * NOTE: All legal templates in this directory are structured engineering baselines
 * aligned with India DPDP Act 2023 / Rules 2025, EU GDPR/ePrivacy, US CCPA/CPRA,
 * India Consumer Protection (E-Commerce / Dark Patterns) Rules, and WCAG 2.1 AA.
 * Have a qualified legal counsel review before commercial launch.
 *
 * Never hardcode placeholder emails, entity names, or URLs in individual pages.
 */

export interface ComplianceFeatures {
  hasUserAccounts: boolean;
  hasBackendOrDatabase: boolean;
  hasAnalyticsOrAds: boolean;
  hasPaymentsOrSubscriptions: boolean;
  hasAiFeatures: boolean;
  isAndroidOrPlayStore: boolean;
}

export interface StorageInventoryItem {
  key: string;
  storageType: 'localStorage' | 'cookie' | 'sessionStorage' | 'network';
  category: 'essential' | 'preferences' | 'analytics';
  purpose: string;
  retention: string;
  thirdParty: boolean;
}

function resolvePublicBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_PUBLIC_BASE_URL as string | undefined)?.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'http://localhost';
}

export const COMPLIANCE_CONFIG = {
  appName: 'Stark Tower',
  packageName: 'stark-tower',
  platform: 'Web (Static Client-Side React + Three.js SPA)',
  legalEntityName: (import.meta.env.VITE_LEGAL_ENTITY_NAME as string | undefined) || 'TODO_LEGAL_NAME',
  registeredLocation:
    (import.meta.env.VITE_REGISTERED_LOCATION as string | undefined) || 'TODO_CITY_STATE_INDIA',
  supportEmail: (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined) || 'TODO_SUPPORT_EMAIL@example.com',
  grievanceOfficerName:
    (import.meta.env.VITE_GRIEVANCE_OFFICER_NAME as string | undefined) || 'TODO_GRIEVANCE_OFFICER_NAME',
  grievanceOfficerEmail:
    (import.meta.env.VITE_GRIEVANCE_OFFICER_EMAIL as string | undefined) || 'TODO_GRIEVANCE_EMAIL@example.com',
  publicBaseUrl: resolvePublicBaseUrl(),
  policyVersion: '1.0.0',
  effectiveDate: new Date().toISOString().slice(0, 10),

  // Strict auto-discovered feature flags based on actual installed code & dependencies
  features: {
    hasUserAccounts: false,
    hasBackendOrDatabase: false,
    hasAnalyticsOrAds: false,
    hasPaymentsOrSubscriptions: false,
    hasAiFeatures: false, // J.A.R.V.I.S. displays static scripted HUD alerts only — zero LLM API calls
    isAndroidOrPlayStore: false,
  } satisfies ComplianceFeatures,

  // Real data & browser storage inventory detected across the codebase
  storageInventory: [
    {
      key: 'velta_tower_consent_v1',
      storageType: 'localStorage',
      category: 'essential',
      purpose: 'Stores your privacy consent choices, policy version, timestamp, and Global Privacy Control (GPC) status.',
      retention: 'Until cleared by user or browser storage reset',
      thirdParty: false,
    },
    {
      key: 'velta_tower_grievance_tickets_v1',
      storageType: 'localStorage',
      category: 'essential',
      purpose:
        'Temporarily stores grievance ticket metadata submitted via /grievance in pre-publish client-only mode (no server transmission).',
      retention: 'Until cleared by user; replace with encrypted backend ticketing before launch',
      thirdParty: false,
    },
    {
      key: '/models/*.glb (HEAD probe)',
      storageType: 'network',
      category: 'essential',
      purpose: 'Same-origin asset probe checking whether optional locally exported Blender .glb models exist in /public/models/.',
      retention: 'Not stored (no cookies, no third-party transmission)',
      thirdParty: false,
    },
  ] satisfies StorageInventoryItem[],

  // Response SLAs (India IT/DPDP Rules + Consumer Protection + GDPR)
  sla: {
    grievanceAckHours: 48,
    consumerResolutionDays: 30,
    gdprRequestDays: 30,
    dpdpMaxDays: 90,
  },
} as const;

export function buildComplianceUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${COMPLIANCE_CONFIG.publicBaseUrl}${normalized}`;
}
