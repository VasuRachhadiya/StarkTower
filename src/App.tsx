import React from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { JarvisHUD } from './components/JarvisHUD';
import { StarkTowerScene } from './scene/StarkTowerScene';

export const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <main className="relative w-screen h-screen overflow-hidden bg-[#020617]">
        <StarkTowerScene />
        <JarvisHUD />
      </main>
    </ErrorBoundary>
  );
};

export default App;
