import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  FLOORS,
  SNAPSHOT_DATE,
  SNAPSHOT_ZONE,
  BUILDING_NAME,
  DEMO_MODE_DEFAULT,
  STATUS_DEFS,
  getFloorById,
  statusLabel,
  sanitizeNote,
} from './data.js';
import { buildTower, FLOOR_HEIGHT, BUILDING_W, BUILDING_D, resetFloorFocus, setFloorFocus } from './building.js';
import { preloadCharacters } from './avatars.js';
import { DemoController, enrichAgentDetail } from './demo.js';
import { ConfettiSystem } from './confetti.js';
import { fetchBtcQuote, formatBtcLine, getCachedBtc } from './btc.js';

const canvasHost = document.getElementById('canvas-host');
const floorList = document.getElementById('floor-list');
const detailPanel = document.getElementById('detail-panel');
const botPanel = document.getElementById('bot-panel');
const botList = document.getElementById('bot-list');
const statusLegend = document.getElementById('status-legend');
const btnReset = document.getElementById('btn-reset');
const btnCloseDetail = document.getElementById('btn-close-detail');
const btnDemo = document.getElementById('btn-demo');
const btnDayNight = document.getElementById('btn-daynight');
const btnBots = document.getElementById('btn-bots');
const hintEl = document.getElementById('hint');
const snapshotBadge = document.getElementById('snapshot-badge');
const btcChip = document.getElementById('btc-chip');
const mobileStick = document.getElementById('mobile-stick');
const stickKnob = document.getElementById('stick-knob');

snapshotBadge.textContent = `演示 · ${SNAPSHOT_DATE} · ${SNAPSHOT_ZONE}`;

const EYE_HEIGHT = 1.6;
const MOVE_SPEED = 4.2;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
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
camera.position.set(24, 16, 30);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 2;
controls.maxDistance = 60;
controls.maxPolarAngle = Math.PI * 0.49;
controls.target.set(0, 14, 0);
controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };

let lights;
let env;
let tower;
let confetti;
let demo;

let elevTargetY = 1.2;
let viewMode = 'exterior'; // exterior | interior
let currentFloorId = null;
let isNight = false;
let demoEnabled = DEMO_MODE_DEFAULT;
const keys = new Set();
const stick = { x: 0, y: 0, active: false };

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

  const warm = new THREE.PointLight('#fff1c7', 0.45, 48, 2);
  warm.position.set(0, 10, 0);
  scene.add(warm);

  // 夜间楼层暖光（白天强度为 0）
  const floorLamps = [];
  for (let i = 0; i < 8; i++) {
    const lamp = new THREE.PointLight('#fbbf24', 0, 12, 2);
    lamp.position.set(0, i * 3.6 + 2.4, 0);
    scene.add(lamp);
    floorLamps.push(lamp);
  }

  return { hemi, sun, fill, ambient, warm, floorLamps };
}

function addEnvironment(scene) {
  const daySkyMat = new THREE.ShaderMaterial({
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
        float sun = pow(max(0.0, dot(normalize(vPos), normalize(vec3(0.35, 0.55, 0.2)))), 28.0);
        col += vec3(1.0, 0.95, 0.82) * sun * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const nightSkyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vPos;
      void main(){
        float h = normalize(vPos).y;
        vec3 zenith = vec3(0.02, 0.04, 0.10);
        vec3 mid = vec3(0.05, 0.08, 0.16);
        vec3 horizon = vec3(0.10, 0.12, 0.20);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.35, h));
        col = mix(col, zenith, smoothstep(0.3, 0.95, h));
        float star = step(0.997, fract(sin(dot(normalize(vPos).xy, vec2(12.9898,78.233))) * 43758.5453));
        col += vec3(star) * 0.65 * smoothstep(0.1, 0.6, h);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 20), daySkyMat);
  scene.add(sky);

  const city = new THREE.Group();
  const cityWindows = [];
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
      cityWindows.push(win);
    }
  }
  scene.add(city);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(70, 64),
    new THREE.MeshStandardMaterial({ color: '#c5d0db', roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);

  return { sky, daySkyMat, nightSkyMat, city, cityWindows, ground };
}


async function boot() {
  lights = setupLighting(scene);
  env = addEnvironment(scene);
  // Shared env map so MeshPhysicalMaterial curtain glass can reflect sky/surroundings
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  snapshotBadge.textContent = '加载角色模型…';
  hintEl.textContent = '正在加载游戏角色资源，请稍候…';
  try {
    await preloadCharacters((done, total) => {
      snapshotBadge.textContent = `加载角色 ${done}/${total}`;
    });
  } catch (err) {
    console.error('character preload failed', err);
    snapshotBadge.textContent = '角色加载异常 · 备用形象';
  }

  try {
    tower = buildTower(scene);
  } catch (err) {
    console.error('buildTower failed', err);
    throw err;
  }
  confetti = new ConfettiSystem(scene);
  demo = new DemoController({
    tower,
    confetti,
    onStatusChange: () => {
      if (typeof renderBotList === 'function') renderBotList();
    },
  });
  demo.setEnabled(demoEnabled);
  snapshotBadge.textContent = `演示 · ${SNAPSHOT_DATE} · ${SNAPSHOT_ZONE}`;

  try {
    startApp();
  } catch (err) {
    console.error('startApp failed', err);
    throw err;
  }
  demo.syncAllVisuals();
}

// UI floor list (filled in startApp)
function renderBotList() {
  const rows = demo.getAllStates();
  botList.innerHTML = rows
    .map((r) => {
      const st = STATUS_DEFS[r.statusKey] || { label: r.statusKey, color: r.color };
      return `<button type="button" class="bot-row" data-agent="${r.id}" data-floor="${r.floorId}">
        <span class="dot" style="background:${st.color}"></span>
        <span>
          <strong>${r.name}</strong>
          <div class="meta">${r.role} · ${r.floorLabel}${r.reserved ? ' · 预留' : ''}</div>
          <span class="pill" style="border-color:${st.color};color:${st.color}">${st.label}</span>
          <div class="note">${sanitizeNote(r.note, 42)}</div>
        </span>
      </button>`;
    })
    .join('');
  botList.querySelectorAll('.bot-row').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-agent');
      const floorId = btn.getAttribute('data-floor');
      if (floorId) enterFloor(floorId);
      showAgent(id);
    });
  });
}

function startApp() {
FLOORS.slice()
  .reverse()
  .forEach((f) => {
    const btn = document.createElement('button');
    btn.className = 'floor-btn';
    btn.innerHTML = `<span class="dot" style="background:${f.accent}"></span><span class="txt"><strong>${f.label}</strong><small>${f.sceneNote || f.description}</small></span>`;
    btn.addEventListener('click', () => enterFloor(f.id));
    floorList.appendChild(btn);
  });

// status legend
statusLegend.innerHTML = Object.values(STATUS_DEFS)
  .map((s) => `<span class="legend-item"><i style="background:${s.color}"></i>${s.label}</span>`)
  .join('');

renderBotList();
updateDemoButton();
updateMobileStickVisibility();

btnReset.addEventListener('click', () => {
  resetView();
  hideDetail();
  resetFloorFocus(tower);
  document.querySelectorAll('.floor-btn').forEach((b) => b.classList.remove('active'));
});
btnCloseDetail.addEventListener('click', hideDetail);
btnDemo.addEventListener('click', () => {
  demoEnabled = !demoEnabled;
  demo.setEnabled(demoEnabled);
  updateDemoButton();
  snapshotBadge.textContent = demoEnabled
    ? `演示 · ${SNAPSHOT_DATE} · ${SNAPSHOT_ZONE}`
    : `演示已暂停 · ${SNAPSHOT_DATE}`;
});
btnDayNight.addEventListener('click', () => setNight(!isNight));
btnBots.addEventListener('click', () => {
  botPanel.classList.toggle('open');
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
    keys.add(k);
    if (viewMode === 'interior') e.preventDefault();
  }
  if (k === 'escape') resetView();
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

setupVirtualStick();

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
    const camPos = new THREE.Vector3(BUILDING_W / 2 - 4.2, baseY + EYE_HEIGHT, 2.4);
    const lookAt = new THREE.Vector3(-1.5, baseY + 1.45, -0.5);
    setInteriorControls(baseY);
    animateCamera(camPos, lookAt);
    updateMobileStickVisibility();
  }

  hintEl.textContent = `当前：${floor.label} · WASD/摇杆走动 · 拖动环顾 · Esc/整栋外观 退出`;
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
  const found = enrichAgentDetail(agentId, demo);
  if (!found) return;
  const { agent, floor, statusKey, note } = found;
  if (open) detailPanel.classList.add('open');
  detailPanel.querySelector('[data-field="title"]').textContent = agent.name;
  detailPanel.querySelector('[data-field="role"]').textContent = `${agent.role} · ${floor.label}`;
  detailPanel.querySelector('[data-field="skill"]').textContent = agent.skill;
  const pill = detailPanel.querySelector('[data-field="status"]');
  pill.textContent = statusLabel(statusKey);
  pill.style.borderColor = STATUS_DEFS[statusKey]?.color || '';
  pill.style.color = STATUS_DEFS[statusKey]?.color || '';
  detailPanel.querySelector('[data-field="progress"]').textContent = sanitizeNote(note, 120);
  detailPanel.querySelector('[data-field="accent"]').style.background = floor.accent;
}

function hideDetail() {
  detailPanel.classList.remove('open');
}

function resetView() {
  currentFloorId = null;
  viewMode = 'exterior';
  setExteriorControls();
  animateCamera(new THREE.Vector3(24, 16, 30), new THREE.Vector3(0, 14, 0));
  hintEl.textContent = '拖动旋转 · 滚轮缩放 · 点击楼层进入室内（人眼高度） · 演示默认开启';
  elevTargetY = 1.2;
  resetFloorFocus(tower);
  updateMobileStickVisibility();
}



function updateDemoButton() {
  btnDemo.classList.toggle('on', demoEnabled);
  btnDemo.setAttribute('aria-pressed', demoEnabled ? 'true' : 'false');
  btnDemo.textContent = demoEnabled ? '演示：开' : '演示：关';
}

function setNight(on) {
  isNight = !!on;
  document.body.classList.toggle('is-night', isNight);
  btnDayNight.classList.toggle('night-on', isNight);
  btnDayNight.setAttribute('aria-pressed', isNight ? 'true' : 'false');
  btnDayNight.textContent = isNight ? '白天' : '夜间';

  if (isNight) {
    scene.background = new THREE.Color('#0b1220');
    scene.fog.color.set('#0b1220');
    scene.fog.density = 0.012;
    renderer.toneMappingExposure = 0.85;
    lights.hemi.intensity = 0.22;
    lights.hemi.color.set('#1e293b');
    lights.hemi.groundColor.set('#020617');
    lights.sun.intensity = 0.15;
    lights.sun.color.set('#64748b');
    lights.fill.intensity = 0.12;
    lights.ambient.intensity = 0.25;
    lights.warm.intensity = 1.35;
    lights.warm.color.set('#fbbf24');
    lights.warm.distance = 60;
    (lights.floorLamps || []).forEach((l) => { l.intensity = 1.1; l.distance = 14; });
    if (env.sky?.material?.uniforms) {
      /* shader sky without uniforms — replace colors via onBeforeCompile skip; swap material colors by rebuilding fragment is heavy */
    }
    env.sky.visible = true;
    env.sky.material = env.nightSkyMat;
    env.cityWindows.forEach((w) => {
      w.material.color.set('#fbbf24');
      w.material.opacity = 0.75;
    });
    env.ground.material.color.set('#0f172a');
  } else {
    scene.background = new THREE.Color('#cfe8ff');
    scene.fog.color.set('#d7e9f8');
    scene.fog.density = 0.0045;
    renderer.toneMappingExposure = 1.12;
    lights.hemi.intensity = 0.95;
    lights.hemi.color.set('#f0f9ff');
    lights.hemi.groundColor.set('#94a3b8');
    lights.sun.intensity = 1.55;
    lights.sun.color.set('#fff7ed');
    lights.fill.intensity = 0.65;
    lights.ambient.intensity = 0.55;
    lights.warm.intensity = 0.45;
    lights.warm.color.set('#fff1c7');
    (lights.floorLamps || []).forEach((l) => { l.intensity = 0; });
    env.sky.material = env.daySkyMat;
    env.cityWindows.forEach((w) => {
      w.material.color.set('#93c5fd');
      w.material.opacity = 0.35;
    });
    env.ground.material.color.set('#c5d0db');
  }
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
  if (stick.active) {
    forward += -stick.y;
    strafe += stick.x;
  }
  if (!forward && !strafe) {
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

function setupVirtualStick() {
  if (!mobileStick || !stickKnob) return;
  const base = mobileStick.querySelector('.stick-base');
  let pid = null;
  const maxR = 36;

  const setKnob = (x, y) => {
    stickKnob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
  };

  const onDown = (e) => {
    if (viewMode !== 'interior') return;
    pid = e.pointerId;
    base.setPointerCapture(pid);
    stick.active = true;
    onMove(e);
  };
  const onMove = (e) => {
    if (!stick.active || e.pointerId !== pid) return;
    const rect = base.getBoundingClientRect();
    let dx = e.clientX - (rect.left + rect.width / 2);
    let dy = e.clientY - (rect.top + rect.height / 2);
    const len = Math.hypot(dx, dy) || 1;
    if (len > maxR) {
      dx = (dx / len) * maxR;
      dy = (dy / len) * maxR;
    }
    stick.x = dx / maxR;
    stick.y = dy / maxR;
    setKnob(dx, dy);
  };
  const onUp = (e) => {
    if (e.pointerId !== pid) return;
    stick.active = false;
    stick.x = 0;
    stick.y = 0;
    pid = null;
    setKnob(0, 0);
  };
  base.addEventListener('pointerdown', onDown);
  base.addEventListener('pointermove', onMove);
  base.addEventListener('pointerup', onUp);
  base.addEventListener('pointercancel', onUp);
}

function updateMobileStickVisibility() {
  const isNarrow = window.matchMedia('(max-width: 900px)').matches;
  if (!mobileStick) return;
  if (isNarrow && viewMode === 'interior') mobileStick.hidden = false;
  else mobileStick.hidden = true;
}

function onResize() {
  const w = canvasHost.clientWidth;
  const h = canvasHost.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  updateMobileStickVisibility();
}
window.addEventListener('resize', onResize);

async function refreshBtc() {
  const quote = await fetchBtcQuote();
  const { error } = getCachedBtc();
  const info = formatBtcLine(quote, error);
  if (tower.btcBoard?.userData?.paint) {
    tower.btcBoard.userData.paint(info);
  }
  btcChip.textContent = info.ok ? `BTC ${info.line1}` : `BTC：${info.line1}`;
  btcChip.title = info.line2;
}

refreshBtc();
setInterval(refreshBtc, 120000); // 2 分钟，节制刷新

const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, clock.getDelta());
  const t = clock.elapsedTime;
  if (camAnim) camAnim();
  updateWalk(dt);
  controls.update();
  demo.update(dt);
  confetti.update(dt);

  if (tower.elevatorCar) {
    tower.elevatorCar.position.y = THREE.MathUtils.lerp(tower.elevatorCar.position.y, elevTargetY, 0.04);
  }

  for (const avatar of tower.agentMeshes) {
    if (avatar.userData.mixer) {
      avatar.userData.mixer.update(dt);
    }
    const badge = avatar.userData.statusBadge;
    if (badge?.userData?.ring) {
      badge.userData.ring.rotation.z = t * 1.2;
    }
  }
  for (const screen of tower.screenMeshes || []) {
    if (screen.material && screen.material.emissiveIntensity != null) {
      const boost = isNight ? 0.55 : 0.4;
      screen.material.emissiveIntensity = boost + Math.sin(t * 2.5 + screen.id) * 0.12;
    }
  }

  // 夜间室内暖光随电梯高度略微跟随
  if (lights?.warm) {
    lights.warm.position.y = (currentFloorId ? getFloorById(currentFloorId)?.level || 2 : 3) * FLOOR_HEIGHT + 2.2;
  }

  renderer.render(scene, camera);
}
tick();

hintEl.textContent = '拖动旋转 · 滚轮缩放 · 点击楼层进入室内（人眼高度） · 演示默认开启';
document.getElementById('building-title').textContent = BUILDING_NAME;
setExteriorControls();

window.__virtualHQ = {
  enterFloor,
  resetView,
  camera,
  controls,
  renderer,
  scene,
  get tower() { return tower; },
  get demo() { return demo; },
  setNight,
  cancelCamAnim() { camAnim = null; },
  get viewMode() {
    return viewMode;
  },
  get isNight() {
    return isNight;
  },
};
} // end startApp

boot().catch((err) => {
  console.error('boot failed', err && (err.stack || err.message || String(err)));
  hintEl.textContent = '启动失败，请刷新重试';
});
