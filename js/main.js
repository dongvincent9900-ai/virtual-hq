import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FLOORS, SNAPSHOT_DATE, SNAPSHOT_ZONE, BUILDING_NAME, getFloorById, getAgentById } from './data.js';
import { buildTower, FLOOR_HEIGHT, BUILDING_W, BUILDING_D, resetFloorFocus, setFloorFocus } from './building.js';

const canvasHost = document.getElementById('canvas-host');
const floorList = document.getElementById('floor-list');
const detailPanel = document.getElementById('detail-panel');
const btnReset = document.getElementById('btn-reset');
const btnCloseDetail = document.getElementById('btn-close-detail');
const hintEl = document.getElementById('hint');
const snapshotBadge = document.getElementById('snapshot-badge');

snapshotBadge.textContent = `工作快照 · ${SNAPSHOT_DATE} · ${SNAPSHOT_ZONE}`;

const EYE_HEIGHT = 1.6;
const MOVE_SPEED = 4.2;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvasHost.clientWidth, canvasHost.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe8ff');
scene.fog = new THREE.FogExp2('#d7e9f8', 0.0045);

const camera = new THREE.PerspectiveCamera(55, canvasHost.clientWidth / canvasHost.clientHeight, 0.1, 220);
camera.position.set(22, 18, 26);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2;
controls.maxDistance = 60;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 12, 0);

setupLighting(scene);
addEnvironment(scene);

const tower = buildTower(scene);

let elevTargetY = 1.2;
let viewMode = 'exterior'; // exterior | interior
let currentFloorId = null;
const keys = new Set();

// UI floor list
FLOORS.slice()
  .reverse()
  .forEach((f) => {
    const btn = document.createElement('button');
    btn.className = 'floor-btn';
    btn.innerHTML = `<span class="dot" style="background:${f.accent}"></span><span class="txt"><strong>${f.label}</strong><small>${f.sceneNote || f.description}</small></span>`;
    btn.addEventListener('click', () => enterFloor(f.id));
    floorList.appendChild(btn);
  });

btnReset.addEventListener('click', () => {
  resetView();
  hideDetail();
  resetFloorFocus(tower);
  document.querySelectorAll('.floor-btn').forEach((b) => b.classList.remove('active'));
});
btnCloseDetail.addEventListener('click', hideDetail);

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    keys.add(k);
    if (viewMode === 'interior') e.preventDefault();
  }
  if (k === 'escape') resetView();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(tower.pickables, true);
  if (!hits.length) return;
  let obj = hits[0].object;
  while (obj && !obj.userData?.type) obj = obj.parent;
  if (!obj) return;
  if (obj.userData.type === 'agent') {
    showAgent(obj.userData.agentId);
    if (obj.userData.floorId) enterFloor(obj.userData.floorId, false);
  } else if (obj.userData.type === 'floor') {
    enterFloor(obj.userData.floorId);
  } else if (obj.userData.type === 'desk') {
    showAgent(obj.userData.agentId);
  }
});

function enterFloor(floorId, moveCam = true) {
  currentFloorId = floorId;
  const floor = getFloorById(floorId);
  if (!floor) return;

  [...floorList.children].forEach((el, idx) => {
    const f = FLOORS.slice().reverse()[idx];
    el.classList.toggle('active', f.id === floorId);
  });

  setFloorFocus(tower, floorId, true);
  elevTargetY = floor.level * FLOOR_HEIGHT + 1.2;

  if (moveCam) {
    viewMode = 'interior';
    const baseY = floor.level * FLOOR_HEIGHT;
    // stand near elevator aisle looking into the office — eye height
    const camPos = new THREE.Vector3(BUILDING_W / 2 - 4.2, baseY + EYE_HEIGHT, 2.4);
    const lookAt = new THREE.Vector3(-1.5, baseY + 1.45, -0.5);
    setInteriorControls(baseY);
    animateCamera(camPos, lookAt);
  }

  hintEl.textContent = `当前：${floor.label} · WASD 走动 · 拖动环顾 · Esc/整栋外观 退出`;
  if (floor.agents.length === 1) showAgent(floor.agents[0].id, true);
  else showFloorSummary(floor);
}

function setInteriorControls(baseY) {
  controls.minDistance = 0.4;
  controls.maxDistance = 9;
  controls.maxPolarAngle = Math.PI * 0.58;
  controls.minPolarAngle = 0.15;
  controls.enablePan = true;
  controls.target.y = baseY + 1.4;
}

function setExteriorControls() {
  controls.minDistance = 8;
  controls.maxDistance = 60;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minPolarAngle = 0;
  controls.enablePan = true;
}

function showFloorSummary(floor) {
  detailPanel.classList.add('open');
  detailPanel.querySelector('[data-field="title"]').textContent = floor.label;
  detailPanel.querySelector('[data-field="role"]').textContent = floor.sceneNote || '楼层导览';
  detailPanel.querySelector('[data-field="skill"]').textContent = '—';
  detailPanel.querySelector('[data-field="status"]').textContent = '可进入';
  detailPanel.querySelector('[data-field="progress"]').textContent = floor.description;
  detailPanel.querySelector('[data-field="accent"]').style.background = floor.accent;
}

function showAgent(agentId, open = true) {
  const found = getAgentById(agentId);
  if (!found) return;
  const { agent, floor } = found;
  if (open) detailPanel.classList.add('open');
  detailPanel.querySelector('[data-field="title"]').textContent = agent.name;
  detailPanel.querySelector('[data-field="role"]').textContent = `${agent.role} · ${floor.label}`;
  detailPanel.querySelector('[data-field="skill"]').textContent = agent.skill;
  detailPanel.querySelector('[data-field="status"]').textContent = agent.status;
  detailPanel.querySelector('[data-field="progress"]').textContent = agent.progress;
  detailPanel.querySelector('[data-field="accent"]').style.background = floor.accent;
}

function hideDetail() {
  detailPanel.classList.remove('open');
}

function resetView() {
  currentFloorId = null;
  viewMode = 'exterior';
  setExteriorControls();
  animateCamera(new THREE.Vector3(22, 18, 26), new THREE.Vector3(0, 12, 0));
  hintEl.textContent = '拖动旋转 · 滚轮缩放 · 点击楼层进入室内（人眼高度）';
  elevTargetY = 1.2;
  resetFloorFocus(tower);
}

let camAnim = null;
function animateCamera(toPos, toTarget) {
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const t0 = performance.now();
  const dur = 1000;
  camAnim = () => {
    const t = Math.min(1, (performance.now() - t0) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(fromPos, toPos, e);
    controls.target.lerpVectors(fromTarget, toTarget, e);
    if (t >= 1) camAnim = null;
  };
}

function setupLighting(scene) {
  const hemi = new THREE.HemisphereLight('#f0f9ff', '#94a3b8', 0.95);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff7ed', 1.55);
  sun.position.set(22, 42, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -10;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  const fill = new THREE.DirectionalLight('#dbeafe', 0.65);
  fill.position.set(-18, 16, -14);
  scene.add(fill);

  const ambient = new THREE.AmbientLight('#e2e8f0', 0.55);
  scene.add(ambient);

  // soft interior bounce
  const warm = new THREE.PointLight('#fff1c7', 0.45, 48, 2);
  warm.position.set(0, 10, 0);
  scene.add(warm);
}

function addEnvironment(scene) {
  // clear daytime sky
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(110, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vPos;
        void main(){
          float h = normalize(vPos).y;
          vec3 zenith = vec3(0.45, 0.72, 0.95);
          vec3 mid = vec3(0.70, 0.86, 0.98);
          vec3 horizon = vec3(0.93, 0.96, 0.99);
          vec3 ground = vec3(0.78, 0.84, 0.88);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.28, h));
          col = mix(col, zenith, smoothstep(0.25, 0.9, h));
          col = mix(ground, col, smoothstep(-0.25, 0.05, h));
          // soft sun glow
          float sun = pow(max(0.0, dot(normalize(vPos), normalize(vec3(0.35, 0.55, 0.2)))), 28.0);
          col += vec3(1.0, 0.95, 0.82) * sun * 0.35;
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  scene.add(sky);

  // daytime city skyline
  const city = new THREE.Group();
  const facadeColors = ['#e2e8f0', '#cbd5e1', '#f1f5f9', '#dbeafe', '#e0e7ff'];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const r = 38 + (i % 5) * 4 + Math.random() * 6;
    const h = 3 + Math.random() * 14;
    const w = 1.5 + Math.random() * 2.5;
    const bMat = new THREE.MeshStandardMaterial({
      color: facadeColors[i % facadeColors.length],
      roughness: 0.85,
      metalness: 0.08,
    });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), bMat);
    b.position.set(Math.cos(a) * r, h / 2 - 0.05, Math.sin(a) * r);
    city.add(b);
    if (Math.random() > 0.35) {
      const win = new THREE.Mesh(
        new THREE.PlaneGeometry(w * 0.7, h * 0.55),
        new THREE.MeshBasicMaterial({
          color: '#93c5fd',
          transparent: true,
          opacity: 0.35,
        })
      );
      win.position.copy(b.position);
      win.position.y = h * 0.45;
      win.lookAt(0, win.position.y, 0);
      city.add(win);
    }
  }
  scene.add(city);

  // light ground beyond plaza
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(70, 64),
    new THREE.MeshStandardMaterial({ color: '#c5d0db', roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);
}

function updateWalk(dt) {
  if (viewMode !== 'interior' || !currentFloorId) return;
  const floor = getFloorById(currentFloorId);
  if (!floor) return;
  const baseY = floor.level * FLOOR_HEIGHT;

  let forward = 0;
  let strafe = 0;
  if (keys.has('w') || keys.has('arrowup')) forward += 1;
  if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
  if (keys.has('a') || keys.has('arrowleft')) strafe -= 1;
  if (keys.has('d') || keys.has('arrowright')) strafe += 1;
  if (!forward && !strafe) {
    // keep camera at eye height
    camera.position.y = baseY + EYE_HEIGHT;
    return;
  }

  const offset = new THREE.Vector3().subVectors(camera.position, controls.target);
  const yaw = Math.atan2(offset.x, offset.z);
  const move = new THREE.Vector3();
  move.x = Math.sin(yaw) * -forward + Math.cos(yaw) * strafe;
  move.z = Math.cos(yaw) * -forward + -Math.sin(yaw) * strafe;
  if (move.lengthSq() > 0) move.normalize().multiplyScalar(MOVE_SPEED * dt);

  camera.position.x += move.x;
  camera.position.z += move.z;
  controls.target.x += move.x;
  controls.target.z += move.z;

  const b = tower.bounds;
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, b.minX, b.maxX);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, b.minZ, b.maxZ);
  controls.target.x = THREE.MathUtils.clamp(controls.target.x, b.minX, b.maxX);
  controls.target.z = THREE.MathUtils.clamp(controls.target.z, b.minZ, b.maxZ);

  camera.position.y = baseY + EYE_HEIGHT;
  controls.target.y = baseY + 1.35;
}

function onResize() {
  const w = canvasHost.clientWidth;
  const h = canvasHost.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  if (camAnim) camAnim();
  updateWalk(dt);
  controls.update();

  if (tower.elevatorCar) {
    tower.elevatorCar.position.y = THREE.MathUtils.lerp(tower.elevatorCar.position.y, elevTargetY, 0.04);
  }

  for (const avatar of tower.agentMeshes) {
    const phase = avatar.userData.phase || 0;
    const base = 0.22;
    avatar.position.y = base + Math.sin(t * 1.6 + phase) * 0.012;
  }
  for (const screen of tower.screenMeshes || []) {
    if (screen.material && screen.material.emissiveIntensity != null) {
      screen.material.emissiveIntensity = 0.4 + Math.sin(t * 2.5 + screen.id) * 0.12;
    }
  }

  renderer.render(scene, camera);
}
tick();

hintEl.textContent = '拖动旋转 · 滚轮缩放 · 点击楼层进入室内（人眼高度）';
document.getElementById('building-title').textContent = BUILDING_NAME;
setExteriorControls();

window.__virtualHQ = {
  enterFloor,
  resetView,
  camera,
  controls,
  renderer,
  scene,
  tower,
  get viewMode() {
    return viewMode;
  },
};
