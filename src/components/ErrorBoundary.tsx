import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'WebGL rendering fault detected.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen bg-slate-950 text-cyan-100 flex flex-col items-center justify-center p-6 text-center">
          <AlertTriangle className="w-12 h-12 text-amber-400 mb-4" />
          <h1 className="font-display text-xl tracking-widest text-cyan-300 mb-2">
            J.A.R.V.I.S. RENDER SUBSYSTEM FAULT
          </h1>
          <p className="text-slate-300 max-w-md mb-6 text-sm">{this.state.message}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-400/60 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 text-sm cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Reinitialize Tower
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
