import * as THREE from 'three';

/**
 * Quaternius 角色绑定为 T-pose（手臂沿左右水平伸出）。
 * AnimationMixer 写入的是骨骼 local quaternion 的【绝对值】，不能直接用
 * 从 identity 出发的 qAxis(Z, ±，那会盖掉绑定姿势，把胳膊抬过头。
 *
 * 正确做法：先记下绑定四元数 bind，再写 track = bind * delta。
 * 实测：双臂共用 delta = rotateX(-1.35) 可收到身侧下垂。
 */

function qAxis(axis, angle) {
  return new THREE.Quaternion().setFromAxisAngle(axis.clone().normalize(), angle);
}

function qToArr(q) {
  return [q.x, q.y, q.z, q.w];
}

function trackQuat(name, times, quatList) {
  const values = [];
  for (const q of quatList) values.push(...qToArr(q));
  return new THREE.QuaternionKeyframeTrack(`${name}.quaternion`, times, values);
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);

/** 采集当前姿势为绑定参考（调用前请先 stop 掉所有 action） */
export function captureBindPose(root) {
  const bind = {};
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (o.isBone) bind[o.name] = o.quaternion.clone();
  });
  return bind;
}

function abs(bind, name, delta) {
  const b = bind[name];
  if (!b) return delta.clone();
  return b.clone().multiply(delta);
}

function slerpQ(a, b, t) {
  return a.clone().slerp(b, t);
}

/**
 * 为单个角色（其绑定姿势）生成动画剪辑。
 * @param {Record<string, THREE.Quaternion>} bind
 */
export function createCharacterClips(bind) {
  const clips = {};
  const has = (n) => !!bind[n];

  // ---- Idle：双臂下垂贴身，微弯肘 + 呼吸 ----
  {
    const t = [0, 1.2, 2.4];
    const armDown = qAxis(X, -1.35);
    const armDownBreath = qAxis(X, -1.32);
    const elbow = qAxis(X, -0.35);
    const elbow2 = qAxis(X, -0.42);

    const tracks = [];
    if (has('UpperArmL')) {
      tracks.push(
        trackQuat('UpperArmL', t, [
          abs(bind, 'UpperArmL', armDown),
          abs(bind, 'UpperArmL', armDownBreath),
          abs(bind, 'UpperArmL', armDown),
        ])
      );
    }
    if (has('UpperArmR')) {
      tracks.push(
        trackQuat('UpperArmR', t, [
          abs(bind, 'UpperArmR', armDown),
          abs(bind, 'UpperArmR', armDownBreath),
          abs(bind, 'UpperArmR', armDown),
        ])
      );
    }
    if (has('LowerArmL')) {
      tracks.push(
        trackQuat('LowerArmL', t, [
          abs(bind, 'LowerArmL', elbow),
          abs(bind, 'LowerArmL', elbow2),
          abs(bind, 'LowerArmL', elbow),
        ])
      );
    }
    if (has('LowerArmR')) {
      tracks.push(
        trackQuat('LowerArmR', t, [
          abs(bind, 'LowerArmR', elbow),
          abs(bind, 'LowerArmR', elbow2),
          abs(bind, 'LowerArmR', elbow),
        ])
      );
    }
    if (has('Chest')) {
      tracks.push(
        trackQuat('Chest', t, [
          abs(bind, 'Chest', qAxis(X, 0.03)),
          abs(bind, 'Chest', qAxis(X, -0.02)),
          abs(bind, 'Chest', qAxis(X, 0.03)),
        ])
      );
    }
    if (has('Head')) {
      tracks.push(
        trackQuat('Head', t, [
          abs(bind, 'Head', qAxis(Y, 0.05)),
          abs(bind, 'Head', qAxis(Y, -0.05)),
          abs(bind, 'Head', qAxis(Y, 0.05)),
        ])
      );
    }
    clips.idle = new THREE.AnimationClip('Idle', 2.4, tracks);
  }

  // ---- Walk：下垂基础上前后摆臂 + 交替迈腿 ----
  {
    const t = [0, 0.25, 0.5, 0.75, 1.0];
    const down = qAxis(X, -1.35);
    const armLFwd = down.clone().multiply(qAxis(Z, 0.45));
    const armLBack = down.clone().multiply(qAxis(Z, -0.35));
    const armRFwd = down.clone().multiply(qAxis(Z, -0.45));
    const armRBack = down.clone().multiply(qAxis(Z, 0.35));
    // 腿：绕 X 前后
    const legFwd = qAxis(X, 0.55);
    const legBack = qAxis(X, -0.45);
    const kneeBend = qAxis(X, 0.7);
    const kneeStr = qAxis(X, 0.08);
    const hipL = qAxis(Y, 0.06);
    const hipR = qAxis(Y, -0.06);
    const ID = new THREE.Quaternion();

    const frames4 = (a, b, c, d) => [a, b, c, d, a];

    const tracks = [];
    if (has('UpperLegL')) {
      const a = abs(bind, 'UpperLegL', legFwd);
      const c = abs(bind, 'UpperLegL', legBack);
      tracks.push(
        trackQuat(
          'UpperLegL',
          t,
          frames4(a, slerpQ(a, c, 0.5), c, slerpQ(c, a, 0.5))
        )
      );
    }
    if (has('UpperLegR')) {
      const a = abs(bind, 'UpperLegR', legBack);
      const c = abs(bind, 'UpperLegR', legFwd);
      tracks.push(
        trackQuat(
          'UpperLegR',
          t,
          frames4(a, slerpQ(a, c, 0.5), c, slerpQ(c, a, 0.5))
        )
      );
    }
    if (has('LowerLegL')) {
      const str = abs(bind, 'LowerLegL', kneeStr);
      const bend = abs(bind, 'LowerLegL', kneeBend);
      tracks.push(trackQuat('LowerLegL', t, frames4(str, bend, str, slerpQ(str, bend, 0.4))));
    }
    if (has('LowerLegR')) {
      const str = abs(bind, 'LowerLegR', kneeStr);
      const bend = abs(bind, 'LowerLegR', kneeBend);
      tracks.push(trackQuat('LowerLegR', t, frames4(str, slerpQ(str, bend, 0.4), str, bend)));
    }
    if (has('UpperArmL')) {
      const a = abs(bind, 'UpperArmL', armLBack);
      const c = abs(bind, 'UpperArmL', armLFwd);
      tracks.push(trackQuat('UpperArmL', t, frames4(a, slerpQ(a, c, 0.5), c, slerpQ(c, a, 0.5))));
    }
    if (has('UpperArmR')) {
      const a = abs(bind, 'UpperArmR', armRFwd);
      const c = abs(bind, 'UpperArmR', armRBack);
      tracks.push(trackQuat('UpperArmR', t, frames4(a, slerpQ(a, c, 0.5), c, slerpQ(c, a, 0.5))));
    }
    if (has('Hips')) {
      tracks.push(
        trackQuat('Hips', t, frames4(abs(bind, 'Hips', hipL), abs(bind, 'Hips', ID), abs(bind, 'Hips', hipR), abs(bind, 'Hips', ID)))
      );
    }
    clips.walk = new THREE.AnimationClip('Walk', 1.0, tracks);
  }

  // ---- Typing ----
  {
    const t = [0, 0.55, 1.1];
    // 从下垂再向前抬起打字
    const upper = qAxis(X, -0.55); // less down + forward relative to bind via multiply chain
    // Better: start from down then pitch forward: down * rotateZ for inward * rotateX
    const typeL = qAxis(X, -0.85).multiply(qAxis(Z, 0.35));
    const typeR = qAxis(X, -0.85).multiply(qAxis(Z, -0.35));
    // Actually for typing arms should come forward from T-pose: rotateX negative from bind less extreme than full down
    // Empirically: bind * Rx(-0.9) * Rz(±0.4) points somewhat forward-down
    const uL = qAxis(X, -0.95).multiply(qAxis(Z, 0.5));
    const uR = qAxis(X, -0.95).multiply(qAxis(Z, -0.5));
    const lowA = qAxis(X, -0.85);
    const lowB = qAxis(X, -0.65);
    const tracks = [];
    if (has('UpperArmL')) tracks.push(trackQuat('UpperArmL', t, [abs(bind,'UpperArmL',uL), abs(bind,'UpperArmL',uL), abs(bind,'UpperArmL',uL)]));
    if (has('UpperArmR')) tracks.push(trackQuat('UpperArmR', t, [abs(bind,'UpperArmR',uR), abs(bind,'UpperArmR',uR), abs(bind,'UpperArmR',uR)]));
    if (has('LowerArmL')) tracks.push(trackQuat('LowerArmL', t, [abs(bind,'LowerArmL',lowA), abs(bind,'LowerArmL',lowB), abs(bind,'LowerArmL',lowA)]));
    if (has('LowerArmR')) tracks.push(trackQuat('LowerArmR', t, [abs(bind,'LowerArmR',lowB), abs(bind,'LowerArmR',lowA), abs(bind,'LowerArmR',lowB)]));
    if (has('Head')) tracks.push(trackQuat('Head', t, [abs(bind,'Head',qAxis(X,0.2)), abs(bind,'Head',qAxis(X,0.24)), abs(bind,'Head',qAxis(X,0.2))]));
    if (has('Chest')) tracks.push(trackQuat('Chest', t, [abs(bind,'Chest',qAxis(X,0.08)), abs(bind,'Chest',qAxis(X,0.1)), abs(bind,'Chest',qAxis(X,0.08))]));
    clips.typing = new THREE.AnimationClip('Typing', 1.1, tracks);
  }

  // ---- Reviewing ----
  {
    const t = [0, 1.0, 2.0];
    const down = qAxis(X, -1.35);
    const raiseR = qAxis(X, -0.7).multiply(qAxis(Z, -0.35));
    const tracks = [];
    if (has('UpperArmL')) tracks.push(trackQuat('UpperArmL', t, [abs(bind,'UpperArmL',down), abs(bind,'UpperArmL',down), abs(bind,'UpperArmL',down)]));
    if (has('UpperArmR')) {
      const a = abs(bind, 'UpperArmR', raiseR);
      const b = abs(bind, 'UpperArmR', raiseR.clone().multiply(qAxis(X, 0.08)));
      tracks.push(trackQuat('UpperArmR', t, [a, b, a]));
    }
    if (has('LowerArmR')) {
      const a = abs(bind, 'LowerArmR', qAxis(X, -0.7));
      const b = abs(bind, 'LowerArmR', qAxis(X, -0.5));
      tracks.push(trackQuat('LowerArmR', t, [a, b, a]));
    }
    if (has('LowerArmL')) tracks.push(trackQuat('LowerArmL', t, [abs(bind,'LowerArmL',qAxis(X,-0.35)), abs(bind,'LowerArmL',qAxis(X,-0.35)), abs(bind,'LowerArmL',qAxis(X,-0.35))]));
    if (has('Head')) tracks.push(trackQuat('Head', t, [abs(bind,'Head',qAxis(X,0.1)), abs(bind,'Head',qAxis(Y,0.12)), abs(bind,'Head',qAxis(X,0.1))]));
    clips.reviewing = new THREE.AnimationClip('Reviewing', 2.0, tracks);
  }

  // ---- Presenting ----
  {
    const t = [0, 1.0, 2.0];
    const down = qAxis(X, -1.35);
    const raiseR = qAxis(X, -0.25).multiply(qAxis(Z, -0.2)); // more upward from bind
    // From T-pose, small |Rx| keeps arm higher; Rx~0 is T, Rx~-1.35 is down. So presenting raise ≈ Rx(-0.2)
    const upR = qAxis(X, -0.15);
    const tracks = [];
    if (has('UpperArmL')) tracks.push(trackQuat('UpperArmL', t, [abs(bind,'UpperArmL',down), abs(bind,'UpperArmL',down), abs(bind,'UpperArmL',down)]));
    if (has('UpperArmR')) {
      const a = abs(bind, 'UpperArmR', upR);
      const b = abs(bind, 'UpperArmR', upR.clone().multiply(qAxis(Z, -0.15)));
      tracks.push(trackQuat('UpperArmR', t, [a, b, a]));
    }
    if (has('LowerArmR')) tracks.push(trackQuat('LowerArmR', t, [abs(bind,'LowerArmR',qAxis(X,-0.2)), abs(bind,'LowerArmR',qAxis(X,-0.1)), abs(bind,'LowerArmR',qAxis(X,-0.2))]));
    if (has('LowerArmL')) tracks.push(trackQuat('LowerArmL', t, [abs(bind,'LowerArmL',qAxis(X,-0.35)), abs(bind,'LowerArmL',qAxis(X,-0.35)), abs(bind,'LowerArmL',qAxis(X,-0.35))]));
    if (has('Head')) tracks.push(trackQuat('Head', t, [abs(bind,'Head',qAxis(Y,-0.08)), abs(bind,'Head',qAxis(Y,0.1)), abs(bind,'Head',qAxis(Y,-0.08))]));
    clips.presenting = new THREE.AnimationClip('Presenting', 2.0, tracks);
  }

  // ---- Help：举手 ----
  {
    const t = [0, 0.35, 0.7];
    const down = qAxis(X, -1.35);
    // Raise: closer to T-pose / above — Rx small negative or slight positive
    const upR = qAxis(X, 0.15);
    const tracks = [];
    if (has('UpperArmL')) tracks.push(trackQuat('UpperArmL', t, [abs(bind,'UpperArmL',down), abs(bind,'UpperArmL',down), abs(bind,'UpperArmL',down)]));
    if (has('UpperArmR')) {
      const a = abs(bind, 'UpperArmR', upR);
      const b = abs(bind, 'UpperArmR', upR.clone().multiply(qAxis(Z, -0.2)));
      tracks.push(trackQuat('UpperArmR', t, [a, b, a]));
    }
    if (has('LowerArmR')) tracks.push(trackQuat('LowerArmR', t, [abs(bind,'LowerArmR',qAxis(X,-0.25)), abs(bind,'LowerArmR',qAxis(X,-0.1)), abs(bind,'LowerArmR',qAxis(X,-0.25))]));
    if (has('Head')) tracks.push(trackQuat('Head', t, [abs(bind,'Head',qAxis(Y,0.08)), abs(bind,'Head',qAxis(Y,-0.08)), abs(bind,'Head',qAxis(Y,0.08))]));
    clips.help = new THREE.AnimationClip('Help', 0.7, tracks);
  }

  return clips;
}

export function pickAnimName({ walking, statusKey, pose }) {
  if (walking) return 'walk';
  if (statusKey === 'help') return 'help';
  if (statusKey === 'working' || statusKey === 'browsing') {
    if (pose === 'presenting') return 'presenting';
    if (pose === 'reviewing') return 'reviewing';
    return 'typing';
  }
  if (statusKey === 'thinking') return 'reviewing';
  if (pose === 'presenting') return 'presenting';
  if (pose === 'typing') return 'typing';
  if (pose === 'reviewing') return 'reviewing';
  return 'idle';
}
