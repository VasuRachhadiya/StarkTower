import React, { useEffect, useState } from 'react';
import { ConsentBanner, PrivacySettingsModal } from './compliance/ConsentBanner';
import { LegalPageView } from './compliance/LegalPages';
import { isLegalRoute } from './compliance/legalRoutes';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JarvisHUD } from './components/JarvisHUD';
import { LiftCabinOverlay } from './components/LiftCabinOverlay';
import { StarkTowerScene } from './scene/StarkTowerScene';

export const App: React.FC = () => {
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/',
  );

  useEffect(() => {
    const onPop = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  if (isLegalRoute(pathname)) {
    return (
      <ErrorBoundary>
        <div className="w-screen h-screen legal-scroll bg-[#020617]">
          <LegalPageView route={pathname} />
          <PrivacySettingsModal />
        </div>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <main className="relative w-screen h-screen overflow-hidden bg-[#020617]">
        <StarkTowerScene />
        <JarvisHUD />
        <LiftCabinOverlay />
        <ConsentBanner />
        <PrivacySettingsModal />
      </main>
    </ErrorBoundary>
  );
};

export default App;
