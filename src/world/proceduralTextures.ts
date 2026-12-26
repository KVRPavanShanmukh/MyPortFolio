import * as THREE from "three";

export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function finalizeTex(c: HTMLCanvasElement, rx = 1, ry = 1, srgb = true): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const cache = new Map<string, THREE.CanvasTexture>();

function getOrCreate(key: string, fn: () => THREE.CanvasTexture): THREE.CanvasTexture {
  const existing = cache.get(key);
  if (existing) return existing;
  const created = fn();
  cache.set(key, created);
  return created;
}

/** Weathered silo steel with vertical panel seams, rivets, horizontal bands, rust streaks, and faint industrial stencil */
export function getSiloMetalTexture(withStencil = true): THREE.CanvasTexture {
  const key = withStencil ? "silo-metal-stencil" : "silo-metal-plain";
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(512, 512);
    const rng = mulberry32(withStencil ? 4011 : 4019);

    // Base weathered galvanized metal
    ctx.fillStyle = "#91897f";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle tonal patches
    for (let i = 0; i < 90; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 18 + rng() * 64;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const dark = rng() > 0.45;
      g.addColorStop(0, dark ? "rgba(72,62,54,0.22)" : "rgba(182,175,165,0.18)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vertical panel seams
    const panelCols = 8;
    for (let i = 0; i < panelCols; i++) {
      const x = (i / panelCols) * 512;
      ctx.fillStyle = "rgba(38,28,22,0.5)";
      ctx.fillRect(x - 1, 0, 2, 512);
      ctx.fillStyle = "rgba(210,200,185,0.16)";
      ctx.fillRect(x + 1, 0, 1.5, 512);
      // Rivets down seam
      for (let ry = 12; ry < 512; ry += 22) {
        ctx.fillStyle = "rgba(42,30,22,0.55)";
        ctx.beginPath();
        ctx.arc(x + 5, ry, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - 5, ry, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Horizontal welded seam bands
    const bands = [76, 186, 304, 420];
    for (const by of bands) {
      ctx.fillStyle = "rgba(56,36,24,0.65)";
      ctx.fillRect(0, by - 4, 512, 8);
      ctx.fillStyle = "rgba(145,82,42,0.45)";
      ctx.fillRect(0, by + 4, 512, 10);
    }

    // Heavy vertical rust drips from top and seam bands
    for (let i = 0; i < 160; i++) {
      const x = rng() * 512;
      const startY = rng() > 0.35 ? bands[Math.floor(rng() * bands.length)] - 4 : rng() * 48;
      const len = 30 + rng() * 190;
      const w = 2 + rng() * 11;
      const g = ctx.createLinearGradient(x, startY, x, startY + len);
      const tone = rng() > 0.5 ? "132,68,30" : "98,48,22";
      g.addColorStop(0, `rgba(${tone},${0.35 + rng() * 0.42})`);
      g.addColorStop(0.55, `rgba(${tone},${0.16 + rng() * 0.25})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - w / 2, startY, w, len);
    }

    // Dark grime at bottom edge
    const bot = ctx.createLinearGradient(0, 415, 0, 512);
    bot.addColorStop(0, "rgba(42,26,16,0)");
    bot.addColorStop(1, "rgba(38,24,14,0.62)");
    ctx.fillStyle = bot;
    ctx.fillRect(0, 415, 512, 97);

    // Subtle dark weathered hazard/industrial trefoil mark on front panels (matches quarry.glb)
    if (withStencil) {
      const cx = 256;
      const cy = 248;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = "rgba(32,26,22,0.58)";
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3 - Math.PI / 6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18, 13, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(95,70,52,0.45)";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      // Smudge drip beneath mark
      const sm = ctx.createLinearGradient(0, 20, 0, 86);
      sm.addColorStop(0, "rgba(40,28,20,0.45)");
      sm.addColorStop(1, "rgba(40,28,20,0)");
      ctx.fillStyle = sm;
      ctx.fillRect(-10, 14, 20, 72);
      ctx.restore();
    }

    return finalizeTex(c, 1, 1);
  });
}

/** Layered mottled sandstone rock matching quarry.glb (warm sandy ochre, NO harsh dark zebra stripes) */
export function getSandstoneTexture(rx = 2, ry = 1.5): THREE.CanvasTexture {
  const key = `sandstone-v2-${rx}-${ry}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(512, 512);
    const rng = mulberry32(5129);

    ctx.fillStyle = "#b88a58";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft horizontal sedimentary washes (low contrast, natural ochre tones)
    const strataColors = ["#c49764", "#aa7c4c", "#cfab7a", "#9c7044", "#be9260", "#b28353", "#d4b082"];
    let y = 0;
    while (y < 512) {
      const h = 24 + rng() * 54;
      ctx.fillStyle = strataColors[Math.floor(rng() * strataColors.length)];
      ctx.globalAlpha = 0.55 + rng() * 0.3;
      ctx.fillRect(0, y, 512, h + 4);
      y += h;
    }
    ctx.globalAlpha = 1;

    // Large organic cloudy rock mottling (breaks up any horizontal banding!)
    for (let i = 0; i < 240; i++) {
      const x = rng() * 512;
      const yy = rng() * 512;
      const r = 16 + rng() * 68;
      const g = ctx.createRadialGradient(x, yy, 2, x, yy, r);
      const bright = rng() > 0.45;
      g.addColorStop(0, bright ? "rgba(232,202,160,0.22)" : "rgba(86,58,34,0.22)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, yy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle irregular rock fractures & dusty crevices
    for (let i = 0; i < 95; i++) {
      const cx = rng() * 512;
      const sy = rng() * 480;
      const horiz = rng() > 0.45;
      const len = 30 + rng() * 110;
      ctx.strokeStyle = `rgba(72,48,26,${0.18 + rng() * 0.25})`;
      ctx.lineWidth = 1.2 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(cx, sy);
      if (horiz) {
        ctx.lineTo(cx + len * 0.45, sy + (rng() - 0.5) * 14);
        ctx.lineTo(cx + len, sy + (rng() - 0.5) * 20);
      } else {
        ctx.lineTo(cx + (rng() - 0.5) * 18, sy + len * 0.5);
        ctx.lineTo(cx + (rng() - 0.5) * 26, sy + len);
      }
      ctx.stroke();
    }

    // Fine granular sandstone grit
    for (let i = 0; i < 2400; i++) {
      const x = rng() * 512;
      const yy = rng() * 512;
      const s = 1.5 + rng() * 5.5;
      ctx.fillStyle = rng() > 0.48 ? "rgba(242,216,176,0.16)" : "rgba(74,48,26,0.16)";
      ctx.fillRect(x, yy, s, s * 0.8);
    }

    return finalizeTex(c, rx, ry);
  });
}

/** Weathered poured concrete with vertical form seams and water stains */
export function getConcreteTexture(rx = 2, ry = 1): THREE.CanvasTexture {
  const key = `concrete-${rx}-${ry}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(512, 512);
    const rng = mulberry32(6203);

    ctx.fillStyle = "#8a8780";
    ctx.fillRect(0, 0, 512, 512);

    // Cloudy mottling
    for (let i = 0; i < 120; i++) {
      const x = rng() * 512;
      const y = rng() * 512;
      const r = 18 + rng() * 68;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, rng() > 0.5 ? "rgba(210,208,200,0.14)" : "rgba(62,58,52,0.18)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Formwork panel lines
    for (let x = 0; x < 512; x += 64) {
      ctx.fillStyle = "rgba(48,46,42,0.35)";
      ctx.fillRect(x, 0, 2, 512);
    }
    for (let y = 0; y < 512; y += 128) {
      ctx.fillStyle = "rgba(48,46,42,0.28)";
      ctx.fillRect(0, y, 512, 2);
    }

    // Subtle rain streaks
    for (let i = 0; i < 80; i++) {
      const x = rng() * 512;
      const len = 40 + rng() * 190;
      const g = ctx.createLinearGradient(x, 0, x, len);
      g.addColorStop(0, "rgba(56,48,38,0.26)");
      g.addColorStop(1, "rgba(56,48,38,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 2 + rng() * 6, len);
    }

    // Fine aggregate speckles
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(225,220,210,0.18)" : "rgba(50,48,44,0.2)";
      ctx.fillRect(rng() * 512, rng() * 512, 2, 2);
    }

    return finalizeTex(c, rx, ry);
  });
}

/** Rusted dark corrugated metal for roofs, awnings, mine cart, lintels */
export function getCorrugatedMetalTexture(base = "#5d5a55", rustAmt = 0.55): THREE.CanvasTexture {
  const key = `corrugated-${base}-${rustAmt}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(256, 256);
    const rng = mulberry32(7311);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    for (let x = 0; x < 256; x += 16) {
      const g = ctx.createLinearGradient(x, 0, x + 16, 0);
      g.addColorStop(0, "rgba(0,0,0,0.34)");
      g.addColorStop(0.5, "rgba(255,255,255,0.14)");
      g.addColorStop(1, "rgba(0,0,0,0.34)");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 16, 256);
    }

    // Rust patches
    const count = Math.floor(85 * rustAmt);
    for (let i = 0; i < count; i++) {
      const x = rng() * 256;
      const y = rng() * 256;
      const r = 8 + rng() * 28;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, `rgba(128,62,28,${0.32 + rng() * 0.4})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return finalizeTex(c, 2, 1);
  });
}

/** Weathered wood grain texture for beams, planks, sleepers, tunnel timbers */
export function getWoodTexture(base = "#5d432e", dark = "#362518"): THREE.CanvasTexture {
  const key = `wood-${base}-${dark}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(256, 256);
    const rng = mulberry32(8423);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 2) {
      ctx.strokeStyle = rng() > 0.35 ? dark : "rgba(180,140,100,0.18)";
      ctx.globalAlpha = 0.25 + rng() * 0.35;
      ctx.lineWidth = 1 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 32; x <= 256; x += 32) {
        ctx.lineTo(x, y + (rng() - 0.5) * 4);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Plank splits
    for (let y = 64; y < 256; y += 64) {
      ctx.fillStyle = "rgba(22,14,8,0.6)";
      ctx.fillRect(0, y, 256, 2);
    }
    return finalizeTex(c, 1, 1);
  });
}

/** Quarry flag banner: weathered dark olive-slate with faded yellow hazard emblem */
export function getQuarryFlagTexture(): THREE.CanvasTexture {
  return getOrCreate("quarry-flag", () => {
    const { c, ctx } = makeCanvas(256, 144);
    ctx.fillStyle = "#354037";
    ctx.fillRect(0, 0, 256, 144);

    // Pale border stripe on hoist side
    ctx.fillStyle = "#cfd2c4";
    ctx.fillRect(0, 0, 22, 144);

    // Subtle fabric wear
    const rng = mulberry32(919);
    for (let i = 0; i < 60; i++) {
      ctx.fillStyle = rng() > 0.5 ? "rgba(220,210,170,0.08)" : "rgba(20,25,20,0.12)";
      ctx.fillRect(rng() * 256, rng() * 144, 18 + rng() * 34, 4 + rng() * 12);
    }

    // Yellow hazard emblem circle + trefoil
    ctx.save();
    ctx.translate(142, 72);
    ctx.fillStyle = "#c9a82b";
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#2b332c";
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 - Math.PI / 6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 11, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Soft layered leaf cluster card for natural 3D tree canopies */
export function getLeafCardTexture(palette: string[], seed: number): THREE.CanvasTexture {
  const key = `leaf-${seed}`;
  return getOrCreate(key, () => {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    const rng = mulberry32(seed);

    // Subtle dark inner twig backing
    ctx.strokeStyle = "rgba(58,42,26,0.45)";
    ctx.lineWidth = 3;
    for (let b = 0; b < 5; b++) {
      const a = (b / 5) * Math.PI * 2 + rng() * 0.4;
      ctx.beginPath();
      ctx.moveTo(128, 128);
      ctx.lineTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70);
      ctx.stroke();
    }

    // Small crisp overlapping leaf ellipses (looks organic & airy, NOT a solid disc)
    for (let i = 0; i < 165; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.72) * 102;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      const w = 10 + rng() * 14;
      const h = 6 + rng() * 9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + (rng() - 0.5) * 1.4);
      ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
      ctx.beginPath();
      ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Pine needle bough cluster texture */
export function getPineCardTexture(seed = 3307): THREE.CanvasTexture {
  return getOrCreate(`pine-${seed}`, () => {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    const rng = mulberry32(seed);
    const tones = ["#1e4628", "#275933", "#2f6a3c", "#3b7a46", "#1a3c22"];
    for (let i = 0; i < 220; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.68) * 108;
      const x = 128 + Math.cos(a) * r;
      const y = 128 + Math.sin(a) * r;
      const len = 18 + rng() * 24;
      ctx.strokeStyle = tones[Math.floor(rng() * tones.length)];
      ctx.lineWidth = 4 + rng() * 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(a) * len * 0.35, y - Math.sin(a) * len * 0.35);
      ctx.lineTo(x + Math.cos(a) * len * 0.65, y + Math.sin(a) * len * 0.65);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}

/** Soft feathery cloud puff texture with smooth radial alpha fade */
export function getSoftCloudTexture(): THREE.CanvasTexture {
  return getOrCreate("soft-cloud", () => {
    const { c, ctx } = makeCanvas(256, 256);
    ctx.clearRect(0, 0, 256, 256);
    const puffs = [
      { x: 128, y: 124, r: 78, a: 0.72 },
      { x: 86, y: 138, r: 58, a: 0.58 },
      { x: 170, y: 136, r: 60, a: 0.6 },
      { x: 112, y: 98, r: 54, a: 0.55 },
      { x: 150, y: 102, r: 50, a: 0.5 },
    ];
    for (const p of puffs) {
      const g = ctx.createRadialGradient(p.x, p.y - 8, p.r * 0.1, p.x, p.y, p.r);
      g.addColorStop(0, `rgba(255,255,255,${p.a})`);
      g.addColorStop(0.55, `rgba(244,249,255,${p.a * 0.65})`);
      g.addColorStop(1, "rgba(235,244,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
}
