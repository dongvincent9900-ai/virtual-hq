import * as THREE from 'three';

/** 节制的完成彩带：单次爆发，粒子数有限，短寿命 */
export class ConfettiSystem {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
    this.geo = new THREE.BoxGeometry(0.06, 0.02, 0.1);
  }

  burst(worldPos, color = '#eab308', count = 36) {
    const n = Math.min(48, Math.max(12, count));
    const group = new THREE.Group();
    group.position.copy(worldPos);
    const particles = [];
    const colors = [color, '#22c55e', '#38bdf8', '#f472b6', '#fbbf24', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 0.95,
      });
      const m = new THREE.Mesh(this.geo, mat);
      m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 2.8,
        2.2 + Math.random() * 2.4,
        (Math.random() - 0.5) * 2.8
      );
      particles.push({ mesh: m, vel, life: 1.4 + Math.random() * 0.6, age: 0 });
      group.add(m);
    }
    this.scene.add(group);
    this.active.push({ group, particles });
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const burst = this.active[i];
      let alive = 0;
      for (const p of burst.particles) {
        p.age += dt;
        if (p.age >= p.life) {
          p.mesh.visible = false;
          continue;
        }
        alive++;
        p.vel.y -= 6.5 * dt;
        p.mesh.position.x += p.vel.x * dt;
        p.mesh.position.y += p.vel.y * dt;
        p.mesh.position.z += p.vel.z * dt;
        p.mesh.rotation.x += dt * 4;
        p.mesh.rotation.z += dt * 3;
        p.mesh.material.opacity = Math.max(0, 1 - p.age / p.life);
      }
      if (!alive) {
        this.scene.remove(burst.group);
        burst.group.traverse((o) => {
          if (o.geometry && o.geometry !== this.geo) o.geometry.dispose?.();
          if (o.material) o.material.dispose?.();
        });
        this.active.splice(i, 1);
      }
    }
  }
}
