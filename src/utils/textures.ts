import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

function makeTex(
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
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
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Authentic MetLife / 200 Park Ave precast limestone & vertical mullion grid facade (F01–F59). */
export function getMetLifeFacadeTexture(night: boolean): THREE.CanvasTexture {
  return makeTex(
    `metlife-${night ? 'n' : 'd'}`,
    512,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = night ? '#272c35' : '#8b8f94';
      ctx.fillRect(0, 0, w, h);
      const cols = 16;
      const rows = 30;
      const cw = w / cols;
      const rh = h / rows;

      for (let r = 0; r < rows; r++) {
        // Horizontal concrete spandrel
        ctx.fillStyle = night ? '#353c48' : '#a4a8ad';
        ctx.fillRect(0, r * rh, w, rh * 0.36);
        for (let c = 0; c < cols; c++) {
          const rnd = Math.sin(r * 17.3 + c * 91.7) * 43758.5453;
          const v = rnd - Math.floor(rnd);
          if (night) {
            ctx.fillStyle =
              v > 0.72
                ? '#fde68a'
                : v > 0.56
                  ? '#bae6fd'
                  : v > 0.38
                    ? '#2b394e'
                    : '#131922';
          } else {
            ctx.fillStyle = v > 0.6 ? '#2a4663' : '#1b2f45';
          }
          ctx.fillRect(c * cw + 3, r * rh + rh * 0.38, cw - 6, rh * 0.58);
        }
      }
      // Sharp vertical precast limestone fins
      ctx.fillStyle = night ? '#3a424e' : '#b2b6ba';
      for (let c = 0; c <= cols; c++) {
        ctx.fillRect(c * cw - 2, 0, 4, h);
      }
    },
    2,
    1,
  );
}

/** Upper Stark Tower futuristic cool-blue steel curtain wall glass (F60–F93). */
export function getStarkGlassTexture(night: boolean): THREE.CanvasTexture {
  return makeTex(
    `stark-glass-${night ? 'n' : 'd'}`,
    512,
    512,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      if (night) {
        grad.addColorStop(0, '#07223d');
        grad.addColorStop(0.5, '#0b365e');
        grad.addColorStop(1, '#041426');
      } else {
        grad.addColorStop(0, '#2a6496');
        grad.addColorStop(0.45, '#5b9bd5');
        grad.addColorStop(1, '#1d466e');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cols = 12;
      const rows = 10;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(0, r * rh, w, 4);
        for (let c = 0; c < cols; c++) {
          const rnd = Math.sin(r * 23.1 + c * 61.9) * 19341.3;
          const v = rnd - Math.floor(rnd);
          if (night && v > 0.58) {
            ctx.fillStyle = v > 0.82 ? 'rgba(186,230,253,0.9)' : 'rgba(56,189,248,0.52)';
            ctx.fillRect(c * cw + 3, r * rh + 6, cw - 6, rh - 9);
          } else if (!night && v > 0.65) {
            ctx.fillStyle = 'rgba(224,242,254,0.28)';
            ctx.fillRect(c * cw + 3, r * rh + 6, cw - 6, rh - 9);
          }
        }
      }
      // Crisp gunmetal mullions
      ctx.fillStyle = '#0c1524';
      for (let c = 0; c <= cols; c++) {
        ctx.fillRect(c * cw - 1.5, 0, 3, h);
      }
    },
    1,
    1,
  );
}

/** High-resolution crisp Midtown Manhattan surrounding skyscraper windows. */
export function getCityTowerWindowTexture(): THREE.CanvasTexture {
  return makeTex(
    'city-win-hd',
    512,
    1024,
    (ctx, w, h) => {
      ctx.fillStyle = '#182230';
      ctx.fillRect(0, 0, w, h);
      const cols = 12;
      const rows = 36;
      const cw = w / cols;
      const rh = h / rows;
      for (let r = 0; r < rows; r++) {
        ctx.fillStyle = '#253142';
        ctx.fillRect(0, r * rh, w, 3);
        for (let c = 0; c < cols; c++) {
          const s = Math.sin(r * 41.3 + c * 97.7) * 19231.1;
          const v = s - Math.floor(s);
          if (v > 0.62) {
            ctx.fillStyle = v > 0.86 ? '#fef3c7' : v > 0.74 ? '#bae6fd' : '#f59e0b';
          } else if (v > 0.32) {
            ctx.fillStyle = '#2a3d55';
          } else {
            ctx.fillStyle = '#111926';
          }
          ctx.fillRect(c * cw + 5, r * rh + 5, cw - 10, rh - 8);
        }
      }
    },
    1,
    1,
  );
}

/** Sharp asphalt road texture with lanes & crosswalk markings. */
export function getRoadAsphaltTexture(): THREE.CanvasTexture {
  return makeTex(
    'road-asphalt-hd',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#232830';
      ctx.fillRect(0, 0, w, h);
      // Subtle aggregate grain
      for (let i = 0; i < 4500; i++) {
        const x = (i * 73) % w;
        const y = (i * 197 + Math.floor(i / 7) * 13) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y, 2, 2);
      }
      // Double yellow center line
      ctx.fillStyle = '#eab308';
      ctx.fillRect(w / 2 - 6, 0, 4, h);
      ctx.fillRect(w / 2 + 2, 0, 4, h);
      // Dashed white lane dividers
      ctx.fillStyle = '#e2e8f0';
      for (let y = 0; y < h; y += 64) {
        ctx.fillRect(w * 0.25, y + 8, 4, 34);
        ctx.fillRect(w * 0.75, y + 8, 4, 34);
      }
    },
    1,
    8,
  );
}

/** Sharp concrete Manhattan sidewalk paving tiles. */
export function getSidewalkTexture(): THREE.CanvasTexture {
  return makeTex(
    'sidewalk-hd',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#808892';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#5c646e';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 512; i += 64) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
        ctx.fillRect((i * 89) % 512, (i * 131) % 512, 3, 3);
      }
    },
    6,
    6,
  );
}

export function getGrandCentralStoneTexture(): THREE.CanvasTexture {
  return makeTex(
    'gct-stone',
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#cfc3aa';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(110,98,80,0.35)';
      ctx.lineWidth = 2;
      for (let y = 0; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
    },
    2,
    1,
  );
}

export function getCodeScreenTexture(): THREE.CanvasTexture {
  return makeTex('code-screen', 512, 320, (ctx, w, h) => {
    ctx.fillStyle = '#06101f';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0c2340';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('STARK-OS // DIAGNOSTICS.TSX', 16, 24);
    const colors = ['#38bdf8', '#a855f7', '#34d399', '#fbbf24', '#e2e8f0'];
    for (let i = 0; i < 12; i++) {
      const indent = (i % 3) * 24;
      const len = 90 + ((i * 73) % 260);
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(20 + indent, 52 + i * 21, len, 10);
    }
  });
}

export function getMarbleFloorTexture(): THREE.CanvasTexture {
  return makeTex(
    'marble-floor',
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#dde4ec';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(100,116,139,0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        ctx.beginPath();
        ctx.moveTo((i * 47) % w, 0);
        ctx.bezierCurveTo((i * 93) % w, h * 0.35, (i * 151) % w, h * 0.65, (i * 61) % w, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(71,85,105,0.22)';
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
    ctx.font = 'bold 42px Bahnschrift, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2);
  });
}
