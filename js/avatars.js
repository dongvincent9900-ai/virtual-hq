import * as THREE from 'three';

const GEO = {
  head: new THREE.SphereGeometry(0.18, 16, 14),
  hairCap: new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  torso: new THREE.BoxGeometry(0.36, 0.48, 0.22),
  pelvis: new THREE.BoxGeometry(0.34, 0.16, 0.2),
  arm: new THREE.CapsuleGeometry(0.055, 0.28, 4, 8),
  leg: new THREE.CapsuleGeometry(0.07, 0.36, 4, 8),
  shoe: new THREE.BoxGeometry(0.12, 0.06, 0.2),
  hand: new THREE.SphereGeometry(0.05, 8, 8),
  monitor: new THREE.BoxGeometry(0.55, 0.35, 0.04),
  screen: new THREE.PlaneGeometry(0.48, 0.28),
  desk: new THREE.BoxGeometry(1.4, 0.06, 0.7),
  deskLeg: new THREE.BoxGeometry(0.06, 0.55, 0.06),
  chairSeat: new THREE.BoxGeometry(0.38, 0.06, 0.38),
  chairBack: new THREE.BoxGeometry(0.38, 0.42, 0.05),
  plantPot: new THREE.CylinderGeometry(0.08, 0.1, 0.12, 10),
  plantLeaf: new THREE.SphereGeometry(0.12, 8, 8),
};

function mat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.05,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
  });
}

/** 可辨认的低多边形人物：身体、服装、发型与配饰区分 */
export function createAgentAvatar(agent, floorAccent) {
  const g = new THREE.Group();
  g.name = `agent:${agent.id}`;
  g.userData = { type: 'agent', agentId: agent.id, floorId: agent._floorId };

  const o = agent.outfit;
  const skin = mat(o.skin, { roughness: 0.7 });
  const suit = mat(o.suit, { roughness: 0.45 });
  const accent = mat(o.accent, { roughness: 0.4, emissive: o.accent, emissiveIntensity: 0.15 });
  const hair = mat(o.hair, { roughness: 0.85 });
  const shoes = mat('#111827');

  // 腿
  const leftLeg = new THREE.Mesh(GEO.leg, suit);
  leftLeg.position.set(-0.1, 0.28, 0);
  const rightLeg = new THREE.Mesh(GEO.leg, suit);
  rightLeg.position.set(0.1, 0.28, 0);
  g.add(leftLeg, rightLeg);

  const leftShoe = new THREE.Mesh(GEO.shoe, shoes);
  leftShoe.position.set(-0.1, 0.03, 0.02);
  const rightShoe = new THREE.Mesh(GEO.shoe, shoes);
  rightShoe.position.set(0.1, 0.03, 0.02);
  g.add(leftShoe, rightShoe);

  // 骨盆与躯干
  const pelvis = new THREE.Mesh(GEO.pelvis, suit);
  pelvis.position.y = 0.58;
  g.add(pelvis);

  const torso = new THREE.Mesh(GEO.torso, suit);
  torso.position.y = 0.9;
  g.add(torso);

  // 领口/领带色带
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.04), accent);
  scarf.position.set(0, 0.95, 0.12);
  g.add(scarf);

  // 手臂
  const leftArm = new THREE.Mesh(GEO.arm, suit);
  const rightArm = new THREE.Mesh(GEO.arm, suit);
  const leftHand = new THREE.Mesh(GEO.hand, skin);
  const rightHand = new THREE.Mesh(GEO.hand, skin);

  if (agent.pose === 'typing') {
    leftArm.rotation.x = -1.1;
    rightArm.rotation.x = -1.1;
    leftArm.position.set(-0.24, 0.85, 0.12);
    rightArm.position.set(0.24, 0.85, 0.12);
    leftHand.position.set(-0.24, 0.68, 0.28);
    rightHand.position.set(0.24, 0.68, 0.28);
  } else if (agent.pose === 'reviewing') {
    leftArm.rotation.x = -0.6;
    rightArm.rotation.x = -1.3;
    leftArm.position.set(-0.26, 0.88, 0.05);
    rightArm.position.set(0.22, 0.82, 0.18);
    leftHand.position.set(-0.26, 0.72, 0.18);
    rightHand.position.set(0.22, 0.62, 0.32);
  } else if (agent.pose === 'presenting') {
    leftArm.rotation.x = -0.3;
    rightArm.rotation.x = -2.0;
    leftArm.position.set(-0.26, 0.9, 0);
    rightArm.position.set(0.22, 1.05, 0.1);
    leftHand.position.set(-0.26, 0.72, 0.08);
    rightHand.position.set(0.22, 1.28, 0.18);
  } else {
    leftArm.rotation.x = 0.15;
    rightArm.rotation.x = 0.15;
    leftArm.position.set(-0.26, 0.88, 0);
    rightArm.position.set(0.26, 0.88, 0);
    leftHand.position.set(-0.26, 0.68, 0.02);
    rightHand.position.set(0.26, 0.68, 0.02);
  }
  g.add(leftArm, rightArm, leftHand, rightHand);

  // 头与发型
  const head = new THREE.Mesh(GEO.head, skin);
  head.position.y = 1.28;
  g.add(head);

  const hairMesh = new THREE.Mesh(GEO.hairCap, hair);
  hairMesh.position.y = 1.34;
  g.add(hairMesh);

  // 侧发/刘海差异
  if (agent.id.includes('creative') || agent.id.includes('niujinjin')) {
    const bang = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.1), hair);
    bang.position.set(0, 1.38, 0.12);
    g.add(bang);
  }
  if (agent.id.includes('ads') || agent.id.includes('selection')) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), hair);
    bun.position.set(0, 1.48, -0.05);
    g.add(bun);
  }

  // 头戴式耳机（协调员）
  if (o.accessory === 'headset') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.02, 8, 24, Math.PI),
      mat('#94a3b8', { metalness: 0.6, roughness: 0.3 })
    );
    band.rotation.z = Math.PI / 2;
    band.position.y = 1.32;
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 12), accent);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.2, 1.28, 0);
    const cupR = cupL.clone();
    cupR.position.x = 0.2;
    g.add(band, cupL, cupR);
  }

  // 轻微呼吸动画标记
  g.userData.baseY = 0;
  g.userData.phase = Math.random() * Math.PI * 2;

  // 拾取用隐形包围盒
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.55, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.75;
  hit.userData = g.userData;
  g.add(hit);

  // 脚下光环
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.32, 32),
    new THREE.MeshBasicMaterial({
      color: floorAccent || o.accent,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  g.add(ring);

  return g;
}

export function createWorkstation(agent, accent) {
  const group = new THREE.Group();
  group.name = `desk:${agent.id}`;
  group.userData = { type: 'desk', agentId: agent.id };

  const wood = mat('#334155', { roughness: 0.5, metalness: 0.1 });
  const metal = mat('#64748b', { metalness: 0.7, roughness: 0.35 });

  const top = new THREE.Mesh(GEO.desk, wood);
  top.position.y = 0.58;
  group.add(top);

  for (const [x, z] of [
    [-0.6, -0.28],
    [0.6, -0.28],
    [-0.6, 0.28],
    [0.6, 0.28],
  ]) {
    const leg = new THREE.Mesh(GEO.deskLeg, metal);
    leg.position.set(x, 0.275, z);
    group.add(leg);
  }

  // 显示器
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 10), metal);
  stand.position.set(0, 0.7, -0.2);
  const bezel = new THREE.Mesh(GEO.monitor, mat('#0f172a'));
  bezel.position.set(0, 0.95, -0.2);
  const screen = new THREE.Mesh(
    GEO.screen,
    new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      emissive: accent || '#22d3ee',
      emissiveIntensity: 0.55,
      roughness: 0.2,
    })
  );
  screen.position.set(0, 0.95, -0.178);
  group.add(stand, bezel, screen);

  // 键盘
  const kb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.16), mat('#1e293b'));
  kb.position.set(0, 0.62, 0.08);
  group.add(kb);

  // 椅子
  const chair = new THREE.Group();
  const seat = new THREE.Mesh(GEO.chairSeat, mat('#1e293b'));
  seat.position.y = 0.42;
  const back = new THREE.Mesh(GEO.chairBack, mat('#0f172a'));
  back.position.set(0, 0.65, -0.18);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.38, 8), metal);
  pole.position.y = 0.22;
  chair.add(seat, back, pole);
  chair.position.set(0, 0, 0.55);
  group.add(chair);

  // 小盆栽
  const pot = new THREE.Mesh(GEO.plantPot, mat('#78716c'));
  pot.position.set(0.5, 0.67, 0.15);
  const leaf = new THREE.Mesh(GEO.plantLeaf, mat('#22c55e', { roughness: 0.8 }));
  leaf.position.set(0.5, 0.82, 0.15);
  leaf.scale.set(1, 1.3, 1);
  group.add(pot, leaf);

  // 铭牌板（纹理稍后由主程序贴图，这里放底板）
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.22),
    new THREE.MeshBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.85 })
  );
  plate.position.set(0, 1.35, 0.05);
  plate.name = 'nameplate-bg';
  group.add(plate);

  group.userData.screen = screen;
  group.userData.plate = plate;
  return group;
}

/** Canvas 铭牌：姓名 + 角色 */
export function makeNameplateTexture(name, role, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  roundRect(ctx, 8, 8, 496, 112, 16);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  roundRect(ctx, 8, 8, 496, 112, 16);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 36px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(truncate(name, 18), 256, 58);
  ctx.fillStyle = accent;
  ctx.font = '26px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(role, 256, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function truncate(s, n) {
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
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

export function createFloorSignTexture(label, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 640, 160);
  ctx.fillStyle = 'rgba(2, 6, 23, 0.75)';
  roundRect(ctx, 10, 20, 620, 120, 20);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  roundRect(ctx, 10, 20, 620, 120, 20);
  ctx.stroke();
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 52px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 320, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBuildingTitleTexture(title) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 256);
  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, 'rgba(8, 47, 73, 0.15)');
  grad.addColorStop(0.5, 'rgba(8, 47, 73, 0.85)');
  grad.addColorStop(1, 'rgba(8, 47, 73, 0.15)');
  ctx.fillStyle = grad;
  roundRect(ctx, 20, 40, 984, 176, 28);
  ctx.fill();
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 6;
  roundRect(ctx, 20, 40, 984, 176, 28);
  ctx.stroke();
  ctx.fillStyle = '#ecfeff';
  ctx.font = 'bold 64px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 150);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
