import * as THREE from 'three';
import { FLOORS, BUILDING_NAME } from './data.js';
import {
  createAgentAvatar,
  createWorkstation,
  makeNameplateTexture,
  createFloorSignTexture,
  createBuildingTitleTexture,
} from './avatars.js';

export const FLOOR_HEIGHT = 3.2;
export const BUILDING_W = 12;
export const BUILDING_D = 9;

function glassMat(color = '#7dd3fc', opacity = 0.18) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.05,
    roughness: 0.08,
    transmission: 0.85,
    thickness: 0.35,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

function frameMat() {
  return new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.85,
    roughness: 0.25,
    emissive: '#0ea5e9',
    emissiveIntensity: 0.08,
  });
}

function slabMat(accent) {
  return new THREE.MeshPhysicalMaterial({
    color: '#0f172a',
    metalness: 0.2,
    roughness: 0.35,
    transparent: true,
    opacity: 0.55,
    transmission: 0.25,
    thickness: 0.2,
  });
}

export function buildTower(scene) {
  const root = new THREE.Group();
  root.name = 'tower';

  const pickables = [];
  const floorGroups = {};
  const agentMeshes = [];

  const levels = FLOORS.length; // 0..7 = 8 层
  const totalH = levels * FLOOR_HEIGHT;

  // 地面广场
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(28, 64),
    new THREE.MeshStandardMaterial({
      color: '#0b1220',
      roughness: 0.9,
      metalness: 0.1,
    })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = -0.02;
  plaza.receiveShadow = true;
  root.add(plaza);

  // 霓虹地环
  const neonRing = new THREE.Mesh(
    new THREE.RingGeometry(7.2, 7.45, 64),
    new THREE.MeshBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  );
  neonRing.rotation.x = -Math.PI / 2;
  neonRing.position.y = 0.01;
  root.add(neonRing);

  const neonRing2 = new THREE.Mesh(
    new THREE.RingGeometry(8.0, 8.15, 64),
    new THREE.MeshBasicMaterial({ color: '#a78bfa', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  neonRing2.rotation.x = -Math.PI / 2;
  neonRing2.position.y = 0.015;
  root.add(neonRing2);

  // 结构柱
  const colGeo = new THREE.BoxGeometry(0.22, totalH + 0.4, 0.22);
  const colMat = frameMat();
  const corners = [
    [-BUILDING_W / 2, -BUILDING_D / 2],
    [BUILDING_W / 2, -BUILDING_D / 2],
    [-BUILDING_W / 2, BUILDING_D / 2],
    [BUILDING_W / 2, BUILDING_D / 2],
  ];
  for (const [x, z] of corners) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(x, totalH / 2, z);
    root.add(col);
  }

  // 电梯井（建筑后侧中部）
  const shaft = new THREE.Group();
  shaft.position.set(BUILDING_W / 2 - 1.2, 0, 0);
  const shaftGlass = new THREE.Mesh(
    new THREE.BoxGeometry(1.6, totalH - 0.2, 1.6),
    glassMat('#67e8f9', 0.22)
  );
  shaftGlass.position.y = totalH / 2;
  shaft.add(shaftGlass);
  const shaftFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, totalH, 1.7),
    new THREE.MeshStandardMaterial({
      color: '#64748b',
      metalness: 0.8,
      roughness: 0.3,
      wireframe: true,
    })
  );
  shaftFrame.position.y = totalH / 2;
  shaft.add(shaftFrame);

  // 电梯轿厢（可动画）
  const car = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 1.0, 1.2),
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.6,
      roughness: 0.25,
      emissive: '#22d3ee',
      emissiveIntensity: 0.25,
    })
  );
  car.position.y = 1.0;
  car.name = 'elevator-car';
  shaft.add(car);
  root.add(shaft);

  // 楼梯（左侧螺旋感：分层踏步）
  const stairGroup = new THREE.Group();
  stairGroup.position.set(-BUILDING_W / 2 + 1.0, 0, BUILDING_D / 2 - 1.2);
  for (let i = 0; i < levels - 1; i++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.12, 0.9),
      new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.4, roughness: 0.4 })
    );
    step.position.set(0, i * FLOOR_HEIGHT + FLOOR_HEIGHT * 0.5, (i % 2 === 0 ? 0.3 : -0.3));
    stairGroup.add(step);
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, FLOOR_HEIGHT, 8),
      frameMat()
    );
    rail.position.set(-0.6, i * FLOOR_HEIGHT + FLOOR_HEIGHT * 0.5, 0);
    stairGroup.add(rail);
  }
  root.add(stairGroup);

  // 各层
  for (const floor of FLOORS) {
    const y = floor.level * FLOOR_HEIGHT;
    const fg = new THREE.Group();
    fg.name = `floor:${floor.id}`;
    fg.position.y = y;
    fg.userData = { type: 'floor', floorId: floor.id, level: floor.level };

    // 透明楼板
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(BUILDING_W - 0.15, 0.12, BUILDING_D - 0.15),
      slabMat(floor.accent)
    );
    slab.position.y = 0.06;
    slab.userData = { type: 'floor', floorId: floor.id };
    fg.add(slab);
    pickables.push(slab);

    // 楼层边缘霓虹条
    addNeonEdges(fg, BUILDING_W - 0.2, BUILDING_D - 0.2, 0.14, floor.accent);

    // 玻璃幕墙四面（开口留给电梯）
    const wallH = FLOOR_HEIGHT - 0.2;
    const glass = glassMat(floor.accent, 0.14);
    // 前
    const front = new THREE.Mesh(new THREE.PlaneGeometry(BUILDING_W - 0.3, wallH), glass);
    front.position.set(0, wallH / 2 + 0.12, BUILDING_D / 2);
    // 后
    const back = new THREE.Mesh(new THREE.PlaneGeometry(BUILDING_W - 0.3, wallH), glass);
    back.position.set(0, wallH / 2 + 0.12, -BUILDING_D / 2);
    back.rotation.y = Math.PI;
    // 左
    const left = new THREE.Mesh(new THREE.PlaneGeometry(BUILDING_D - 0.3, wallH), glass);
    left.position.set(-BUILDING_W / 2, wallH / 2 + 0.12, 0);
    left.rotation.y = Math.PI / 2;
    // 右（电梯处挖空感：两片）
    const right1 = new THREE.Mesh(new THREE.PlaneGeometry(BUILDING_D * 0.28, wallH), glass);
    right1.position.set(BUILDING_W / 2, wallH / 2 + 0.12, -BUILDING_D * 0.32);
    right1.rotation.y = -Math.PI / 2;
    const right2 = new THREE.Mesh(new THREE.PlaneGeometry(BUILDING_D * 0.28, wallH), glass);
    right2.position.set(BUILDING_W / 2, wallH / 2 + 0.12, BUILDING_D * 0.32);
    right2.rotation.y = -Math.PI / 2;
    fg.add(front, back, left, right1, right2);

    // 窗框网格
    addWindowMullions(fg, wallH, floor.accent);

    // 楼层标识牌（外侧）
    const signTex = createFloorSignTexture(floor.label, floor.accent);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.8),
      new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
    );
    sign.position.set(0, wallH * 0.72, BUILDING_D / 2 + 0.08);
    sign.userData = { type: 'floor', floorId: floor.id };
    fg.add(sign);
    pickables.push(sign);

    // 室内软装：地毯色块
    const carpet = new THREE.Mesh(
      new THREE.PlaneGeometry(BUILDING_W - 2.5, BUILDING_D - 2.2),
      new THREE.MeshStandardMaterial({
        color: floor.level === 0 ? '#1e293b' : '#172554',
        roughness: 0.95,
        transparent: true,
        opacity: 0.65,
      })
    );
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.y = 0.13;
    fg.add(carpet);

    // 接待台 / 会议桌（大厅）
    if (floor.level === 0) {
      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.7, 0.8),
        new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.3, roughness: 0.4 })
      );
      desk.position.set(0, 0.45, 1.5);
      fg.add(desk);
      const glow = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.05, 0.9),
        new THREE.MeshBasicMaterial({ color: floor.accent, transparent: true, opacity: 0.5 })
      );
      glow.position.set(0, 0.82, 1.5);
      fg.add(glow);

      // 导览立牌
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 1.6),
        new THREE.MeshBasicMaterial({
          map: createBuildingTitleTexture('大楼导览'),
          transparent: true,
        })
      );
      board.position.set(-3.5, 1.4, -2.5);
      fg.add(board);
    } else {
      // 隔断矮墙
      const partition = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 1.1, 4),
        glassMat(floor.accent, 0.25)
      );
      partition.position.set(-2.2, 0.7, -0.5);
      fg.add(partition);
    }

    // 人物与工位
    floor.agents.forEach((agent, idx) => {
      agent._floorId = floor.id;
      const deskX = floor.level === 0 ? 0 : -1.5 + idx * 3.2;
      const deskZ = floor.level === 0 ? 0.2 : -0.8;

      const station = createWorkstation(agent, floor.accent);
      station.position.set(deskX, 0.12, deskZ);
      // 铭牌贴图
      const plateTex = makeNameplateTexture(agent.name, agent.role, floor.accent);
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 0.28),
        new THREE.MeshBasicMaterial({ map: plateTex, transparent: true })
      );
      plate.position.set(deskX, 1.55, deskZ + 0.2);
      plate.userData = { type: 'agent', agentId: agent.id, floorId: floor.id };
      fg.add(station, plate);
      pickables.push(plate);

      const avatar = createAgentAvatar(agent, floor.accent);
      avatar.scale.setScalar(1.15);
      // 坐姿近似：稍低并靠椅
      if (agent.pose === 'typing' || agent.pose === 'reviewing') {
        avatar.position.set(deskX, 0.12, deskZ + 0.55);
        avatar.rotation.y = Math.PI;
      } else if (agent.pose === 'presenting') {
        avatar.position.set(deskX + 0.8, 0.12, deskZ + 0.3);
        avatar.rotation.y = -Math.PI / 2.5;
      } else {
        avatar.position.set(deskX + (floor.level === 0 ? 0 : 0.9), 0.12, deskZ + (floor.level === 0 ? 1.2 : 0.4));
        avatar.rotation.y = floor.level === 0 ? Math.PI : -Math.PI / 2;
      }
      avatar.userData.floorId = floor.id;
      fg.add(avatar);
      pickables.push(avatar);
      agentMeshes.push(avatar);
    });

    // 顶层会议室长桌
    if (floor.id === 'coord') {
      const table = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.08, 1.2),
        new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.4, roughness: 0.3 })
      );
      table.position.set(1.5, 0.7, 1.5);
      fg.add(table);
    }

    // 可点击楼层体积（半透明，便于点选）
    const volume = new THREE.Mesh(
      new THREE.BoxGeometry(BUILDING_W - 0.5, wallH, BUILDING_D - 0.5),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    volume.position.y = wallH / 2 + 0.12;
    volume.userData = { type: 'floor', floorId: floor.id };
    fg.add(volume);
    pickables.push(volume);

    root.add(fg);
    floorGroups[floor.id] = fg;
  }

  // 屋顶
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(BUILDING_W + 0.4, 0.25, BUILDING_D + 0.4),
    new THREE.MeshStandardMaterial({
      color: '#0f172a',
      metalness: 0.5,
      roughness: 0.3,
      emissive: '#0891b2',
      emissiveIntensity: 0.15,
    })
  );
  roof.position.y = totalH + 0.2;
  root.add(roof);

  // 屋顶天线/霓虹条
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 1.8, 8),
    new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      emissive: '#22d3ee',
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.2,
    })
  );
  antenna.position.y = totalH + 1.2;
  root.add(antenna);
  const tip = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#67e8f9' })
  );
  tip.position.y = totalH + 2.15;
  root.add(tip);

  // 楼体外可见中文楼名
  const titleTex = createBuildingTitleTexture(BUILDING_NAME);
  const title = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 2.5),
    new THREE.MeshBasicMaterial({ map: titleTex, transparent: true, side: THREE.DoubleSide })
  );
  title.position.set(0, totalH + 0.9, BUILDING_D / 2 + 0.2);
  root.add(title);
  const titleBack = title.clone();
  titleBack.position.z = -BUILDING_D / 2 - 0.2;
  titleBack.rotation.y = Math.PI;
  root.add(titleBack);

  // 顶部灯带
  for (let i = 0; i < 8; i++) {
    const light = new THREE.PointLight(FLOORS[i % FLOORS.length].accent, 1.2, 8, 2);
    light.position.set(
      (i % 2 === 0 ? -1 : 1) * (BUILDING_W * 0.25),
      i * FLOOR_HEIGHT + 2.2,
      (i % 3 === 0 ? 1 : -1) * (BUILDING_D * 0.2)
    );
    root.add(light);
  }

  scene.add(root);

  return {
    root,
    pickables,
    floorGroups,
    agentMeshes,
    elevatorCar: car,
    totalHeight: totalH,
    levels,
  };
}

function addNeonEdges(parent, w, d, y, color) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });
  const hw = w / 2;
  const hd = d / 2;
  const segs = [
    [w, 0.035, 0.035, 0, y, hd],
    [w, 0.035, 0.035, 0, y, -hd],
    [0.035, 0.035, d, hw, y, 0],
    [0.035, 0.035, d, -hw, y, 0],
  ];
  for (const [sx, sy, sz, x, yy, z] of segs) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, yy, z);
    parent.add(m);
  }
}

function addWindowMullions(parent, wallH, accent) {
  const mat = new THREE.MeshStandardMaterial({
    color: '#64748b',
    metalness: 0.7,
    roughness: 0.3,
    emissive: accent,
    emissiveIntensity: 0.05,
  });
  // 前墙竖框
  for (let i = -2; i <= 2; i++) {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.04, wallH, 0.04), mat);
    v.position.set(i * 2.2, wallH / 2 + 0.12, BUILDING_D / 2 + 0.02);
    parent.add(v);
  }
  // 横框
  const h = new THREE.Mesh(new THREE.BoxGeometry(BUILDING_W - 0.4, 0.04, 0.04), mat);
  h.position.set(0, wallH * 0.55, BUILDING_D / 2 + 0.02);
  parent.add(h);
}

export function setFloorFocus(tower, floorId, dimOthers = true) {
  for (const [id, group] of Object.entries(tower.floorGroups)) {
    const active = !floorId || id === floorId;
    group.visible = true;
    if (!dimOthers) continue;
    group.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.userData._baseOpacity == null) {
          m.userData._baseOpacity = m.opacity ?? 1;
          m.userData._wasTransparent = !!m.transparent;
        }
        if (active) {
          m.transparent = m.userData._wasTransparent;
          m.opacity = m.userData._baseOpacity;
        } else {
          m.transparent = true;
          m.opacity = Math.min(0.14, (m.userData._baseOpacity || 1) * 0.22);
        }
        m.needsUpdate = true;
      }
    });
  }
}

export function resetFloorFocus(tower) {
  for (const group of Object.values(tower.floorGroups)) {
    group.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m.userData._baseOpacity == null) continue;
        m.opacity = m.userData._baseOpacity;
        m.transparent = m.userData._wasTransparent;
        m.needsUpdate = true;
      }
    });
  }
}
