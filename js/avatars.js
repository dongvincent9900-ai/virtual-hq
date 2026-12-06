import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { createDesk, createOfficeChair, createNameplate, mat } from './furniture.js';
import { STATUS_DEFS } from './data.js';
import { captureBindPose, createCharacterClips, pickAnimName } from './character-anims.js';

/** agentId → 本地 vendor 的 Quaternius GLB（CC0） */
export const CHARACTER_FILES = {
  niujinjin: './models/characters/niujinjin.glb',
  'selection-assistant': './models/characters/selection.glb',
  'builder-assistant': './models/characters/builder.glb',
  'creative-assistant': './models/characters/creative.glb',
  'ads-assistant': './models/characters/ads.glb',
  'ops-assistant': './models/characters/ops.glb',
  'diamonds-assistant': './models/characters/diamonds.glb',
  'codex-reserved': './models/characters/codex.glb',
  guide: './models/characters/guide.glb',
};

const TARGET_HEIGHT = 1.72;
const library = new Map(); // agentId -> { scene }
let loadPromise = null;

export function preloadCharacters(onProgress) {
  if (loadPromise) return loadPromise;
  const loader = new GLTFLoader();
  const entries = Object.entries(CHARACTER_FILES);
  let done = 0;
  loadPromise = Promise.all(
    entries.map(async ([id, url]) => {
      const gltf = await loader.loadAsync(url);
      // 统一朝向：Quaternius 模型通常面朝 +Z 或 -Z，规范化
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      library.set(id, { scene: root });
      done += 1;
      onProgress?.(done, entries.length, id);
    })
  ).then(() => library);
  return loadPromise;
}

function findBone(root, name) {
  let found = null;
  root.traverse((o) => {
    if (found) return;
    if (o.isBone && o.name === name) found = o;
    if (!o.isBone && o.name === name && o.children?.length) {
      // armature node
    }
  });
  if (found) return found;
  root.traverse((o) => {
    if (!found && o.name === name) found = o;
  });
  return found;
}

function tintCharacter(root, agent) {
  const accent = new THREE.Color(agent.outfit?.accent || '#38bdf8');
  const suit = new THREE.Color(agent.outfit?.suit || '#1e293b');
  const hairWanted = agent.outfit?.hair ? new THREE.Color(agent.outfit.hair) : null;
  const skinWanted = agent.outfit?.skin ? new THREE.Color(agent.outfit.skin) : null;
  const reserved = !!agent.reserved;

  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((m, idx) => {
      if (!m?.color) return;
      const name = (m.name || obj.name || '').toLowerCase();
      const isSkin = name.includes('skin');
      const isEye = name.includes('eye') && !name.includes('brow');
      const isHair =
        name.includes('hair') || name.includes('moustache') || name.includes('eyebrow');
      const isMetalish = name.includes('black') && name.includes('shoe');

      // clone material so characters don't share tint
      const nm = m.clone();
      if (Array.isArray(obj.material)) obj.material[idx] = nm;
      else obj.material = nm;

      if (isSkin && skinWanted) {
        nm.color.copy(skinWanted);
      } else if (isHair && hairWanted) {
        nm.color.copy(hairWanted);
      } else if (isEye) {
        // keep
      } else if (reserved) {
        nm.color.lerp(new THREE.Color('#94a3b8'), 0.55);
        nm.opacity = 0.92;
        nm.transparent = true;
      } else if (
        name.includes('yellow') ||
        name.includes('vest') ||
        name.includes('white') ||
        name.includes('grey') ||
        name.includes('gray') ||
        name.includes('brown') ||
        name.includes('worker') ||
        name.includes('suit') ||
        name.includes('cloth') ||
        name.includes('shirt') ||
        name.includes('jacket') ||
        name.includes('pants') ||
        name.includes('dress') ||
        name.includes('armor') ||
        name.includes('metal') ||
        name.includes('blue') ||
        name.includes('red') ||
        name.includes('green') ||
        name.includes('purple') ||
        name.includes('orange') ||
        name.includes('pink') ||
        name.includes('sci') ||
        name.includes('space') ||
        (!isSkin && !isHair && !isEye)
      ) {
        // 服装主色靠 suit，点缀靠 accent
        if (name.includes('white') || name.includes('yellow') || name.includes('vest')) {
          nm.color.copy(accent);
          if (nm.emissive) {
            nm.emissive.copy(accent);
            nm.emissiveIntensity = 0.08;
          }
        } else if (!isMetalish) {
          const mixed = suit.clone().lerp(accent, 0.28);
          nm.color.copy(mixed);
        }
      }
      nm.needsUpdate = true;
    });
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
}

function addHeadset(root, accentHex) {
  const head = findBone(root, 'Head') || findBone(root, 'Neck');
  if (!head) return;
  // Quaternius CharacterArmature bones carry ~100× scale. Parenting meter-sized
  // meshes to Head without compensation blew them up into sky-sized "floaters"
  // (silver torus band + cyan ear cups) around the rooftop.
  head.updateWorldMatrix(true, false);
  const boneScale = new THREE.Vector3();
  head.getWorldScale(boneScale);
  const inv = 1 / Math.max(boneScale.x, 1e-4);

  const accent = mat(accentHex, { emissive: accentHex, emissiveIntensity: 0.35 });
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.012, 8, 20, Math.PI),
    mat('#94a3b8', { metalness: 0.6, roughness: 0.3 })
  );
  band.rotation.z = Math.PI / 2;
  band.position.set(0, 0.06 * inv, 0);
  band.scale.setScalar(inv);
  const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), accent);
  cupL.rotation.z = Math.PI / 2;
  cupL.position.set(-0.09 * inv, 0.02 * inv, 0);
  cupL.scale.setScalar(inv);
  const cupR = cupL.clone();
  cupR.position.x = 0.09 * inv;
  head.add(band, cupL, cupR);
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
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  spr.scale.set(0.28, 0.28, 1);
  return spr;
}

function attachStatusVisuals(g, agent, floorAccent) {
  const statusKey = agent.statusKey || 'idle';
  const statusColor = STATUS_DEFS[statusKey]?.color || floorAccent || agent.outfit?.accent;

  const badge = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 12, 10),
    new THREE.MeshStandardMaterial({
      color: statusColor,
      emissive: statusColor,
      emissiveIntensity: 0.7,
      roughness: 0.35,
    })
  );
  badge.position.y = TARGET_HEIGHT + 0.12;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.1, 0.014, 8, 20),
    new THREE.MeshBasicMaterial({ color: statusColor, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = TARGET_HEIGHT + 0.12;
  badge.userData.ring = ring;
  const helpMark = makeHelpSprite();
  helpMark.position.y = TARGET_HEIGHT + 0.32;
  helpMark.visible = statusKey === 'help';
  badge.userData.helpMark = helpMark;
  g.add(badge, ring, helpMark);
  g.userData.statusBadge = badge;
  g.userData.statusKey = statusKey;

  const groundRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.38, 32),
    new THREE.MeshBasicMaterial({
      color: statusColor,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
    })
  );
  groundRing.rotation.x = -Math.PI / 2;
  groundRing.position.y = 0.02;
  g.add(groundRing);
  g.userData.groundRing = groundRing;

  if (agent.reserved) {
    const dash = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.46, 24),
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
}

function setupMixer(g, agent) {
  const modelRoot = g.userData.modelRoot || g;
  // 先停在绑定姿势上采样，再生成「bind × delta」动画
  const bind = captureBindPose(modelRoot);
  const clips = createCharacterClips(bind);
  const mixer = new THREE.AnimationMixer(modelRoot);
  const actions = {};
  for (const [name, clip] of Object.entries(clips)) {
    actions[name] = mixer.clipAction(clip);
    actions[name].enabled = true;
    actions[name].setEffectiveWeight(1);
  }
  g.userData.mixer = mixer;
  g.userData.actions = actions;
  g.userData.currentAnim = null;

  g.userData.playAnim = (name, fade = 0.22) => {
    const next = actions[name] || actions.idle;
    if (!next) return;
    if (g.userData.currentAnimName === name && next.isRunning() && next.getEffectiveWeight() > 0.9) return;
    const prev = g.userData.currentAnim;
    next.enabled = true;
    next.reset();
    next.setEffectiveTimeScale(name === 'walk' ? 1.2 : 1);
    next.setLoop(THREE.LoopRepeat, Infinity);
    next.setEffectiveWeight(1);
    // 停掉其它动作，避免权重打架导致骨骼不动
    for (const [key, act] of Object.entries(actions)) {
      if (act === next) continue;
      if (prev && act === prev && fade > 0) {
        act.fadeOut(fade);
      } else {
        act.stop();
        act.setEffectiveWeight(0);
      }
    }
    if (prev && prev !== next && prev.isRunning() && fade > 0) {
      next.fadeIn(fade);
    }
    next.play();
    g.userData.currentAnim = next;
    g.userData.currentAnimName = name;
  };

  g.userData.syncAnim = () => {
    const walking = !!g.userData.walking;
    const name = pickAnimName({
      walking,
      statusKey: g.userData.statusKey || agent.statusKey,
      pose: agent.pose,
    });
    g.userData.playAnim(name);
  };

  g.userData.syncAnim();
}

/**
 * 创建游戏角色质感的 Bot（需先 preloadCharacters）。
 * 失败时回退到简易胶囊人，避免整页空白。
 */
export function createAgentAvatar(agent, floorAccent) {
  const g = new THREE.Group();
  g.name = `agent:${agent.id}`;
  g.userData = { type: 'agent', agentId: agent.id, floorId: agent._floorId };

  const entry = library.get(agent.id);
  if (!entry) {
    console.warn('[avatars] character not preloaded:', agent.id);
    return createFallbackAvatar(agent, floorAccent, g);
  }

  const model = cloneSkinned(entry.scene);
  model.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // 归一化高度（部分 Quaternius GLB 带 CharacterArmature×100，bbox 可能 NaN）
  model.scale.set(1, 1, 1);
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  let height = size.y;
  if (!Number.isFinite(height) || height < 1e-4) {
    // 常见：Armature 缩放 100 → 先压到 0.01 再量
    model.scale.setScalar(0.01);
    model.updateMatrixWorld(true);
    box.setFromObject(model);
    box.getSize(size);
    height = size.y;
  }
  if (!Number.isFinite(height) || height < 1e-4) height = 1.7;
  const s = TARGET_HEIGHT / height;
  model.scale.multiplyScalar(Number.isFinite(s) && s > 0 ? s : 1);
  model.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(model);
  const minY = box2.min.y;
  model.position.y = Number.isFinite(minY) ? -minY : 0; // 脚底贴地

  // Quaternius 常面朝 +Z；场景里角色多朝向由 placeAgent 设 rotation.y
  tintCharacter(model, agent);
  if (agent.outfit?.accessory === 'headset') {
    addHeadset(model, agent.outfit.accent || floorAccent);
  }

  g.add(model);
  g.userData.modelRoot = model;
  g.userData.baseY = 0;
  g.userData.phase = Math.random() * Math.PI * 2;

  attachStatusVisuals(g, agent, floorAccent);
  setupMixer(g, agent);

  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, TARGET_HEIGHT, 0.55),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = TARGET_HEIGHT / 2;
  hit.userData = g.userData;
  g.add(hit);

  return g;
}

function createFallbackAvatar(agent, floorAccent, g) {
  // 简易但有头身比例的备用体，避免加载失败时回到大方块头
  const o = agent.outfit;
  const skin = mat(o.skin, { roughness: 0.65 });
  const suit = mat(o.suit, { roughness: 0.45 });
  const accent = mat(o.accent, { emissive: o.accent, emissiveIntensity: 0.2 });
  const hair = mat(o.hair, { roughness: 0.85 });

  const hips = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.18, 4, 8), suit);
  hips.position.y = 0.85;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.28, 4, 10), suit);
  torso.position.y = 1.2;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 14), skin);
  head.position.y = 1.55;
  const hairMesh = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hair);
  hairMesh.position.y = 1.6;
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), suit);
  legL.position.set(-0.08, 0.4, 0);
  const legR = legL.clone();
  legR.position.x = 0.08;
  const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.32, 4, 8), suit);
  armL.position.set(-0.24, 1.2, 0);
  const armR = armL.clone();
  armR.position.x = 0.24;
  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.04), accent);
  scarf.position.set(0, 1.25, 0.12);
  // eyes
  const eyeMat = mat('#0f172a');
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat);
  eyeL.position.set(-0.045, 1.56, 0.11);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.045;
  g.add(hips, torso, head, hairMesh, legL, legR, armL, armR, scarf, eyeL, eyeR);
  g.userData.baseY = 0;
  g.userData.phase = Math.random() * Math.PI * 2;
  attachStatusVisuals(g, agent, floorAccent);
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.7, 0.45),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.position.y = 0.85;
  hit.userData = g.userData;
  g.add(hit);
  // fake anim API
  g.userData.playAnim = () => {};
  g.userData.syncAnim = () => {};
  g.userData.mixer = null;
  return g;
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
  // Channel-letter style for rooftop fascia (e.g. "YAO STUDIO") — transparent bg, white glyphs.
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 1024, 128);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = String(title || 'YAO STUDIO').toUpperCase();
  ctx.font = '700 72px "Segoe UI", "Helvetica Neue", Arial, sans-serif';
  // soft depth
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillText(label, 514, 86);
  // main fill
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(label, 512, 82);
  // thin accent underline
  const metrics = ctx.measureText(label);
  const tw = Math.min(metrics.width, 880);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(512 - tw / 2, 122, tw, 5);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
