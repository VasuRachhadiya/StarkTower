import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

function makeTex(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const cached = cache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

export function getFacadeWindowTexture(night: boolean): THREE.CanvasTexture {
  return makeTex(
    `facade-win-${night ? 'n' : 'd'}`,
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = night ? '#041224' : '#0f2c4c';
      ctx.fillRect(0, 0, w, h);
      const cols = 16;
      const rows = 8;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        // Horizontal spandrel band
        ctx.fillStyle = '#091526';
        ctx.fillRect(0, r * rh, w, rh * 0.2);
        for (let c = 0; c < cols; c++) {
          const rnd = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
          const v = rnd - Math.floor(rnd);
          if (night) {
            if (v > 0.62) {
              ctx.fillStyle = v > 0.85 ? 'rgba(186,230,253,0.9)' : 'rgba(254,243,199,0.75)';
            } else if (v > 0.35) {
              ctx.fillStyle = 'rgba(56,189,248,0.22)';
            } else {
              ctx.fillStyle = 'rgba(8,24,46,0.95)';
            }
          } else {
            ctx.fillStyle = v > 0.55 ? 'rgba(125,211,252,0.28)' : 'rgba(24,72,118,0.45)';
          }
          ctx.fillRect(c * cw + 2, r * rh + rh * 0.22, cw - 4, rh * 0.72);
        }
      }
      // Subtle vertical mullions
      ctx.fillStyle = '#0b1626';
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * cw, 0, 2, h);
      }
    },
    1,
    1,
  );
}

export function getCityTowerWindowTexture(): THREE.CanvasTexture {
  return makeTex(
    'city-win',
    256,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#0c1524';
      ctx.fillRect(0, 0, w, h);
      const cols = 10;
      const rows = 28;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const s = Math.sin(r * 41.3 + c * 97.7) * 19231.1;
          const v = s - Math.floor(s);
          if (v > 0.65) {
            ctx.fillStyle = v > 0.88 ? '#fef3c7' : v > 0.76 ? '#bae6fd' : '#fcd34d';
            ctx.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 7);
          } else {
            ctx.fillStyle = '#182438';
            ctx.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 7);
          }
        }
      }
    },
    1,
    1,
  );
}

export function getCodeScreenTexture(): THREE.CanvasTexture {
  return makeTex('code-screen', 256, 160, (ctx, w, h) => {
    ctx.fillStyle = '#06101f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c2340';
    ctx.fillRect(0, 0, w, 18);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText('VELTA-OS // MODULE.TSX', 8, 12);
    const colors = ['#38bdf8', '#a855f7', '#34d399', '#fbbf24', '#e2e8f0'];
    for (let i = 0; i < 11; i++) {
      const indent = (i % 3) * 12;
      const len = 45 + ((i * 37) % 130);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(10 + indent, 28 + i * 11, len, 5);
    }
  });
}

export function getMarbleFloorTexture(): THREE.CanvasTexture {
  return makeTex(
    'marble-floor',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#d5dde6';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(100,116,139,0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * w, 0);
        ctx.bezierCurveTo(Math.random() * w, h * 0.35, Math.random() * w, h * 0.65, Math.random() * w, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(71,85,105,0.2)';
      ctx.lineWidth = 3;
      for (let x = 0; x <= w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, x);
        ctx.lineTo(w, x);
        ctx.stroke();
      }
    },
    4,
    4,
  );
}

export function getParkingStripeTexture(): THREE.CanvasTexture {
  return makeTex(
    'parking-stripe',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#333b48';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 8;
      for (let x = 0; x < w; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 190);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x, h - 190);
        ctx.stroke();
      }
      ctx.setLineDash([24, 24]);
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();
    },
    2,
    2,
  );
}

export function getHazardStripeTexture(): THREE.CanvasTexture {
  return makeTex(
    'hazard-stripe',
    256,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#111827';
      for (let x = -h; x < w + h; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 24, 0);
        ctx.lineTo(x + 24 - h, h);
        ctx.lineTo(x - h, h);
        ctx.closePath();
        ctx.fill();
      }
    },
    2,
    1,
  );
}

export function getSignageBannerTexture(text: string, bg: string, fg: string): THREE.CanvasTexture {
  return makeTex(`banner-${text}-${bg}`, 512, 128, (ctx, w, h) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = fg;
    ctx.font = 'bold 46px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  });
}
