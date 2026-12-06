import * as THREE from 'three';

/** Shared geometries — reuse across floors for performance */
export const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  plane: new THREE.PlaneGeometry(1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  sphere: new THREE.SphereGeometry(0.5, 12, 10),
  torus: new THREE.TorusGeometry(0.5, 0.08, 8, 20),
};

const matCache = new Map();
export function mat(color, opts = {}) {
  const key = `${color}|${opts.roughness ?? 0.55}|${opts.metalness ?? 0.05}|${opts.emissive ?? 0}|${opts.emissiveIntensity ?? 0}|${opts.transparent ?? 0}|${opts.opacity ?? 1}`;
  if (matCache.has(key)) return matCache.get(key).clone();
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: !!opts.transparent,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
  matCache.set(key, m);
  return m.clone();
}

export function meshBox(w, h, d, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(GEO.box, material);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  return m;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Canvas sign / board texture */
export function makeSignTexture(lines, accent = '#38bdf8', opts = {}) {
  const w = opts.w || 512;
  const h = opts.h || 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = opts.bg || 'rgba(255, 255, 255, 0.96)';
  roundRect(ctx, 6, 6, w - 12, h - 12, 18);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  roundRect(ctx, 6, 6, w - 12, h - 12, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  const arr = Array.isArray(lines) ? lines : [lines];
  const startY = h * 0.32;
  arr.forEach((line, i) => {
    const isTitle = i === 0;
    ctx.fillStyle = isTitle ? '#0f172a' : accent;
    ctx.font = `${isTitle ? 'bold ' : ''}${isTitle ? Math.floor(h * 0.14) : Math.floor(h * 0.1)}px "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif`;
    ctx.fillText(String(line).slice(0, 28), w / 2, startY + i * (h * 0.22));
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeChartTexture(accent = '#fb7185') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#e2e8f0';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(40, 40 + i * 45);
    ctx.lineTo(480, 40 + i * 45);
    ctx.stroke();
  }
  const bars = [0.45, 0.7, 0.55, 0.85, 0.6, 0.75, 0.5];
  bars.forEach((v, i) => {
    const bh = v * 220;
    ctx.fillStyle = i % 2 ? accent : '#38bdf8';
    ctx.globalAlpha = 0.85;
    ctx.fillRect(60 + i * 55, 280 - bh, 36, bh);
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#64748b';
  ctx.font = '18px sans-serif';
  ctx.fillText('Campaign Mix · Demo', 160, 28);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeMockupTexture(accent = '#60a5fa') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 360);
  ctx.fillStyle = accent;
  ctx.fillRect(24, 24, 464, 36);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Store Preview · Wireframe', 36, 48);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(24, 80, 200, 140);
  ctx.fillRect(244, 80, 244, 60);
  ctx.fillRect(244, 156, 116, 64);
  ctx.fillRect(372, 156, 116, 64);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(24, 240, 464, 90);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeDirectoryTexture(floors) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.97)';
  roundRect(ctx, 8, 8, 496, 624, 16);
  ctx.fill();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 4;
  roundRect(ctx, 8, 8, 496, 624, 16);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 32px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('楼层目录 Directory', 256, 56);
  ctx.textAlign = 'left';
  floors
    .slice()
    .reverse()
    .forEach((f, i) => {
      const y = 100 + i * 62;
      ctx.fillStyle = f.accent;
      ctx.beginPath();
      ctx.arc(48, y - 6, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 22px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText(f.label, 72, y);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px "PingFang SC","Microsoft YaHei",sans-serif';
      ctx.fillText((f.sceneNote || f.description).slice(0, 26), 72, y + 22);
    });
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function makeLogoWallTexture(title, tagline) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#e0f2fe');
  grad.addColorStop(0.5, '#f0f9ff');
  grad.addColorStop(1, '#e0e7ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 384);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 6;
  ctx.strokeRect(16, 16, 992, 352);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 56px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 170);
  ctx.fillStyle = '#0369a1';
  ctx.font = '28px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(tagline, 512, 240);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Desk with optional dual monitors */
export function createDesk(accent = '#38bdf8', dual = false) {
  const g = new THREE.Group();
  const wood = mat('#d6c3a8', { roughness: 0.55, metalness: 0.05 });
  const metal = mat('#64748b', { metalness: 0.75, roughness: 0.3 });
  g.add(meshBox(1.5, 0.06, 0.72, wood, 0, 0.72, 0));
  for (const [x, z] of [
    [-0.65, -0.28],
    [0.65, -0.28],
    [-0.65, 0.28],
    [0.65, 0.28],
  ]) {
    g.add(meshBox(0.06, 0.7, 0.06, metal, x, 0.35, z));
  }
  const screens = [];
  const makeMon = (ox) => {
    const stand = meshBox(0.08, 0.22, 0.08, metal, ox, 0.84, -0.22);
    const bezel = meshBox(0.56, 0.36, 0.04, mat('#334155'), ox, 1.1, -0.22);
    const screen = new THREE.Mesh(
      GEO.plane,
      new THREE.MeshStandardMaterial({
        color: '#0ea5e9',
        emissive: accent,
        emissiveIntensity: 0.5,
        roughness: 0.25,
      })
    );
    screen.scale.set(0.5, 0.3, 1);
    screen.position.set(ox, 1.1, -0.198);
    g.add(stand, bezel, screen);
    screens.push(screen);
  };
  if (dual) {
    makeMon(-0.32);
    makeMon(0.32);
  } else {
    makeMon(0);
  }
  g.add(meshBox(0.44, 0.02, 0.16, mat('#475569'), 0, 0.76, 0.1));
  g.add(meshBox(0.1, 0.02, 0.14, mat('#334155'), 0.4, 0.76, 0.05));
  g.userData.screens = screens;
  return g;
}

export function createOfficeChair(color = '#64748b') {
  const g = new THREE.Group();
  const fabric = mat(color, { roughness: 0.7 });
  const metal = mat('#64748b', { metalness: 0.7, roughness: 0.35 });
  g.add(meshBox(0.4, 0.06, 0.4, fabric, 0, 0.46, 0));
  g.add(meshBox(0.4, 0.45, 0.06, fabric, 0, 0.72, -0.18));
  g.add(meshBox(0.06, 0.42, 0.06, metal, 0, 0.24, 0));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const leg = meshBox(0.28, 0.04, 0.05, metal, Math.cos(a) * 0.14, 0.04, Math.sin(a) * 0.14);
    leg.rotation.y = -a;
    g.add(leg);
  }
  return g;
}

export function createSofa(accent = '#94a3b8') {
  const g = new THREE.Group();
  const fabric = mat(accent, { roughness: 0.85 });
  g.add(meshBox(1.8, 0.35, 0.7, fabric, 0, 0.28, 0));
  g.add(meshBox(1.8, 0.55, 0.16, fabric, 0, 0.55, -0.28));
  g.add(meshBox(0.16, 0.4, 0.7, fabric, -0.82, 0.48, 0));
  g.add(meshBox(0.16, 0.4, 0.7, fabric, 0.82, 0.48, 0));
  return g;
}

export function createCoffeeTable() {
  const g = new THREE.Group();
  const wood = mat('#d6c3a8', { roughness: 0.45 });
  g.add(meshBox(0.9, 0.05, 0.5, wood, 0, 0.35, 0));
  g.add(meshBox(0.06, 0.35, 0.06, mat('#78716c', { metalness: 0.4 }), -0.35, 0.175, -0.18));
  g.add(meshBox(0.06, 0.35, 0.06, mat('#78716c', { metalness: 0.4 }), 0.35, 0.175, -0.18));
  g.add(meshBox(0.06, 0.35, 0.06, mat('#78716c', { metalness: 0.4 }), -0.35, 0.175, 0.18));
  g.add(meshBox(0.06, 0.35, 0.06, mat('#78716c', { metalness: 0.4 }), 0.35, 0.175, 0.18));
  return g;
}

export function createPlant(scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(GEO.cyl8, mat('#78716c', { roughness: 0.8 }));
  pot.scale.set(0.18, 0.22, 0.18);
  pot.position.y = 0.11;
  g.add(pot);
  const leaf = new THREE.Mesh(GEO.sphere, mat('#16a34a', { roughness: 0.85 }));
  leaf.scale.set(0.28, 0.4, 0.28);
  leaf.position.y = 0.42;
  g.add(leaf);
  const leaf2 = leaf.clone();
  leaf2.scale.set(0.2, 0.28, 0.2);
  leaf2.position.set(0.12, 0.38, 0.05);
  g.add(leaf2);
  g.scale.setScalar(scale);
  return g;
}

export function createReceptionDesk(accent = '#38bdf8') {
  const g = new THREE.Group();
  const body = mat('#e2e8f0', { roughness: 0.45, metalness: 0.1 });
  const top = mat('#f8fafc', { roughness: 0.35, metalness: 0.12 });
  g.add(meshBox(3.2, 0.95, 0.85, body, 0, 0.48, 0));
  g.add(meshBox(3.35, 0.06, 1.0, top, 0, 0.98, 0.05));
  const glow = meshBox(3.2, 0.04, 0.08, mat(accent, { emissive: accent, emissiveIntensity: 0.25 }), 0, 0.7, 0.44);
  g.add(glow);
  g.add(meshBox(0.5, 0.35, 0.04, mat('#334155', { emissive: accent, emissiveIntensity: 0.18 }), 0.9, 1.2, -0.35));
  return g;
}

export function createMeetingTable(len = 3.2, width = 1.2) {
  const g = new THREE.Group();
  const wood = mat('#c4a484', { roughness: 0.4, metalness: 0.08 });
  g.add(meshBox(len, 0.08, width, wood, 0, 0.74, 0));
  g.add(meshBox(0.12, 0.7, 0.12, mat('#57534e', { metalness: 0.4 }), -len * 0.4, 0.35, -width * 0.35));
  g.add(meshBox(0.12, 0.7, 0.12, mat('#57534e', { metalness: 0.4 }), len * 0.4, 0.35, -width * 0.35));
  g.add(meshBox(0.12, 0.7, 0.12, mat('#57534e', { metalness: 0.4 }), -len * 0.4, 0.35, width * 0.35));
  g.add(meshBox(0.12, 0.7, 0.12, mat('#57534e', { metalness: 0.4 }), len * 0.4, 0.35, width * 0.35));
  return g;
}

export function createBookshelf(accent = '#64748b') {
  const g = new THREE.Group();
  const wood = mat('#e7e5e4', { roughness: 0.6 });
  g.add(meshBox(1.2, 1.8, 0.35, wood, 0, 0.9, 0));
  for (let i = 0; i < 4; i++) {
    g.add(meshBox(1.1, 0.04, 0.32, mat('#d6d3d1'), 0, 0.35 + i * 0.4, 0.01));
    for (let j = 0; j < 3; j++) {
      const c = [accent, '#38bdf8', '#fbbf24', '#a78bfa'][(i + j) % 4];
      g.add(meshBox(0.12, 0.28, 0.22, mat(c, { roughness: 0.7 }), -0.4 + j * 0.35, 0.52 + i * 0.4, 0.02));
    }
  }
  return g;
}

export function createDisplayCase(accent = '#a78bfa') {
  const g = new THREE.Group();
  const base = mat('#e0e7ff', { roughness: 0.4, metalness: 0.15 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#e0e7ff',
    metalness: 0,
    roughness: 0.05,
    transmission: 0.7,
    thickness: 0.2,
    transparent: true,
    opacity: 0.35,
  });
  g.add(meshBox(1.1, 0.7, 0.55, base, 0, 0.35, 0));
  const cover = new THREE.Mesh(GEO.box, glass);
  cover.scale.set(1.05, 0.55, 0.5);
  cover.position.set(0, 0.95, 0);
  g.add(cover);
  // velvet tray
  g.add(meshBox(0.85, 0.04, 0.35, mat('#c4b5fd', { roughness: 0.9 }), 0, 0.72, 0));
  for (let i = 0; i < 3; i++) {
    const gem = new THREE.Mesh(GEO.sphere, mat(accent, { emissive: accent, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.4 }));
    gem.scale.setScalar(0.08);
    gem.position.set(-0.25 + i * 0.25, 0.8, 0);
    g.add(gem);
  }
  return g;
}

export function createWorkbench(accent = '#a78bfa') {
  const g = new THREE.Group();
  g.add(meshBox(1.6, 0.08, 0.8, mat('#d6c3a8', { roughness: 0.45 }), 0, 0.78, 0));
  g.add(meshBox(1.55, 0.7, 0.75, mat('#e2e8f0'), 0, 0.4, 0));
  // task lamp
  const arm = meshBox(0.04, 0.45, 0.04, mat('#94a3b8', { metalness: 0.7 }), 0.55, 1.05, -0.2);
  g.add(arm);
  const head = meshBox(0.22, 0.08, 0.14, mat(accent, { emissive: accent, emissiveIntensity: 0.25 }), 0.55, 1.28, -0.05);
  g.add(head);
  g.add(meshBox(0.5, 0.03, 0.3, mat('#5b21b6', { roughness: 0.9 }), -0.3, 0.84, 0.1));
  return g;
}

export function createCameraStand() {
  const g = new THREE.Group();
  const metal = mat('#475569', { metalness: 0.8, roughness: 0.25 });
  g.add(meshBox(0.45, 0.04, 0.45, metal, 0, 0.03, 0));
  const pole = new THREE.Mesh(GEO.cyl8, metal);
  pole.scale.set(0.05, 1.35, 0.05);
  pole.position.y = 0.7;
  g.add(pole);
  g.add(meshBox(0.28, 0.16, 0.18, mat('#334155'), 0, 1.4, 0.05));
  g.add(meshBox(0.12, 0.12, 0.2, mat('#475569'), 0, 1.4, 0.2));
  return g;
}

export function createSoftLight() {
  const g = new THREE.Group();
  const stand = mat('#64748b', { metalness: 0.6, roughness: 0.35 });
  g.add(meshBox(0.35, 0.04, 0.35, stand, 0, 0.03, 0));
  const pole = new THREE.Mesh(GEO.cyl8, stand);
  pole.scale.set(0.04, 1.2, 0.04);
  pole.position.y = 0.62;
  g.add(pole);
  const panel = meshBox(0.7, 0.9, 0.06, mat('#fffbeb', { emissive: '#fde68a', emissiveIntensity: 0.35 }), 0, 1.45, 0);
  g.add(panel);
  return g;
}

export function createBackdrop(accent = '#e879f9') {
  const g = new THREE.Group();
  g.add(meshBox(3.2, 2.2, 0.06, mat('#f5f3ff'), 0, 1.15, 0));
  g.add(meshBox(3.3, 0.08, 0.08, mat('#64748b', { metalness: 0.5 }), 0, 2.3, 0));
  const stripe = meshBox(3.0, 0.08, 0.04, mat(accent, { emissive: accent, emissiveIntensity: 0.18 }), 0, 0.4, 0.04);
  g.add(stripe);
  return g;
}

export function createBoxStack() {
  const g = new THREE.Group();
  const colors = ['#a8a29e', '#78716c', '#d6d3d1'];
  g.add(meshBox(0.55, 0.35, 0.45, mat(colors[0]), 0, 0.18, 0));
  g.add(meshBox(0.45, 0.28, 0.4, mat(colors[1]), 0.1, 0.5, 0.05));
  g.add(meshBox(0.35, 0.22, 0.3, mat(colors[2]), -0.05, 0.75, -0.05));
  return g;
}

export function createShippingStation(accent = '#34d399') {
  const g = new THREE.Group();
  g.add(meshBox(1.4, 0.08, 0.8, mat('#d6d3d1'), 0, 0.85, 0));
  g.add(meshBox(1.35, 0.8, 0.75, mat('#e7e5e4'), 0, 0.42, 0));
  const tape = meshBox(0.35, 0.12, 0.2, mat(accent, { emissive: accent, emissiveIntensity: 0.15 }), 0.35, 0.96, 0.1);
  g.add(tape);
  const boxes = createBoxStack();
  boxes.position.set(-0.9, 0, 0.1);
  g.add(boxes);
  return g;
}

export function createWhiteboard(texture) {
  const g = new THREE.Group();
  g.add(meshBox(2.4, 1.5, 0.06, mat('#e2e8f0', { roughness: 0.6 }), 0, 1.3, 0));
  g.add(meshBox(2.5, 1.6, 0.04, mat('#475569', { metalness: 0.4 }), 0, 1.3, -0.04));
  if (texture) {
    const plane = new THREE.Mesh(
      GEO.plane,
      new THREE.MeshBasicMaterial({ map: texture, transparent: false })
    );
    plane.scale.set(2.2, 1.3, 1);
    plane.position.set(0, 1.3, 0.04);
    g.add(plane);
  }
  return g;
}

export function createDashboardWall(accent = '#fb7185') {
  const g = new THREE.Group();
  g.add(meshBox(4.2, 2.0, 0.08, mat('#f1f5f9'), 0, 1.4, 0));
  const chart = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({ map: makeChartTexture(accent) })
  );
  chart.scale.set(3.6, 1.6, 1);
  chart.position.set(0, 1.4, 0.05);
  g.add(chart);
  g.userData.screen = chart;
  return g;
}

export function createWallMonitor(accent, w = 1.2, h = 0.75) {
  const g = new THREE.Group();
  g.add(meshBox(w + 0.08, h + 0.08, 0.05, mat('#e2e8f0'), 0, 0, 0));
  const screen = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: accent,
      emissiveIntensity: 0.22,
      roughness: 0.35,
    })
  );
  screen.scale.set(w, h, 1);
  screen.position.z = 0.03;
  g.add(screen);
  g.userData.screen = screen;
  return g;
}

export function createElevatorDoors(accent = '#94a3b8') {
  const g = new THREE.Group();
  const frame = mat('#64748b', { metalness: 0.8, roughness: 0.25 });
  const door = mat('#cbd5e1', { metalness: 0.7, roughness: 0.3 });
  g.add(meshBox(1.5, 2.2, 0.12, frame, 0, 1.1, 0));
  g.add(meshBox(0.65, 2.0, 0.06, door, -0.34, 1.1, 0.08));
  g.add(meshBox(0.65, 2.0, 0.06, door, 0.34, 1.1, 0.08));
  g.add(meshBox(0.35, 0.08, 0.04, mat(accent, { emissive: accent, emissiveIntensity: 0.5 }), 0, 2.05, 0.1));
  return g;
}

export function createPantryNook() {
  const g = new THREE.Group();
  g.name = 'pantry';
  // 柜体 + 台面
  g.add(meshBox(1.6, 1.0, 0.5, mat('#e2e8f0'), 0, 0.5, 0));
  g.add(meshBox(1.7, 0.05, 0.55, mat('#d6c3a8'), 0, 1.02, 0));
  // 咖啡机
  g.add(meshBox(0.28, 0.35, 0.22, mat('#334155', { metalness: 0.4 }), -0.45, 1.22, 0));
  g.add(meshBox(0.18, 0.06, 0.16, mat('#0ea5e9', { emissive: '#38bdf8', emissiveIntensity: 0.25 }), -0.45, 1.42, 0.02));
  // 杯子
  const cup = new THREE.Mesh(GEO.cyl8, mat('#f97316', { roughness: 0.5 }));
  cup.scale.set(0.08, 0.12, 0.08);
  cup.position.set(0.1, 1.14, 0.05);
  g.add(cup);
  const cup2 = cup.clone();
  cup2.material = mat('#22d3ee', { roughness: 0.5 });
  cup2.position.set(0.28, 1.14, -0.05);
  g.add(cup2);
  // 零食盒 / 水壶
  g.add(meshBox(0.22, 0.16, 0.18, mat('#fbbf24'), 0.55, 1.14, 0));
  const kettle = new THREE.Mesh(GEO.cyl8, mat('#94a3b8', { metalness: 0.55, roughness: 0.35 }));
  kettle.scale.set(0.12, 0.22, 0.12);
  kettle.position.set(-0.1, 1.2, -0.05);
  g.add(kettle);
  // 墙饰：茶水间牌
  const sign = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['茶水间', 'Pantry'], '#f97316', { w: 384, h: 160 }),
      transparent: true,
    })
  );
  sign.scale.set(0.9, 0.38, 1);
  sign.position.set(0, 1.7, 0.28);
  g.add(sign);
  const pot = createPlant(0.55);
  pot.position.set(0.55, 1.02, -0.15);
  g.add(pot);
  return g;
}

/** 休息区地标（地毯 + 标识） */
export function createRestZoneMarker(accent = '#38bdf8') {
  const g = new THREE.Group();
  g.name = 'rest-zone';
  const rug = new THREE.Mesh(
    new THREE.CircleGeometry(1.35, 28),
    new THREE.MeshStandardMaterial({ color: '#e0f2fe', roughness: 0.95 })
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.01;
  g.add(rug);
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(1.25, 1.35, 36),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);
  const sign = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['休息区', 'Lounge'], accent, { w: 384, h: 160 }),
      transparent: true,
    })
  );
  sign.scale.set(1.1, 0.45, 1);
  sign.position.set(0, 1.5, -1.1);
  g.add(sign);
  return g;
}

/** 可更新的 BTC 行情板（公开行情 / 降级文案） */
export function createBtcBoard(w = 1.6, h = 1.0) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const paint = (info) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(0, 0, 512, 8);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 28px "Segoe UI","PingFang SC",sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(info.title || 'BTC / USD', 28, 52);
    ctx.fillStyle = info.ok ? '#4ade80' : '#fbbf24';
    ctx.font = 'bold 44px "Segoe UI",sans-serif';
    ctx.fillText(String(info.line1 || '—').slice(0, 28), 28, 130);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '22px "PingFang SC","Segoe UI",sans-serif';
    ctx.fillText(String(info.line2 || '').slice(0, 36), 28, 180);
    ctx.fillStyle = '#64748b';
    ctx.font = '18px "PingFang SC",sans-serif';
    ctx.fillText('公开市场 · 无交易账户 · 仅展示', 28, 250);
    ctx.fillText('演示页不会连接任何交易所账户', 28, 280);
    tex.needsUpdate = true;
  };
  paint({ title: 'BTC / USD', line1: '加载中…', line2: '连接公开接口', ok: false });
  const frame = mat('#334155', { metalness: 0.4, roughness: 0.4 });
  const g = new THREE.Group();
  g.add(meshBox(w + 0.08, h + 0.08, 0.06, frame, 0, 0, 0));
  const screen = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({ map: tex })
  );
  screen.scale.set(w, h, 1);
  screen.position.z = 0.04;
  g.add(screen);
  g.userData = { type: 'btc-board', paint, texture: tex, screen };
  return g;
}

export function createPartition(h = 1.25, len = 2.5, accent = '#94a3b8') {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#e2e8f0',
    metalness: 0.02,
    roughness: 0.12,
    transmission: 0.6,
    thickness: 0.12,
    transparent: true,
    opacity: 0.28,
  });
  const panel = new THREE.Mesh(GEO.box, glass);
  panel.scale.set(0.06, h, len);
  panel.position.y = h / 2;
  g.add(panel);
  g.add(meshBox(0.08, 0.06, len + 0.05, mat('#64748b', { metalness: 0.6 }), 0, h, 0));
  return g;
}

export function createCeilingLights(parent, w, d, y, accent) {
  const lightMat = mat('#ffffff', { emissive: '#fff7ed', emissiveIntensity: 0.55, roughness: 0.45 });
  const cols = 3;
  const rows = 2;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -w * 0.28 + i * ((w * 0.56) / (cols - 1 || 1));
      const z = -d * 0.22 + j * ((d * 0.44) / (rows - 1 || 1));
      const panel = meshBox(0.55, 0.04, 0.35, lightMat, x, y, z);
      parent.add(panel);
      // thin accent strip
      parent.add(meshBox(0.55, 0.015, 0.02, mat(accent, { emissive: accent, emissiveIntensity: 0.12 }), x, y - 0.03, z + 0.18));
    }
  }
}

export function createFloorPlaque(label, accent) {
  const tex = makeSignTexture([label, 'Floor'], accent, { w: 384, h: 160 });
  const g = new THREE.Group();
  const plate = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  plate.scale.set(1.1, 0.45, 1);
  g.add(plate);
  return g;
}

export function createNameplate(name, role, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  roundRect(ctx, 8, 8, 496, 112, 14);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, 8, 8, 496, 112, 14);
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(name.slice(0, 20), 256, 58);
  ctx.fillStyle = accent;
  ctx.font = '24px "PingFang SC","Microsoft YaHei",sans-serif';
  ctx.fillText(role, 256, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const plate = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({ map: tex, transparent: true })
  );
  plate.scale.set(1.05, 0.26, 1);
  return plate;
}

export function createSampleTray(accent = '#fbbf24') {
  const g = new THREE.Group();
  g.add(meshBox(0.7, 0.04, 0.4, mat('#e7e5e4'), 0, 0.02, 0));
  g.add(meshBox(0.62, 0.02, 0.32, mat('#b45309', { roughness: 0.9 }), 0, 0.05, 0));
  for (let i = 0; i < 4; i++) {
    const gem = new THREE.Mesh(GEO.sphere, mat(accent, { emissive: accent, emissiveIntensity: 0.4, metalness: 0.35 }));
    gem.scale.setScalar(0.05);
    gem.position.set(-0.2 + i * 0.13, 0.1, (i % 2) * 0.06 - 0.03);
    g.add(gem);
  }
  return g;
}

export function createDeviceStand() {
  const g = new THREE.Group();
  g.add(meshBox(0.5, 0.04, 0.35, mat('#e2e8f0'), 0, 0.02, 0));
  // phone
  g.add(meshBox(0.12, 0.22, 0.02, mat('#334155', { emissive: '#38bdf8', emissiveIntensity: 0.18 }), -0.12, 0.16, 0));
  // tablet
  g.add(meshBox(0.22, 0.3, 0.02, mat('#475569', { emissive: '#60a5fa', emissiveIntensity: 0.15 }), 0.12, 0.2, 0));
  return g;
}

export function createPlanterBox(w = 1.2) {
  const g = new THREE.Group();
  g.add(meshBox(w, 0.45, 0.45, mat('#d6d3d1', { roughness: 0.7 }), 0, 0.22, 0));
  g.add(meshBox(w - 0.1, 0.08, 0.35, mat('#365314', { roughness: 0.9 }), 0, 0.48, 0));
  for (let i = 0; i < 3; i++) {
    const p = createPlant(0.7);
    p.position.set(-w * 0.3 + i * (w * 0.3), 0.48, 0);
    g.add(p);
  }
  return g;
}
