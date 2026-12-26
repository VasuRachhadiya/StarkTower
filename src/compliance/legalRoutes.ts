export type LegalRoutePath =
  | '/privacy-policy'
  | '/terms'
  | '/cookies'
  | '/grievance'
  | '/accessibility'
  | '/licenses';

export const LEGAL_ROUTES: Array<{ path: LegalRoutePath; label: string }> = [
  { path: '/privacy-policy', label: 'Privacy Policy' },
  { path: '/terms', label: 'Terms' },
  { path: '/cookies', label: 'Cookies & Storage' },
  { path: '/grievance', label: 'Grievance' },
  { path: '/accessibility', label: 'Accessibility' },
  { path: '/licenses', label: 'Licenses' },
];

export function isLegalRoute(pathname: string): pathname is LegalRoutePath {
  return LEGAL_ROUTES.some((r) => r.path === pathname);
}

export function navigateTo(path: string): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
