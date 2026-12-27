import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createGrassTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  const rand = seeded(11);
  ctx.fillStyle = '#6da34e';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 2 + rand() * 14;
    const g = rand();
    ctx.fillStyle =
      g > 0.68
        ? 'rgba(138, 178, 86, 0.22)'
        : g > 0.32
          ? 'rgba(84, 132, 62, 0.22)'
          : 'rgba(116, 158, 78, 0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(c, { repeatX: 16, repeatY: 16 });
}

export function createPlazaTexture() {
  const { c, ctx } = makeCanvas(512, 512);
  const rand = seeded(22);
  ctx.fillStyle = '#e6e0d6';
  ctx.fillRect(0, 0, 512, 512);
  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const shade = Math.floor((rand() - 0.5) * 12);
      ctx.fillStyle = `rgb(${228 + shade},${222 + shade},${212 + shade})`;
      ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }
  ctx.strokeStyle = 'rgba(130, 124, 115, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  return finalizeTexture(c, { repeatX: 4, repeatY: 3 });
}

export function createStoneTexture(baseHex = '#f2eee7', repeatX = 2, repeatY = 2) {
  const { c, ctx } = makeCanvas(256, 256);
  const rand = seeded(33);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(120, 116, 108, 0.14)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
    const offset = (y / 32) % 2 === 0 ? 0 : 32;
    for (let x = offset; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 32);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${rand() * 0.06})`;
      ctx.fillRect(x, y, 64, 32);
    }
  }
  return finalizeTexture(c, { repeatX, repeatY });
}

// Dark slate-blue roof tile texture matching Photos 2, 3, 4!
export function createRoofTileTexture(baseHex = '#384152') {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(0, y, 256, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(0, y + 3, 256, 3);
  }
  for (let x = 0; x < 256; x += 12) {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(x, 0, 1.5, 256);
  }
  return finalizeTexture(c, { repeatX: 3, repeatY: 3 });
}

// Crisp white-and-glass academic facade matching real LSNU Suji buildings!
export function createFacadeSet({
  wallColor = '#f2efe9',
  bandColor = '#d8d3c9',
  glassColor = '#3f5b72',
  cols = 8,
  rows = 4,
  repeatX = 1,
  repeatY = 1,
  litRatio = 0.55,
  seed = 101,
  verticalMullion = true,
} = {}) {
  const w = 512;
  const h = 512;
  const day = makeCanvas(w, h);
  const emi = makeCanvas(w, h);
  const rand = seeded(seed);

  day.ctx.fillStyle = wallColor;
  day.ctx.fillRect(0, 0, w, h);
  emi.ctx.fillStyle = '#000000';
  emi.ctx.fillRect(0, 0, w, h);

  const cellW = w / cols;
  const cellH = h / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * cellH;
    day.ctx.fillStyle = bandColor;
    day.ctx.fillRect(0, y, w, cellH * 0.25);
    day.ctx.fillStyle = 'rgba(0,0,0,0.08)';
    day.ctx.fillRect(0, y + cellH * 0.25, w, 3);

    for (let c = 0; c < cols; c++) {
      const x = c * cellW;
      const padX = cellW * 0.12;
      const winY = y + cellH * 0.29;
      const winW = cellW - padX * 2;
      const winH = cellH * 0.62;

      day.ctx.fillStyle = '#333f4a';
      day.ctx.fillRect(x + padX - 2, winY - 2, winW + 4, winH + 4);

      const grad = day.ctx.createLinearGradient(0, winY, 0, winY + winH);
      grad.addColorStop(0, glassColor);
      grad.addColorStop(0.5, '#62839b');
      grad.addColorStop(1, '#2c3d4c');
      day.ctx.fillStyle = grad;
      day.ctx.fillRect(x + padX, winY, winW, winH);

      day.ctx.fillStyle = 'rgba(255,255,255,0.12)';
      day.ctx.beginPath();
      day.ctx.moveTo(x + padX, winY);
      day.ctx.lineTo(x + padX + winW * 0.42, winY);
      day.ctx.lineTo(x + padX + winW * 0.1, winY + winH);
      day.ctx.lineTo(x + padX, winY + winH);
      day.ctx.closePath();
      day.ctx.fill();

      if (verticalMullion) {
        day.ctx.fillStyle = '#333f4a';
        day.ctx.fillRect(x + cellW / 2 - 1.5, winY, 3, winH);
      }

      if (rand() < litRatio) {
        emi.ctx.fillStyle = rand() > 0.4 ? 'rgba(255, 212, 136, 0.94)' : 'rgba(255, 236, 186, 0.88)';
        emi.ctx.fillRect(x + padX + 2, winY + 2, winW - 4, winH - 4);
      }
    }
  }

  return {
    map: finalizeTexture(day.c, { repeatX, repeatY }),
    emissiveMap: finalizeTexture(emi.c, { repeatX, repeatY }),
  };
}

// High-density crisp white grid tower facade matching real Photo 3 & Photo 4 风华苑1—8幢!!
export function createDormGridFacadeSet({ cols = 10, rows = 10, seed = 202 } = {}) {
  const w = 512;
  const h = 512;
  const day = makeCanvas(w, h);
  const emi = makeCanvas(w, h);
  const rand = seeded(seed);

  // Crisp off-white concrete frame
  day.ctx.fillStyle = '#f2ede4';
  day.ctx.fillRect(0, 0, w, h);
  emi.ctx.fillStyle = '#000000';
  emi.ctx.fillRect(0, 0, w, h);

  // Subtle top burgundy-terracotta cornice accent matching real photos!
  day.ctx.fillStyle = '#8b4e43';
  day.ctx.fillRect(0, 0, w, 16);

  const cw = w / cols;
  const ch = (h - 22) / rows;

  for (let r = 0; r < rows; r++) {
    const y = 18 + r * ch;
    for (let c = 0; c < cols; c++) {
      const x = c * cw;
      const px = cw * 0.16;
      const py = ch * 0.18;
      const bw = cw - px * 2;
      const bh = ch - py * 2;

      // Deep dark recessed balcony/window bay shadow (super iconic grid look from drone photo!)
      day.ctx.fillStyle = '#333b44';
      day.ctx.fillRect(x + px, y + py, bw, bh);

      // Subtle lighter sliding glass lower half
      day.ctx.fillStyle = '#4c6273';
      day.ctx.fillRect(x + px + 2, y + py + bh * 0.15, bw * 0.65, bh * 0.72);

      // Thin white balcony divider
      day.ctx.fillStyle = '#ded8cf';
      day.ctx.fillRect(x + px, y + py + bh * 0.68, bw, 3);

      // Night window warm illumination
      if (rand() < 0.62) {
        emi.ctx.fillStyle = rand() > 0.35 ? '#ffd48c' : '#ffebb8';
        emi.ctx.fillRect(x + px + 3, y + py + 3, bw - 6, bh * 0.62);
      }
    }
  }

  return {
    map: finalizeTexture(day.c),
    emissiveMap: finalizeTexture(emi.c),
  };
}

// Skylight roof grid texture for 鼎堂图书馆 & 体育馆 (Photo 4!)
export function createSkylightTexture(cols = 8, rows = 4) {
  const { c, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = '#2d3b4d';
  ctx.fillRect(0, 0, 256, 128);
  const cw = 256 / cols;
  const ch = 128 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = '#7ea3bd';
      ctx.fillRect(col * cw + 3, r * ch + 3, cw - 6, ch - 6);
    }
  }
  return finalizeTexture(c);
}

// Vertical timber/bronze louver slats texture for 体育馆 facade (Photo 4!)
export function createLouverTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#5c4d3e';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = '#b49876';
    ctx.fillRect(x, 0, 4, 256);
  }
  return finalizeTexture(c, { repeatX: 4, repeatY: 1 });
}

// High-detail running track + football pitch texture (23 足球场)
export function createStadiumTexture() {
  const { c, ctx } = makeCanvas(1024, 640);
  ctx.fillStyle = '#6da34e';
  ctx.fillRect(0, 0, 1024, 640);

  const cx = 512;
  const cy = 320;
  const straightHalf = 200;
  const outerR = 260;
  const innerR = 175;

  const drawOval = (r) => {
    ctx.beginPath();
    ctx.arc(cx - straightHalf, cy, r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.lineTo(cx + straightHalf, cy - r);
    ctx.arc(cx + straightHalf, cy, r, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
  };

  // Bright terracotta red running track (matches Photo 4!)
  drawOval(outerR);
  ctx.fillStyle = '#c8483c';
  ctx.fill();

  // 8 crisp white lane lines
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i <= 8; i++) {
    drawOval(innerR + (outerR - innerR) * (i / 8));
    ctx.stroke();
  }

  // Vivid emerald mowed turf pitch
  drawOval(innerR - 4);
  ctx.fillStyle = '#4ea34b';
  ctx.fill();

  ctx.save();
  drawOval(innerR - 8);
  ctx.clip();
  for (let x = 0; x < 1024; x += 64) {
    ctx.fillStyle = (x / 64) % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x, 0, 64, 640);
  }
  ctx.restore();

  // White pitch markings
  const pw = 450;
  const ph = 240;
  ctx.strokeStyle = 'rgba(255,255,255,0.94)';
  ctx.lineWidth = 4;
  ctx.strokeRect(cx - pw / 2, cy - ph / 2, pw, ph);
  ctx.beginPath();
  ctx.moveTo(cx, cy - ph / 2);
  ctx.lineTo(cx, cy + ph / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(cx - pw / 2, cy - 72, 68, 144);
  ctx.strokeRect(cx + pw / 2 - 68, cy - 72, 68, 144);

  return finalizeTexture(c);
}

// Red & deep navy/slate basketball court (exact Photo 3 match!)
export function createCourtTexture(innerHex = '#232f42', borderHex = '#b83c48') {
  const { c, ctx } = makeCanvas(448, 256);
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 0, 448, 256);
  ctx.fillStyle = innerHex;
  ctx.fillRect(24, 18, 400, 220);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 18, 400, 220);
  ctx.beginPath();
  ctx.moveTo(224, 18);
  ctx.lineTo(224, 238);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(224, 128, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = borderHex;
  ctx.fillRect(24, 88, 76, 80);
  ctx.fillRect(348, 88, 76, 80);
  ctx.strokeRect(24, 88, 76, 80);
  ctx.strokeRect(348, 88, 76, 80);
  return finalizeTexture(c);
}

// Wood deck texture
export function createWoodTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  const rand = seeded(55);
  ctx.fillStyle = '#9c724c';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const shade = (rand() - 0.5) * 20;
    ctx.fillStyle = `rgb(${156 + shade},${114 + shade * 0.7},${76 + shade * 0.5})`;
    ctx.fillRect(0, y + 1, 256, 14);
    ctx.fillStyle = 'rgba(40, 24, 12, 0.28)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  return finalizeTexture(c, { repeatX: 4, repeatY: 1 });
}

// Crisp signage canvas
export function createSignTexture(text, {
  bg = '#2c3442',
  fg = '#f4d484',
  border = '#cfa652',
  width = 512,
  height = 128,
  fontSize = 52,
  sub = '',
} = {}) {
  const { c, ctx } = makeCanvas(width, height);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, width - 16, height - 16);
  }
  ctx.fillStyle = fg;
  ctx.font = `700 ${fontSize}px "STKaiti", "KaiTi", "Songti SC", "Microsoft YaHei", serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, sub ? height * 0.42 : height * 0.52);
  if (sub) {
    ctx.font = `500 ${Math.floor(fontSize * 0.34)}px "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = 'rgba(244, 212, 132, 0.88)';
    ctx.fillText(sub, width / 2, height * 0.78);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function createGlowTexture(color = 'rgba(255, 224, 160, 1)') {
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, color);
  g.addColorStop(0.35, 'rgba(255, 205, 130, 0.45)');
  g.addColorStop(1, 'rgba(255, 200, 120, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
