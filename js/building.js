import * as THREE from 'three';
import { FLOORS, BUILDING_NAME, COMPANY_TAGLINE } from './data.js';
import { createAgentAvatar, createWorkstation, createFloorSignTexture, createBuildingTitleTexture } from './avatars.js';
import {
  mat,
  meshBox,
  GEO,
  createReceptionDesk,
  createSofa,
  createCoffeeTable,
  createPlant,
  createMeetingTable,
  createBookshelf,
  createDisplayCase,
  createWorkbench,
  createCameraStand,
  createSoftLight,
  createBackdrop,
  createShippingStation,
  createWhiteboard,
  createDashboardWall,
  createWallMonitor,
  createElevatorDoors,
  createPantryNook,
  createPartition,
  createCeilingLights,
  createFloorPlaque,
  createSampleTray,
  createDeviceStand,
  createPlanterBox,
  createBoxStack,
  createOfficeChair,
  createDesk,
  createNameplate,
  createRestZoneMarker,
  createBtcBoard,
  makeDirectoryTexture,
  makeLogoWallTexture,
  makeMockupTexture,
  makeSignTexture,
} from './furniture.js';

export const FLOOR_HEIGHT = 3.6;
export const BUILDING_W = 14;
export const BUILDING_D = 11;

function glassMat(color = '#e0f2fe', opacity = 0.2) {
  return new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.02,
    roughness: 0.08,
    transmission: 0.78,
    thickness: 0.35,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

function frameMat(emissive = '#38bdf8') {
  return new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    metalness: 0.7,
    roughness: 0.32,
    emissive,
    emissiveIntensity: 0.02,
  });
}

function slabMat() {
  return new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    metalness: 0.08,
    roughness: 0.55,
  });
}

function carpetMat(color) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.95,
    metalness: 0.02,
  });
}

function stoneMat() {
  return new THREE.MeshStandardMaterial({
    color: '#e8edf2',
    roughness: 0.72,
    metalness: 0.05,
  });
}

export function buildTower(scene) {
  const root = new THREE.Group();
  root.name = 'tower';
  root.userData.nightEmissives = [];
  root.userData.btcBoard = null;

  const pickables = [];
  const floorGroups = {};
  const agentMeshes = [];
  const screenMeshes = [];

  const levels = FLOORS.length;
  const totalH = levels * FLOOR_HEIGHT;

  addPlaza(root);
  addEntrance(root);
  addStructure(root, totalH);
  const { car } = addElevatorCore(root, totalH);
  addStairs(root, levels);

  for (const floor of FLOORS) {
    const fg = buildFloor(floor, pickables, agentMeshes, screenMeshes);
    root.add(fg);
    floorGroups[floor.id] = fg;
    if (fg.userData.btcBoard) root.userData.btcBoard = fg.userData.btcBoard;
  }

  addRoof(root, totalH);
  addExteriorSignage(root, totalH);

  scene.add(root);

  return {
    root,
    pickables,
    floorGroups,
    agentMeshes,
    screenMeshes,
    elevatorCar: car,
    totalHeight: totalH,
    levels,
    btcBoard: root.userData.btcBoard || null,
    nightEmissives: root.userData.nightEmissives || [],
    bounds: {
      minX: -BUILDING_W / 2 + 1.2,
      maxX: BUILDING_W / 2 - 2.4,
      minZ: -BUILDING_D / 2 + 1.2,
      maxZ: BUILDING_D / 2 - 1.2,
    },
  };
}

function addPlaza(root) {
  // paved plaza
  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(32, 64),
    new THREE.MeshStandardMaterial({ color: '#d7dee8', roughness: 0.92, metalness: 0.04 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = -0.04;
  plaza.receiveShadow = true;
  root.add(plaza);

  // pavement grid in front
  const dropOff = meshBox(18, 0.06, 10, mat('#cbd5e1', { roughness: 0.85 }), 0, 0.01, BUILDING_D / 2 + 6);
  root.add(dropOff);

  // crosswalk-like strips
  for (let i = 0; i < 6; i++) {
    root.add(
      meshBox(0.6, 0.02, 3.5, mat('#ffffff', { roughness: 0.65 }), -4 + i * 1.5, 0.05, BUILDING_D / 2 + 4.2)
    );
  }

  // planters flanking entrance
  const planterL = createPlanterBox(2.2);
  planterL.position.set(-5.5, 0, BUILDING_D / 2 + 2.2);
  const planterR = createPlanterBox(2.2);
  planterR.position.set(5.5, 0, BUILDING_D / 2 + 2.2);
  root.add(planterL, planterR);

  // company monument
  const monument = new THREE.Group();
  monument.add(meshBox(2.4, 0.25, 0.8, mat('#94a3b8', { metalness: 0.25 }), 0, 0.12, 0));
  monument.add(meshBox(1.8, 1.4, 0.25, mat('#f8fafc', { metalness: 0.2, roughness: 0.4 }), 0, 0.95, 0));
  const monTex = makeSignTexture([BUILDING_NAME.slice(0, 10), 'HQ'], '#22d3ee', { w: 512, h: 256 });
  const monSign = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: monTex, transparent: true }));
  monSign.scale.set(1.6, 0.8, 1);
  monSign.position.set(0, 0.95, 0.14);
  monument.add(monSign);
  monument.position.set(-8.5, 0, BUILDING_D / 2 + 5);
  root.add(monument);

  // subtle ground edge ring (architectural, not neon void)
  const curb = new THREE.Mesh(
    new THREE.RingGeometry(14, 14.35, 64),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.7, metalness: 0.15, side: THREE.DoubleSide })
  );
  curb.rotation.x = -Math.PI / 2;
  curb.position.y = 0.02;
  root.add(curb);
}

function addEntrance(root) {
  const canopy = new THREE.Group();
  // canopy slab
  canopy.add(meshBox(6.5, 0.12, 2.8, mat('#e2e8f0', { metalness: 0.35, roughness: 0.4 }), 0, 3.15, BUILDING_D / 2 + 1.2));
  // canopy supports
  canopy.add(meshBox(0.12, 3.1, 0.12, frameMat(), -2.8, 1.55, BUILDING_D / 2 + 2.2));
  canopy.add(meshBox(0.12, 3.1, 0.12, frameMat(), 2.8, 1.55, BUILDING_D / 2 + 2.2));
  // accent strip under canopy
  canopy.add(
    meshBox(6.3, 0.04, 0.08, mat('#0284c7', { emissive: '#38bdf8', emissiveIntensity: 0.2 }), 0, 3.05, BUILDING_D / 2 + 2.4)
  );

  // double entrance doors
  const doorFrame = meshBox(2.4, 2.6, 0.2, frameMat(), 0, 1.3, BUILDING_D / 2 + 0.05);
  canopy.add(doorFrame);
  const glassDoor = glassMat('#bae6fd', 0.35);
  const d1 = new THREE.Mesh(GEO.box, glassDoor);
  d1.scale.set(1.0, 2.35, 0.06);
  d1.position.set(-0.55, 1.25, BUILDING_D / 2 + 0.12);
  const d2 = d1.clone();
  d2.position.x = 0.55;
  canopy.add(d1, d2);
  // door handles
  canopy.add(meshBox(0.04, 0.35, 0.04, mat('#e2e8f0', { metalness: 0.8 }), -0.15, 1.2, BUILDING_D / 2 + 0.18));
  canopy.add(meshBox(0.04, 0.35, 0.04, mat('#e2e8f0', { metalness: 0.8 }), 0.15, 1.2, BUILDING_D / 2 + 0.18));

  root.add(canopy);
}

function addStructure(root, totalH) {
  const colGeo = new THREE.BoxGeometry(0.32, totalH + 0.5, 0.32);
  const colMat = frameMat();
  const inset = 0.15;
  const corners = [
    [-BUILDING_W / 2 + inset, -BUILDING_D / 2 + inset],
    [BUILDING_W / 2 - inset, -BUILDING_D / 2 + inset],
    [-BUILDING_W / 2 + inset, BUILDING_D / 2 - inset],
    [BUILDING_W / 2 - inset, BUILDING_D / 2 - inset],
  ];
  // mid columns on long sides
  const mids = [
    [0, -BUILDING_D / 2 + inset],
    [0, BUILDING_D / 2 - inset],
    [-BUILDING_W / 2 + inset, 0],
  ];
  for (const [x, z] of [...corners, ...mids]) {
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(x, totalH / 2, z);
    col.castShadow = true;
    root.add(col);
  }

  // interior columns (shared shaft feel)
  for (const z of [-2.5, 2.5]) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.28, totalH, 0.28), mat('#cbd5e1', { metalness: 0.35, roughness: 0.45 }));
    c.position.set(BUILDING_W / 2 - 2.6, totalH / 2, z);
    root.add(c);
  }
}

function addElevatorCore(root, totalH) {
  const shaft = new THREE.Group();
  shaft.position.set(BUILDING_W / 2 - 1.4, 0, 0);

  const backWall = meshBox(1.9, totalH, 0.2, mat('#cbd5e1', { roughness: 0.55 }), 0.7, totalH / 2, 0);
  shaft.add(backWall);
  const sideL = meshBox(0.2, totalH, 2.0, mat('#94a3b8', { metalness: 0.25 }), -0.2, totalH / 2, 0);
  const sideR = meshBox(0.2, totalH, 2.0, mat('#94a3b8', { metalness: 0.25 }), 1.0, totalH / 2, 0);
  shaft.add(sideL, sideR);

  // glass front of shaft
  const shaftGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, totalH - 0.4, 1.7), glassMat('#bae6fd', 0.22));
  shaftGlass.position.set(-0.35, totalH / 2, 0);
  shaft.add(shaftGlass);

  const car = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.2, 1.35),
    new THREE.MeshStandardMaterial({
      color: '#f8fafc',
      metalness: 0.4,
      roughness: 0.32,
      emissive: '#bae6fd',
      emissiveIntensity: 0.08,
    })
  );
  car.position.set(0.25, 1.2, 0);
  car.name = 'elevator-car';
  shaft.add(car);
  root.add(shaft);
  return { car, shaft };
}

function addStairs(root, levels) {
  const stairGroup = new THREE.Group();
  stairGroup.position.set(-BUILDING_W / 2 + 1.4, 0, BUILDING_D / 2 - 2.0);
  const treadMat = mat('#cbd5e1', { metalness: 0.2, roughness: 0.5 });
  const railMat = frameMat();
  for (let i = 0; i < levels - 1; i++) {
    const flight = new THREE.Group();
    const steps = 8;
    for (let s = 0; s < steps; s++) {
      const tread = meshBox(
        1.35,
        0.08,
        0.32,
        treadMat,
        0,
        i * FLOOR_HEIGHT + (s + 1) * (FLOOR_HEIGHT / steps),
        (i % 2 === 0 ? 1 : -1) * (s * 0.12 - 0.4)
      );
      flight.add(tread);
    }
    // landing
    flight.add(
      meshBox(1.5, 0.1, 1.0, treadMat, 0, (i + 1) * FLOOR_HEIGHT + 0.05, (i % 2 === 0 ? 0.55 : -0.55))
    );
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, FLOOR_HEIGHT, 8), railMat);
    rail.position.set(-0.65, i * FLOOR_HEIGHT + FLOOR_HEIGHT / 2, 0);
    flight.add(rail);
    stairGroup.add(flight);
  }
  root.add(stairGroup);
}

function buildFloor(floor, pickables, agentMeshes, screenMeshes) {
  const y = floor.level * FLOOR_HEIGHT;
  const fg = new THREE.Group();
  fg.name = `floor:${floor.id}`;
  fg.position.y = y;
  fg.userData = { type: 'floor', floorId: floor.id, level: floor.level };

  const wallH = FLOOR_HEIGHT - 0.25;

  // thick floor slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(BUILDING_W - 0.1, 0.22, BUILDING_D - 0.1), slabMat());
  slab.position.y = 0.11;
  slab.userData = { type: 'floor', floorId: floor.id };
  slab.receiveShadow = true;
  fg.add(slab);
  pickables.push(slab);

  // ceiling slab
  const ceiling = meshBox(BUILDING_W - 0.2, 0.12, BUILDING_D - 0.2, mat('#f8fafc', { roughness: 0.75 }), 0, wallH + 0.05, 0);
  fg.add(ceiling);
  createCeilingLights(fg, BUILDING_W - 2, BUILDING_D - 2, wallH - 0.05, floor.accent);

  // edge accent (subtle architectural, not floating neon)
  addFloorEdge(fg, BUILDING_W - 0.25, BUILDING_D - 0.25, 0.22, floor.accent);

  // curtain wall
  addCurtainWall(fg, wallH, floor);

  // exterior floor plaque
  const signTex = createFloorSignTexture(floor.label, floor.accent);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.85),
    new THREE.MeshBasicMaterial({ map: signTex, transparent: true, side: THREE.DoubleSide })
  );
  sign.position.set(-3.5, wallH * 0.7, BUILDING_D / 2 + 0.06);
  sign.userData = { type: 'floor', floorId: floor.id };
  fg.add(sign);
  pickables.push(sign);

  // interior floor plaque near elevator
  const plaque = createFloorPlaque(floor.label, floor.accent);
  plaque.position.set(BUILDING_W / 2 - 3.2, 1.6, -0.2);
  plaque.rotation.y = -Math.PI / 2;
  fg.add(plaque);

  // elevator doors on each floor
  const elevDoors = createElevatorDoors(floor.accent);
  elevDoors.position.set(BUILDING_W / 2 - 2.55, 0.12, 0);
  elevDoors.rotation.y = -Math.PI / 2;
  fg.add(elevDoors);

  // flooring finish
  const carpetColor =
    floor.level === 0
      ? '#eef2f6'
      : floor.id === 'diamonds'
        ? '#ede9fe'
        : floor.id === 'creative'
          ? '#f5f5f4'
          : floor.id === 'ads'
            ? '#fff1f2'
            : floor.id === 'ops'
              ? '#ecfdf5'
              : floor.id === 'selection'
                ? '#fffbeb'
                : floor.id === 'storefront'
                  ? '#eff6ff'
                  : '#f0f9ff';
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(BUILDING_W - 2.8, BUILDING_D - 2.4),
    floor.level === 0 ? stoneMat() : carpetMat(carpetColor)
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.y = 0.23;
  carpet.receiveShadow = true;
  fg.add(carpet);

  // aisle runner
  const aisle = new THREE.Mesh(
    new THREE.PlaneGeometry(1.4, BUILDING_D - 3.2),
    mat(floor.level === 0 ? '#f8fafc' : '#e2e8f0', { roughness: 0.85 })
  );
  aisle.rotation.x = -Math.PI / 2;
  aisle.position.set(BUILDING_W / 2 - 3.6, 0.24, 0);
  fg.add(aisle);

  // distinct interior
  decorateFloor(fg, floor, pickables, agentMeshes, screenMeshes);

  // clickable volume
  const volume = new THREE.Mesh(
    new THREE.BoxGeometry(BUILDING_W - 0.6, wallH, BUILDING_D - 0.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  volume.position.y = wallH / 2 + 0.12;
  volume.userData = { type: 'floor', floorId: floor.id };
  fg.add(volume);
  pickables.push(volume);

  return fg;
}

function decorateFloor(fg, floor, pickables, agentMeshes, screenMeshes) {
  switch (floor.id) {
    case 'lobby':
      decorateLobby(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'ops':
      decorateOps(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'selection':
      decorateSelection(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'storefront':
      decorateStorefront(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'creative':
      decorateCreative(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'ads':
      decorateAds(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'diamonds':
      decorateDiamonds(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    case 'coord':
      decorateCoord(fg, floor, pickables, agentMeshes, screenMeshes);
      break;
    default:
      placeAgentAtDesk(fg, floor, floor.agents[0], -1.5, -0.5, pickables, agentMeshes, screenMeshes);
  }
}

function placeAgentAtDesk(fg, floor, agent, x, z, pickables, agentMeshes, screenMeshes, opts = {}) {
  if (!agent) return;
  agent._floorId = floor.id;
  const dual = !!opts.dual;
  const station = createWorkstation(agent, floor.accent, dual);
  station.position.set(x, 0.22, z);
  if (opts.rotY) station.rotation.y = opts.rotY;
  fg.add(station);
  pickables.push(station.userData.plate);
  (station.userData.screens || []).forEach((s) => screenMeshes.push(s));

  const avatar = createAgentAvatar(agent, floor.accent);
  avatar.scale.setScalar(1.1);
  let homeFacing;
  if (agent.pose === 'typing' || agent.pose === 'reviewing') {
    avatar.position.set(x, 0.22, z + 0.55);
    homeFacing = Math.PI + (opts.rotY || 0);
    avatar.rotation.y = homeFacing;
  } else if (agent.pose === 'presenting') {
    avatar.position.set(x + 0.85, 0.22, z + 0.25);
    homeFacing = -Math.PI / 2.4;
    avatar.rotation.y = homeFacing;
  } else {
    avatar.position.set(x + (opts.standOffX ?? 0.85), 0.22, z + (opts.standOffZ ?? 0.35));
    homeFacing = opts.standRotY ?? -Math.PI / 2;
    avatar.rotation.y = homeFacing;
  }
  avatar.userData.floorId = floor.id;
  avatar.userData.baseY = 0.22;
  avatar.userData.homePos = { x: avatar.position.x, z: avatar.position.z };
  avatar.userData.homeFacing = homeFacing;
  // 同层休息点：靠窗/过道侧，避开桌子
  const restX = opts.restX ?? Math.min(4.2, x + 3.2);
  const restZ = opts.restZ ?? (z > 0 ? -2.6 : 2.6);
  avatar.userData.restPos = { x: restX, z: restZ };
  avatar.userData.restFacing = opts.restFacing ?? Math.PI;
  fg.add(avatar);
  pickables.push(avatar);
  agentMeshes.push(avatar);
  return avatar;
}

function decorateLobby(fg, floor, pickables, agentMeshes, screenMeshes) {
  // logo wall (back)
  const logoTex = makeLogoWallTexture(BUILDING_NAME, COMPANY_TAGLINE);
  const logo = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: logoTex }));
  logo.scale.set(7.5, 2.6, 1);
  logo.position.set(0, 2.0, -BUILDING_D / 2 + 0.35);
  fg.add(logo);

  // reception
  const desk = createReceptionDesk(floor.accent);
  desk.position.set(0, 0.22, 1.6);
  fg.add(desk);

  // waiting sofas
  const sofa1 = createSofa('#94a3b8');
  sofa1.position.set(-4.2, 0.22, 2.8);
  sofa1.rotation.y = 0.2;
  const sofa2 = createSofa('#7dd3fc');
  sofa2.position.set(4.0, 0.22, 2.6);
  sofa2.rotation.y = -0.25;
  fg.add(sofa1, sofa2);

  const table = createCoffeeTable();
  table.position.set(-4.0, 0.22, 1.7);
  fg.add(table);

  // plants
  for (const [x, z] of [
    [-5.5, -3.5],
    [5.2, -3.2],
    [-5.5, 3.5],
    [5.0, 3.6],
  ]) {
    const p = createPlant(1.15);
    p.position.set(x, 0.22, z);
    fg.add(p);
  }

  // visitor directory
  const dirTex = makeDirectoryTexture(FLOORS);
  const dir = new THREE.Mesh(GEO.plane, new THREE.MeshBasicMaterial({ map: dirTex }));
  dir.scale.set(1.6, 2.0, 1);
  dir.position.set(-5.2, 1.6, -1.5);
  dir.rotation.y = Math.PI / 2;
  fg.add(dir);

  // security / welcome counter
  fg.add(meshBox(1.4, 1.0, 0.55, mat('#e2e8f0', { metalness: 0.15 }), 4.5, 0.72, -2.0));
  const welcome = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['访客登记', 'Welcome'], floor.accent, { w: 384, h: 160 }),
      transparent: true,
    })
  );
  welcome.scale.set(1.1, 0.45, 1);
  welcome.position.set(4.5, 1.4, -1.7);
  fg.add(welcome);

  // 茶水间（专属装饰）
  const pantry = createPantryNook();
  pantry.position.set(-4.8, 0.22, -3.5);
  fg.add(pantry);

  // 休息区（大厅清晰标识；空闲角色可走来）
  const rest = createRestZoneMarker(floor.accent);
  rest.position.set(3.6, 0.22, 2.4);
  fg.add(rest);
  // 把右侧沙发挪到休息区更贴标识
  sofa2.position.set(3.6, 0.22, 2.55);
  sofa2.rotation.y = -0.15;

  // elevator hall signage
  const elevSign = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['电梯厅', 'Elevators'], '#22d3ee'),
      transparent: true,
    })
  );
  elevSign.scale.set(1.4, 0.55, 1);
  elevSign.position.set(BUILDING_W / 2 - 3.0, 2.6, 1.6);
  elevSign.rotation.y = -Math.PI / 2;
  fg.add(elevSign);

  // receptionist
  const agent = floor.agents[0];
  agent._floorId = floor.id;
  const avatar = createAgentAvatar(agent, floor.accent);
  avatar.scale.setScalar(1.12);
  avatar.position.set(0.3, 0.22, 0.85);
  avatar.rotation.y = Math.PI;
  avatar.userData.floorId = floor.id;
  avatar.userData.baseY = 0.22;
  avatar.userData.homePos = { x: 0.3, z: 0.85 };
  avatar.userData.homeFacing = Math.PI;
  avatar.userData.restPos = { x: 3.6, z: 2.0 };
  avatar.userData.restFacing = Math.PI;
  fg.add(avatar);
  pickables.push(avatar);
  agentMeshes.push(avatar);

  const nameplate = createNameplate(agent.name, agent.role, floor.accent);
  nameplate.position.set(0, 1.85, 1.5);
  nameplate.userData = { type: 'agent', agentId: agent.id, floorId: floor.id };
  fg.add(nameplate);
  pickables.push(nameplate);

  // 供其他楼层空闲时参考的大厅休息点（存在 floor group userData）
  fg.userData.restPos = { x: 3.6, z: 2.0 };
}

function decorateOps(fg, floor, pickables, agentMeshes, screenMeshes) {
  placeAgentAtDesk(fg, floor, floor.agents[0], -2.2, -1.0, pickables, agentMeshes, screenMeshes, {
    restX: 4.0,
    restZ: 2.6,
  });

  // extra desks
  const desk2 = createDesk(floor.accent, false);
  desk2.position.set(1.2, 0.22, -1.2);
  fg.add(desk2);
  (desk2.userData.screens || []).forEach((s) => screenMeshes.push(s));
  const chair2 = createOfficeChair('#5eead4');
  chair2.position.set(1.2, 0.22, -0.55);
  fg.add(chair2);

  const desk3 = createDesk('#6ee7b7', false);
  desk3.position.set(-2.0, 0.22, 2.2);
  desk3.rotation.y = Math.PI;
  fg.add(desk3);
  (desk3.userData.screens || []).forEach((s) => screenMeshes.push(s));

  // ticket board
  const board = createWhiteboard(makeSignTexture(['工单看板', '发货 · SEO · 客服'], floor.accent, { w: 512, h: 320 }));
  board.position.set(-5.5, 0.22, 0);
  board.rotation.y = Math.PI / 2;
  fg.add(board);

  // packing corner
  const ship = createShippingStation(floor.accent);
  ship.position.set(3.5, 0.22, 2.5);
  fg.add(ship);

  const mon = createWallMonitor(floor.accent, 1.4, 0.85);
  mon.position.set(0, 2.0, -BUILDING_D / 2 + 0.4);
  fg.add(mon);
  if (mon.userData.screen) screenMeshes.push(mon.userData.screen);

  const part = createPartition(1.2, 3.2, floor.accent);
  part.position.set(0.2, 0.22, 0.6);
  fg.add(part);

  const plantOps = createPlant(1);
  plantOps.position.set(4.8, 0.22, -3.2);
  fg.add(plantOps);

  const pantry = createPantryNook();
  pantry.position.set(-4.5, 0.22, 3.5);
  fg.add(pantry);
}

function decorateSelection(fg, floor, pickables, agentMeshes, screenMeshes) {
  placeAgentAtDesk(fg, floor, floor.agents[0], -1.8, -0.8, pickables, agentMeshes, screenMeshes, {
    restX: 4.0,
    restZ: 2.6,
  });

  const shelf1 = createBookshelf(floor.accent);
  shelf1.position.set(-5.2, 0.22, -2.5);
  shelf1.rotation.y = Math.PI / 2;
  const shelf2 = createBookshelf('#f59e0b');
  shelf2.position.set(-5.2, 0.22, 1.0);
  shelf2.rotation.y = Math.PI / 2;
  fg.add(shelf1, shelf2);

  // comparison table
  const table = createMeetingTable(2.4, 1.0);
  table.position.set(1.5, 0.22, 1.8);
  fg.add(table);
  const tray1 = createSampleTray(floor.accent);
  tray1.position.set(1.0, 0.98, 1.8);
  const tray2 = createSampleTray('#fde68a');
  tray2.position.set(2.0, 0.98, 1.6);
  fg.add(tray1, tray2);

  const boxes = createBoxStack();
  boxes.position.set(4.0, 0.22, 2.8);
  fg.add(boxes);

  const research = createWallMonitor(floor.accent, 1.6, 0.95);
  research.position.set(2.5, 2.0, -BUILDING_D / 2 + 0.4);
  fg.add(research);
  if (research.userData.screen) screenMeshes.push(research.userData.screen);

  const sign = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['样品对照区', '询样优先级'], floor.accent),
      transparent: true,
    })
  );
  sign.scale.set(1.8, 0.7, 1);
  sign.position.set(-5.4, 2.4, -0.5);
  sign.rotation.y = Math.PI / 2;
  fg.add(sign);

  const plantSel = createPlant(1.05);
  plantSel.position.set(4.8, 0.22, -3.0);
  fg.add(plantSel);
}

function decorateStorefront(fg, floor, pickables, agentMeshes, screenMeshes) {
  placeAgentAtDesk(fg, floor, floor.agents[0], -2.4, -0.6, pickables, agentMeshes, screenMeshes, {
    dual: true,
    restX: 4.0,
    restZ: 2.8,
  });
  // Codex 等接入预留工位
  const codex = floor.agents.find((a) => a.id === 'codex-reserved') || floor.agents[1];
  if (codex) {
    placeAgentAtDesk(fg, floor, codex, 1.6, -0.8, pickables, agentMeshes, screenMeshes, {
      dual: true,
      restX: 4.0,
      restZ: 2.8,
    });
  }

  const desk2 = createDesk(floor.accent, true);
  desk2.position.set(1.5, 0.22, -1.0);
  fg.add(desk2);
  (desk2.userData.screens || []).forEach((s) => screenMeshes.push(s));
  const ch = createOfficeChair('#93c5fd');
  ch.position.set(1.5, 0.22, -0.4);
  fg.add(ch);

  const wb = createWhiteboard(makeMockupTexture(floor.accent));
  wb.position.set(-0.5, 0.22, -BUILDING_D / 2 + 0.55);
  fg.add(wb);

  const review = createMeetingTable(2.2, 1.1);
  review.position.set(2.0, 0.22, 2.4);
  fg.add(review);
  for (const ox of [-0.7, 0.7]) {
    const c = createOfficeChair('#94a3b8');
    c.position.set(2.0 + ox, 0.22, 3.1);
    fg.add(c);
  }

  const devices = createDeviceStand();
  devices.position.set(3.6, 0.95, 2.4);
  fg.add(devices);

  const part = createPartition(1.3, 2.8, floor.accent);
  part.position.set(-0.2, 0.22, 0.8);
  fg.add(part);

  const label = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['主题评审', '购买路径验证'], floor.accent),
      transparent: true,
    })
  );
  label.scale.set(1.7, 0.65, 1);
  label.position.set(5.2, 2.2, 0);
  label.rotation.y = -Math.PI / 2;
  fg.add(label);
}

function decorateCreative(fg, floor, pickables, agentMeshes, screenMeshes) {
  // shooting zone
  const backdrop = createBackdrop(floor.accent);
  backdrop.position.set(-3.5, 0.22, -3.2);
  fg.add(backdrop);

  const soft1 = createSoftLight();
  soft1.position.set(-5.2, 0.22, -1.8);
  soft1.rotation.y = 0.6;
  const soft2 = createSoftLight();
  soft2.position.set(-1.5, 0.22, -1.5);
  soft2.rotation.y = -0.7;
  fg.add(soft1, soft2);

  const cam = createCameraStand();
  cam.position.set(-3.2, 0.22, -0.6);
  fg.add(cam);

  // product props table
  const propTable = createCoffeeTable();
  propTable.position.set(-3.5, 0.22, -1.8);
  fg.add(propTable);
  const tray = createSampleTray(floor.accent);
  tray.position.set(-3.5, 0.6, -1.8);
  fg.add(tray);

  // editing desk + agent
  placeAgentAtDesk(fg, floor, floor.agents[0], 2.0, 0.5, pickables, agentMeshes, screenMeshes, {
    dual: true,
    restX: -3.5,
    restZ: 2.8,
  });

  const mon = createWallMonitor(floor.accent, 1.8, 1.0);
  mon.position.set(4.5, 2.0, -BUILDING_D / 2 + 0.4);
  fg.add(mon);
  if (mon.userData.screen) screenMeshes.push(mon.userData.screen);

  const story = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['拍摄棚', '15s 分镜 · 双语素材'], floor.accent),
      transparent: true,
    })
  );
  story.scale.set(2.0, 0.75, 1);
  story.position.set(-5.5, 2.5, 0.5);
  story.rotation.y = Math.PI / 2;
  fg.add(story);

  const boxes = createBoxStack();
  boxes.position.set(4.5, 0.22, 3.2);
  fg.add(boxes);
}

function decorateAds(fg, floor, pickables, agentMeshes, screenMeshes) {
  const dash = createDashboardWall(floor.accent);
  dash.position.set(0, 0.22, -BUILDING_D / 2 + 0.5);
  fg.add(dash);
  if (dash.userData.screen) screenMeshes.push(dash.userData.screen);

  const table = createMeetingTable(3.6, 1.3);
  table.position.set(0, 0.22, 0.8);
  fg.add(table);
  for (const [x, z] of [
    [-1.2, 1.7],
    [0, 1.7],
    [1.2, 1.7],
    [-1.2, -0.1],
    [1.2, -0.1],
  ]) {
    const c = createOfficeChair('#fda4af');
    c.position.set(x, 0.22, z);
    if (z < 0.5) c.rotation.y = Math.PI;
    fg.add(c);
  }

  placeAgentAtDesk(fg, floor, floor.agents[0], -3.5, 2.2, pickables, agentMeshes, screenMeshes, {
    restX: 4.0,
    restZ: -2.6,
  });

  // campaign board
  const camp = createWhiteboard(makeSignTexture(['活动排期', '实验卡 · 预算复盘'], floor.accent, { w: 512, h: 300 }));
  camp.position.set(5.3, 0.22, 0);
  camp.rotation.y = -Math.PI / 2;
  fg.add(camp);

  const m1 = createWallMonitor('#fb7185', 1.1, 0.7);
  m1.position.set(-5.3, 2.0, -1.5);
  m1.rotation.y = Math.PI / 2;
  const m2 = createWallMonitor('#38bdf8', 1.1, 0.7);
  m2.position.set(-5.3, 2.0, 1.2);
  m2.rotation.y = Math.PI / 2;
  fg.add(m1, m2);
  [m1, m2].forEach((m) => m.userData.screen && screenMeshes.push(m.userData.screen));
}

function decorateDiamonds(fg, floor, pickables, agentMeshes, screenMeshes) {
  // display row
  for (let i = 0; i < 3; i++) {
    const c = createDisplayCase(i === 1 ? '#c4b5fd' : floor.accent);
    c.position.set(-3.5 + i * 1.4, 0.22, -2.8);
    fg.add(c);
  }

  const bench = createWorkbench(floor.accent);
  bench.position.set(2.5, 0.22, -2.2);
  fg.add(bench);

  const consult = createMeetingTable(1.8, 0.9);
  consult.position.set(1.5, 0.22, 2.0);
  fg.add(consult);
  const chairA = createOfficeChair('#c4b5fd');
  chairA.position.set(1.5, 0.22, 2.7);
  const chairB = createOfficeChair('#c4b5fd');
  chairB.position.set(1.5, 0.22, 1.3);
  chairB.rotation.y = Math.PI;
  fg.add(chairA, chairB);

  placeAgentAtDesk(fg, floor, floor.agents[0], -2.5, 1.5, pickables, agentMeshes, screenMeshes, {
    restX: 4.0,
    restZ: -2.4,
    standOffX: 0.2,
    standOffZ: 1.1,
    standRotY: Math.PI,
  });

  const shelf = createBookshelf(floor.accent);
  shelf.position.set(-5.3, 0.22, 2.0);
  shelf.rotation.y = Math.PI / 2;
  fg.add(shelf);

  const sign = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['培育钻石展厅', '验货 · 定制履约'], floor.accent),
      transparent: true,
    })
  );
  sign.scale.set(2.0, 0.75, 1);
  sign.position.set(0, 2.5, -BUILDING_D / 2 + 0.4);
  fg.add(sign);

  const lampGlow = meshBox(0.3, 0.05, 0.3, mat('#fde68a', { emissive: '#fde68a', emissiveIntensity: 0.7 }), 2.9, 1.35, -2.4);
  fg.add(lampGlow);
}

function decorateCoord(fg, floor, pickables, agentMeshes, screenMeshes) {
  // executive desk
  placeAgentAtDesk(fg, floor, floor.agents[0], -3.2, -1.5, pickables, agentMeshes, screenMeshes, {
    standOffX: 0.9,
    standOffZ: 0.5,
    standRotY: -0.4,
    restX: -1.0,
    restZ: 2.8,
    restFacing: Math.PI,
  });

  // glass meeting room
  const room = new THREE.Group();
  const gMat = glassMat('#bae6fd', 0.22);
  const wall1 = new THREE.Mesh(GEO.box, gMat);
  wall1.scale.set(0.08, 2.4, 4.2);
  wall1.position.set(1.2, 1.35, 1.0);
  const wall2 = new THREE.Mesh(GEO.box, gMat);
  wall2.scale.set(4.0, 2.4, 0.08);
  wall2.position.set(3.2, 1.35, -1.1);
  const wall3 = new THREE.Mesh(GEO.box, gMat);
  wall3.scale.set(4.0, 2.4, 0.08);
  wall3.position.set(3.2, 1.35, 3.1);
  room.add(wall1, wall2, wall3);
  // door gap left open on -x of meeting room
  const mt = createMeetingTable(2.6, 1.15);
  mt.position.set(3.2, 0.22, 1.0);
  room.add(mt);
  for (const [x, z] of [
    [2.3, 1.8],
    [4.1, 1.8],
    [2.3, 0.2],
    [4.1, 0.2],
  ]) {
    const c = createOfficeChair('#67e8f9');
    c.position.set(x, 0.22, z);
    if (z < 1) c.rotation.y = Math.PI;
    room.add(c);
  }
  // 公开 BTC 行情板（无交易账户）
  const btc = createBtcBoard(1.7, 1.05);
  btc.position.set(3.2, 1.85, -1.0);
  room.add(btc);
  fg.userData.btcBoard = btc;
  fg.add(room);

  // strategy board
  const strat = createWhiteboard(makeSignTexture(['战略板', '调度 · 验收 · 优先级'], floor.accent, { w: 512, h: 300 }));
  strat.position.set(-5.4, 0.22, 0.5);
  strat.rotation.y = Math.PI / 2;
  fg.add(strat);

  // city-facing window feel: brighter front glass already; add lounge
  const sofa = createSofa('#67e8f9');
  sofa.position.set(-1.0, 0.22, 3.0);
  fg.add(sofa);
  const plant = createPlant(1.2);
  plant.position.set(5.0, 0.22, -3.2);
  fg.add(plant);

  const mon = createWallMonitor(floor.accent, 1.5, 0.9);
  mon.position.set(0.5, 2.1, -BUILDING_D / 2 + 0.4);
  fg.add(mon);
  if (mon.userData.screen) screenMeshes.push(mon.userData.screen);

  const tag = new THREE.Mesh(
    GEO.plane,
    new THREE.MeshBasicMaterial({
      map: makeSignTexture(['New Golden', '牛金金 · 协调层'], floor.accent),
      transparent: true,
    })
  );
  tag.scale.set(2.0, 0.75, 1);
  tag.position.set(3.2, 2.7, -0.95);
  fg.add(tag);
}

function addFloorEdge(parent, w, d, y, color) {
  const m = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.08,
    metalness: 0.25,
    roughness: 0.45,
  });
  const hw = w / 2;
  const hd = d / 2;
  const segs = [
    [w, 0.04, 0.04, 0, y, hd],
    [w, 0.04, 0.04, 0, y, -hd],
    [0.04, 0.04, d, hw, y, 0],
    [0.04, 0.04, d, -hw, y, 0],
  ];
  for (const [sx, sy, sz, x, yy, z] of segs) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
    mesh.position.set(x, yy, z);
    parent.add(mesh);
  }
}

function addCurtainWall(parent, wallH, floor) {
  const glass = glassMat('#e0f2fe', floor.level === 0 ? 0.24 : 0.16);
  const frame = frameMat(floor.accent);

  // front / back / left full walls with mullions
  const panels = [
    { w: BUILDING_W - 0.4, h: wallH, x: 0, z: BUILDING_D / 2, ry: 0 },
    { w: BUILDING_W - 0.4, h: wallH, x: 0, z: -BUILDING_D / 2, ry: Math.PI },
    { w: BUILDING_D - 0.4, h: wallH, x: -BUILDING_W / 2, z: 0, ry: Math.PI / 2 },
  ];
  for (const p of panels) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), glass);
    pane.position.set(p.x, p.h / 2 + 0.22, p.z);
    pane.rotation.y = p.ry;
    parent.add(pane);
  }
  // right wall split around elevator
  for (const z of [-BUILDING_D * 0.32, BUILDING_D * 0.32]) {
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(BUILDING_D * 0.3, wallH), glass);
    pane.position.set(BUILDING_W / 2, wallH / 2 + 0.22, z);
    pane.rotation.y = -Math.PI / 2;
    parent.add(pane);
  }

  // mullions front
  const cols = 6;
  for (let i = 0; i <= cols; i++) {
    const x = -BUILDING_W / 2 + 0.3 + (i * (BUILDING_W - 0.6)) / cols;
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, wallH, 0.08), frame);
    v.position.set(x, wallH / 2 + 0.22, BUILDING_D / 2 + 0.02);
    parent.add(v);
  }
  // horizontal mullion
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(BUILDING_W - 0.3, 0.06, 0.08), frame);
  hBar.position.set(0, wallH * 0.55 + 0.22, BUILDING_D / 2 + 0.02);
  parent.add(hBar);
  // back mullions fewer
  for (let i = 0; i <= 4; i++) {
    const x = -BUILDING_W / 2 + 0.4 + (i * (BUILDING_W - 0.8)) / 4;
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.06, wallH, 0.08), frame);
    v.position.set(x, wallH / 2 + 0.22, -BUILDING_D / 2 - 0.02);
    parent.add(v);
  }

  // lobby: taller front opening already handled by doors at building level; keep glass above
  if (floor.level === 0) {
    // frosted side entry panels
    const side = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.4), glassMat('#e0f2fe', 0.4));
    side.position.set(-2.0, 1.4, BUILDING_D / 2 + 0.03);
    parent.add(side);
    const side2 = side.clone();
    side2.position.x = 2.0;
    parent.add(side2);
  }
}

function addRoof(root, totalH) {
  const roof = meshBox(
    BUILDING_W + 0.6,
    0.3,
    BUILDING_D + 0.6,
    mat('#e2e8f0', { metalness: 0.35, roughness: 0.4, emissive: '#bae6fd', emissiveIntensity: 0.05 }),
    0,
    totalH + 0.2,
    0
  );
  root.add(roof);
  // parapet
  root.add(meshBox(BUILDING_W + 0.7, 0.35, 0.12, frameMat(), 0, totalH + 0.45, BUILDING_D / 2 + 0.3));
  root.add(meshBox(BUILDING_W + 0.7, 0.35, 0.12, frameMat(), 0, totalH + 0.45, -BUILDING_D / 2 - 0.3));

  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.08, 1.8, 8),
    mat('#e2e8f0', { metalness: 0.8, roughness: 0.2, emissive: '#22d3ee', emissiveIntensity: 0.5 })
  );
  antenna.position.y = totalH + 1.2;
  root.add(antenna);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshBasicMaterial({ color: '#67e8f9' }));
  tip.position.y = totalH + 2.15;
  root.add(tip);
}

function addExteriorSignage(root, totalH) {
  const titleTex = createBuildingTitleTexture(BUILDING_NAME);
  const title = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 2.4),
    new THREE.MeshBasicMaterial({ map: titleTex, transparent: true, side: THREE.DoubleSide })
  );
  title.position.set(0, totalH + 0.95, BUILDING_D / 2 + 0.25);
  root.add(title);
  const titleBack = title.clone();
  titleBack.position.z = -BUILDING_D / 2 - 0.25;
  titleBack.rotation.y = Math.PI;
  root.add(titleBack);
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
          m.opacity = Math.min(0.28, Math.max(0.12, (m.userData._baseOpacity || 1) * 0.35));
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
