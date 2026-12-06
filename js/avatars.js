import * as THREE from 'three';
import { createDesk, createOfficeChair, createNameplate, mat } from './furniture.js';
import { STATUS_DEFS } from './data.js';

const GEO = {
  head: new THREE.SphereGeometry(0.18, 16, 14),
  hairCap: new THREE.SphereGeometry(0.19, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  torso: new THREE.BoxGeometry(0.36, 0.48, 0.22),
  pelvis: new THREE.BoxGeometry(0.34, 0.16, 0.2),
  arm: new THREE.CapsuleGeometry(0.055, 0.28, 4, 8),
  leg: new THREE.CapsuleGeometry(0.07, 0.36, 4, 8),
  shoe: new THREE.BoxGeometry(0.12, 0.06, 0.2),
  hand: new THREE.SphereGeometry(0.05, 8, 8),
};

/** 可辨认的低多边形人物：身体、服装、发型、配饰与状态灯 */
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

  const pelvis = new THREE.Mesh(GEO.pelvis, suit);
  pelvis.position.y = 0.58;
  g.add(pelvis);

  const torso = new THREE.Mesh(GEO.torso, suit);
  torso.position.y = 0.9;
  g.add(torso);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.04), accent);
  scarf.position.set(0, 0.95, 0.12);
  g.add(scarf);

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

  const head = new THREE.Mesh(GEO.head, skin);
  head.position.y = 1.28;
  g.add(head);

  const hairMesh = new THREE.Mesh(GEO.hairCap, hair);
  hairMesh.position.y = 1.34;
  g.add(hairMesh);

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

  // 头顶状态灯
  const statusKey = agent.statusKey || 'idle';
  const statusColor = STATUS_DEFS[statusKey]?.color || floorAccent || o.accent;
  const badge = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 12, 10),
    new THREE.MeshStandardMaterial({
      color: statusColor,
      emissive: statusColor,
      emissiveIntensity: 0.65,
      roughness: 0.35,
    })
  );
  badge.position.y = 1.62;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.11, 0.015, 8, 20),
    new THREE.MeshBasicMaterial({ color: statusColor, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 1.62;
  badge.userData.ring = ring;
  // 需要帮助时的感叹号
  const helpMark = makeHelpSprite();
  helpMark.position.y = 1.82;
  helpMark.visible = statusKey === 'help';
  badge.userData.helpMark = helpMark;
  g.add(badge, ring, helpMark);
  g.userData.statusBadge = badge;

  g.userData.baseY = 0;
  g.userData.phase = Math.random() * Math.PI * 2;
  g.userData.statusKey = statusKey;

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 1.55, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.75;
  hit.userData = g.userData;
  g.add(hit);

  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.22, 0.32, 32),
    new THREE.MeshBasicMaterial({
      color: statusColor,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.02;
  g.add(groundRing);
  g.userData.groundRing = groundRing;

  if (agent.reserved) {
    const dash = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.4, 24),
      new THREE.MeshBasicMaterial({
        color: '#94a3b8',
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
      })
    );
    dash.rotation.x = -Math.PI / 2;
    dash.position.y = 0.025;
    g.add(dash);
  }

  return g;
}

function makeHelpSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f97316';
  ctx.beginPath();
  ctx.arc(32, 32, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 40px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 32, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const matSprite = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const spr = new THREE.Sprite(matSprite);
  spr.scale.set(0.28, 0.28, 1);
  return spr;
}

/** 标准工位：桌 + 椅 + 铭牌挂点 */
export function createWorkstation(agent, accent, dual = false) {
  const group = new THREE.Group();
  group.name = `desk:${agent.id}`;
  group.userData = { type: 'desk', agentId: agent.id };

  const desk = createDesk(accent, dual);
  group.add(desk);

  const chair = createOfficeChair(agent.reserved ? '#64748b' : '#94a3b8');
  chair.position.set(0, 0, 0.58);
  group.add(chair);

  const plate = createNameplate(agent.name, agent.role, accent);
  plate.position.set(0, 1.55, 0.15);
  plate.userData = { type: 'agent', agentId: agent.id, floorId: agent._floorId };
  plate.name = 'nameplate';
  group.add(plate);

  if (agent.reserved) {
    const reserved = createNameplate('预留接入', 'Reserved', '#94a3b8');
    reserved.position.set(0, 1.85, 0.15);
    group.add(reserved);
  }

  group.userData.screens = desk.userData.screens || [];
  group.userData.plate = plate;
  return group;
}

export {
  createNameplate,
  makeSignTexture,
  makeLogoWallTexture,
  makeDirectoryTexture,
} from './furniture.js';

export function createFloorSignTexture(label, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 640, 160);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  const r = 18;
  ctx.beginPath();
  ctx.moveTo(10 + r, 20);
  ctx.arcTo(630, 20, 630, 140, r);
  ctx.arcTo(630, 140, 10, 140, r);
  ctx.arcTo(10, 140, 10, 20, r);
  ctx.arcTo(10, 20, 630, 20, r);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 48px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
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
  grad.addColorStop(0, 'rgba(224, 242, 254, 0.35)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(1, 'rgba(224, 242, 254, 0.35)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  const r = 24;
  ctx.moveTo(20 + r, 40);
  ctx.arcTo(1004, 40, 1004, 216, r);
  ctx.arcTo(1004, 216, 20, 216, r);
  ctx.arcTo(20, 216, 20, 40, r);
  ctx.arcTo(20, 40, 1004, 40, r);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 58px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 512, 150);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
