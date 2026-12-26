let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

export type SoundEffect = 'chime' | 'ding' | 'door' | 'denied' | 'alarm' | 'whoosh';

export function playSound(kind: SoundEffect): void {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime;

  const tone = (freq: number, dur: number, type: OscillatorType, gainPeak = 0.06, delay = 0) => {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now + delay);
    g.gain.setValueAtTime(0.0001, now + delay);
    g.gain.exponentialRampToValueAtTime(gainPeak, now + delay + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.02);
  };

  switch (kind) {
    case 'chime':
      tone(660, 0.16, 'sine', 0.045, 0);
      tone(880, 0.24, 'sine', 0.04, 0.08);
      break;
    case 'ding':
      tone(987, 0.35, 'triangle', 0.06, 0);
      tone(1318, 0.45, 'sine', 0.04, 0.09);
      break;
    case 'door':
      tone(180, 0.18, 'triangle', 0.05, 0);
      tone(320, 0.14, 'sine', 0.03, 0.06);
      break;
    case 'denied':
      tone(210, 0.14, 'sawtooth', 0.04, 0);
      tone(165, 0.2, 'sawtooth', 0.04, 0.14);
      break;
    case 'alarm':
      tone(440, 0.2, 'sawtooth', 0.045, 0);
      tone(310, 0.24, 'sawtooth', 0.045, 0.2);
      tone(440, 0.2, 'sawtooth', 0.045, 0.42);
      break;
    case 'whoosh':
      tone(120, 0.35, 'sine', 0.055, 0);
      tone(240, 0.28, 'triangle', 0.035, 0.08);
      break;
  }
}
