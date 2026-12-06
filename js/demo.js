import * as THREE from 'three';
import {
  STATUS_DEFS,
  listDemoAgents,
  pickDemoNote,
  sanitizeNote,
  getAgentById,
} from './data.js';

const STATUS_CYCLE = ['working', 'thinking', 'browsing', 'help', 'idle', 'done', 'working'];
const AISLE_X = 3.4;

/**
 * 前端演示控制器：循环切换状态、走向工位/休息区、完成时触发彩带。
 * 不依赖任何后端上报。
 */
export class DemoController {
  constructor({ tower, confetti, onStatusChange }) {
    this.tower = tower;
    this.confetti = confetti;
    this.onStatusChange = onStatusChange;
    this.enabled = true;
    this.runtime = new Map(); // agentId -> { statusKey, note, path, pathIdx }
    this._accum = 0;
    this._agentTimers = new Map();
    this._initRuntime();
  }

  _initRuntime() {
    for (const { agent } of listDemoAgents()) {
      const statusKey = agent.statusKey || 'idle';
      this.runtime.set(agent.id, {
        statusKey,
        note: sanitizeNote(agent.progress || pickDemoNote(statusKey)),
        path: null,
        pathIdx: 0,
        reserved: !!agent.reserved,
        movable: agent.movable !== false && !agent.reserved,
      });
      this._agentTimers.set(agent.id, 4 + Math.random() * 8);
    }
  }

  setEnabled(on) {
    this.enabled = !!on;
  }

  getState(agentId) {
    return this.runtime.get(agentId) || null;
  }

  getAllStates() {
    const out = [];
    for (const { agent, floor } of listDemoAgents()) {
      const st = this.runtime.get(agent.id);
      out.push({
        id: agent.id,
        name: agent.name,
        role: agent.role,
        floorId: floor.id,
        floorLabel: floor.label,
        accent: floor.accent,
        reserved: !!agent.reserved,
        statusKey: st?.statusKey || agent.statusKey || 'idle',
        note: st?.note || '',
        color: STATUS_DEFS[st?.statusKey || agent.statusKey]?.color || floor.accent,
      });
    }
    return out;
  }

  applyStatus(agentId, statusKey, note) {
    const st = this.runtime.get(agentId);
    if (!st || st.reserved) return;
    const prev = st.statusKey;
    st.statusKey = statusKey;
    st.note = sanitizeNote(note || pickDemoNote(statusKey));
    const avatar = this._findAvatar(agentId);
    if (avatar) {
      this._updateAvatarVisual(avatar, statusKey);
      this._planWalk(avatar, statusKey);
      if (statusKey === 'done' && prev !== 'done' && this.confetti) {
        const wp = new THREE.Vector3();
        avatar.getWorldPosition(wp);
        wp.y += 1.4;
        this.confetti.burst(wp, STATUS_DEFS.done.color, 32);
      }
    }
    this.onStatusChange?.(agentId, st);
  }

  _findAvatar(agentId) {
    return this.tower.agentMeshes.find((a) => a.userData.agentId === agentId);
  }

  _updateAvatarVisual(avatar, statusKey) {
    avatar.userData.statusKey = statusKey;
    const badge = avatar.userData.statusBadge;
    if (badge) {
      const color = STATUS_DEFS[statusKey]?.color || '#94a3b8';
      if (badge.material) {
        badge.material.color.set(color);
        badge.material.emissive?.set?.(color);
      }
      if (badge.userData?.ring?.material) {
        badge.userData.ring.material.color.set(color);
      }
      if (badge.userData?.helpMark) {
        badge.userData.helpMark.visible = statusKey === 'help';
      }
    }
    if (avatar.userData.groundRing?.material) {
      avatar.userData.groundRing.material.color.set(STATUS_DEFS[statusKey]?.color || '#94a3b8');
      avatar.userData.groundRing.material.opacity = statusKey === 'help' ? 0.55 : 0.28;
    }
    avatar.userData.syncAnim?.();
  }

  _planWalk(avatar, statusKey) {
    const st = this.runtime.get(avatar.userData.agentId);
    if (!st?.movable) return;
    const home = avatar.userData.homePos;
    const rest = avatar.userData.restPos;
    if (!home) return;
    let target;
    if (statusKey === 'idle') {
      target = rest || home;
    } else {
      target = home;
    }
    const from = { x: avatar.position.x, z: avatar.position.z };
    const to = { x: target.x, z: target.z };
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    if (dist < 0.15) {
      st.path = null;
      st.pathIdx = 0;
      return;
    }
    // 简单折线：先到过道，再到目标，避免穿桌
    st.path = [
      { x: AISLE_X, z: from.z },
      { x: AISLE_X, z: to.z },
      { x: to.x, z: to.z },
    ];
    st.pathIdx = 0;
  }

  update(dt) {
    // 行走 + 动画状态
    for (const avatar of this.tower.agentMeshes) {
      const id = avatar.userData.agentId;
      const st = this.runtime.get(id);
      if (!st?.movable || !st.path) {
        if (avatar.userData.walking) {
          avatar.userData.walking = false;
          avatar.position.y = avatar.userData.baseY ?? 0.22;
          avatar.userData.syncAnim?.();
        }
        continue;
      }
      const goal = st.path[st.pathIdx];
      if (!goal) {
        st.path = null;
        avatar.userData.walking = false;
        avatar.userData.syncAnim?.();
        continue;
      }
      const dx = goal.x - avatar.position.x;
      const dz = goal.z - avatar.position.z;
      const dist = Math.hypot(dx, dz);
      const speed = 1.35;
      if (dist < 0.08) {
        st.pathIdx += 1;
        if (st.pathIdx >= st.path.length) {
          st.path = null;
          avatar.userData.walking = false;
          avatar.position.y = avatar.userData.baseY ?? 0.22;
          // 面向工位或休息
          if (st.statusKey === 'idle' && avatar.userData.restFacing != null) {
            avatar.rotation.y = avatar.userData.restFacing;
          } else if (avatar.userData.homeFacing != null) {
            avatar.rotation.y = avatar.userData.homeFacing;
          }
          avatar.userData.syncAnim?.();
        }
        continue;
      }
      if (!avatar.userData.walking) {
        avatar.userData.walking = true;
        avatar.userData.syncAnim?.();
      }
      const step = Math.min(dist, speed * dt);
      avatar.position.x += (dx / dist) * step;
      avatar.position.z += (dz / dist) * step;
      avatar.rotation.y = Math.atan2(dx, dz);
      avatar.position.y = avatar.userData.baseY ?? 0.22;
    }

    if (!this.enabled) return;

    // 定时切换状态
    this._accum += dt;
    for (const { agent } of listDemoAgents()) {
      if (agent.reserved || agent.movable === false) continue;
      let t = this._agentTimers.get(agent.id) ?? 6;
      t -= dt;
      if (t <= 0) {
        const st = this.runtime.get(agent.id);
        const cur = st?.statusKey || 'idle';
        const idx = STATUS_CYCLE.indexOf(cur);
        const next = STATUS_CYCLE[(idx >= 0 ? idx + 1 : 0) % STATUS_CYCLE.length];
        this.applyStatus(agent.id, next);
        t = 5 + Math.random() * 9;
      }
      this._agentTimers.set(agent.id, t);
    }
  }

  /** 启动时对齐场景视觉 */
  syncAllVisuals() {
    for (const [id, st] of this.runtime) {
      const avatar = this._findAvatar(id);
      if (avatar) {
        this._updateAvatarVisual(avatar, st.statusKey);
        // 空闲的初始放休息区
        if (st.movable && st.statusKey === 'idle' && avatar.userData.restPos) {
          avatar.position.x = avatar.userData.restPos.x;
          avatar.position.z = avatar.userData.restPos.z;
          if (avatar.userData.restFacing != null) avatar.rotation.y = avatar.userData.restFacing;
        }
      }
      this.onStatusChange?.(id, st);
    }
  }

  forceCycleOnce() {
    for (const { agent } of listDemoAgents()) {
      if (agent.reserved) continue;
      const st = this.runtime.get(agent.id);
      const cur = st?.statusKey || 'idle';
      const idx = STATUS_CYCLE.indexOf(cur);
      const next = STATUS_CYCLE[(idx >= 0 ? idx + 1 : 0) % STATUS_CYCLE.length];
      this.applyStatus(agent.id, next);
    }
  }
}

export function enrichAgentDetail(agentId, demo) {
  const found = getAgentById(agentId);
  if (!found) return null;
  const st = demo?.getState(agentId);
  return {
    ...found,
    statusKey: st?.statusKey || found.agent.statusKey || 'idle',
    note: st?.note || found.agent.progress,
  };
}
