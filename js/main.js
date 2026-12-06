import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { FLOORS, SNAPSHOT_DATE, SNAPSHOT_ZONE, BUILDING_NAME, getFloorById, getAgentById } from './data.js';
import { buildTower, FLOOR_HEIGHT, resetFloorFocus, setFloorFocus } from './building.js';

const canvasHost = document.getElementById('canvas-host');
const sidebar = document.getElementById('sidebar');
const floorList = document.getElementById('floor-list');
const detailPanel = document.getElementById('detail-panel');
const btnReset = document.getElementById('btn-reset');
const btnCloseDetail = document.getElementById('btn-close-detail');
const hintEl = document.getElementById('hint');
const snapshotBadge = document.getElementById('snapshot-badge');

snapshotBadge.textContent = `工作快照 · ${SNAPSHOT_DATE} · ${SNAPSHOT_ZONE}`;

// —— 场景 ——
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvasHost.clientWidth, canvasHost.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
canvasHost.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#020617');
scene.fog = new THREE.FogExp2('#020617', 0.012);

const camera = new THREE.PerspectiveCamera(48, canvasHost.clientWidth / canvasHost.clientHeight, 0.1, 200);
camera.position.set(18, 16, 22);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 6;
controls.maxDistance = 55;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 10, 0);

// 黄昏/元宇宙照明
const hemi = new THREE.HemisphereLight('#c4b5fd', '#0f172a', 0.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fca5a5', 0.85);
sun.position.set(-20, 28, 12);
scene.add(sun);
const moon = new THREE.DirectionalLight('#67e8f9', 0.55);
moon.position.set(16, 18, -14);
scene.add(moon);
const ambient = new THREE.AmbientLight('#1e293b', 0.45);
scene.add(ambient);

// 城市远景光点
addCityLights(scene);

const tower = buildTower(scene);

// 电梯往复
let elevTargetY = 1;
let elevPhase = 0;

// UI 楼层列表
FLOORS.slice()
  .reverse()
  .forEach((f) => {
    const btn = document.createElement('button');
    btn.className = 'floor-btn';
    btn.innerHTML = `<span class="dot" style="background:${f.accent}"></span><span class="txt"><strong>${f.label}</strong><small>${f.description}</small></span>`;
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

// 拾取
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let currentFloorId = null;

renderer.domElement.addEventListener('pointerdown', (e) => {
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
  document.querySelectorAll('.floor-btn').forEach((b, i) => {
    // reverse order in list
  });
  [...floorList.children].forEach((el) => {
    el.classList.toggle('active', el.textContent.includes(floor.short) || el.textContent.includes(floor.label.split('·')[0].trim()));
  });
  // better active match
  [...floorList.children].forEach((el, idx) => {
    const f = FLOORS.slice().reverse()[idx];
    el.classList.toggle('active', f.id === floorId);
  });

  setFloorFocus(tower, floorId, true);
  elevTargetY = floor.level * FLOOR_HEIGHT + 1.0;
  if (moveCam) {
    const y = floor.level * FLOOR_HEIGHT + 1.4;
    animateCamera(new THREE.Vector3(6.5, y + 1.8, 7.5), new THREE.Vector3(0, y + 0.4, 0));
  }
  hintEl.textContent = `当前：${floor.label} · 点击人物或铭牌查看工作情况`;
  // 若该层只有一人，也可预填侧栏摘要
  if (floor.agents.length === 1) {
    showAgent(floor.agents[0].id, true);
  } else {
    showFloorSummary(floor);
  }
}

function showFloorSummary(floor) {
  detailPanel.classList.add('open');
  detailPanel.querySelector('[data-field="title"]').textContent = floor.label;
  detailPanel.querySelector('[data-field="role"]').textContent = '楼层导览';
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
  animateCamera(new THREE.Vector3(18, 16, 22), new THREE.Vector3(0, 10, 0));
  hintEl.textContent = '拖动旋转 · 滚轮缩放 · 点击楼层或人物';
  elevTargetY = 1;
}

let camAnim = null;
function animateCamera(toPos, toTarget) {
  const fromPos = camera.position.clone();
  const fromTarget = controls.target.clone();
  const t0 = performance.now();
  const dur = 900;
  camAnim = () => {
    const t = Math.min(1, (performance.now() - t0) / dur);
    const e = 1 - Math.pow(1 - t, 3);
    camera.position.lerpVectors(fromPos, toPos, e);
    controls.target.lerpVectors(fromTarget, toTarget, e);
    if (t >= 1) camAnim = null;
  };
}

function addCityLights(scene) {
  const geo = new THREE.BufferGeometry();
  const n = 400;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 18 + Math.random() * 40;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = Math.random() * 12;
    pos[i * 3 + 2] = Math.sin(a) * r;
    const c = new THREE.Color().setHSL(0.5 + Math.random() * 0.2, 0.7, 0.55 + Math.random() * 0.2);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ size: 0.15, vertexColors: true, transparent: true, opacity: 0.85 })
  );
  scene.add(pts);

  // 地平线渐变穹顶
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(90, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {},
      vertexShader: `varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vPos;
        void main(){
          float h = normalize(vPos).y;
          vec3 top = vec3(0.02, 0.04, 0.12);
          vec3 mid = vec3(0.25, 0.12, 0.35);
          vec3 bot = vec3(0.05, 0.08, 0.18);
          vec3 col = mix(bot, mid, smoothstep(-0.2, 0.15, h));
          col = mix(col, top, smoothstep(0.15, 0.7, h));
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  scene.add(sky);
}

function onResize() {
  const w = canvasHost.clientWidth;
  const h = canvasHost.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', onResize);

// 动画循环
const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const t = clock.getElapsedTime();
  if (camAnim) camAnim();
  controls.update();

  // 电梯平滑
  if (tower.elevatorCar) {
    elevPhase += 0.01;
    const y = THREE.MathUtils.lerp(tower.elevatorCar.position.y, elevTargetY, 0.04);
    tower.elevatorCar.position.y = y;
  }

  // 人物轻呼吸 + 屏幕闪烁
  for (const avatar of tower.agentMeshes) {
    const phase = avatar.userData.phase || 0;
    avatar.position.y = 0.12 + Math.sin(t * 1.6 + phase) * 0.012;
  }
  tower.root.traverse((obj) => {
    if (obj.userData?.screen) {
      obj.userData.screen.material.emissiveIntensity = 0.4 + Math.sin(t * 3 + obj.id) * 0.15;
    }
  });

  renderer.render(scene, camera);
}
tick();

// 首屏提示
hintEl.textContent = '拖动旋转 · 滚轮缩放 · 点击楼层或人物';
document.getElementById('building-title').textContent = BUILDING_NAME;

// 供预览脚本调用
window.__virtualHQ = { enterFloor, resetView, camera, controls, renderer, scene, tower };
