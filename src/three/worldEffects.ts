import * as THREE from 'three';
import type { PropItemId, WeatherEffectId } from '../data/dogs';
import { createOutlinedToonMesh } from './toonShader';

export interface ActiveBubble {
  mesh: THREE.Group;
  vy: number;
  vx: number;
  vz: number;
  life: number;
  wobblePhase: number;
}

export interface ActiveProjectile {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  kind: 'fire' | 'heart';
}

interface WeatherParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotSpeed: number;
  phase: number;
}

export function disposeGroupTree(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const m = child as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    if (m.material) {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => mat.dispose());
    }
  });
}

export function buildLaserDot(): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#f43f5e' })
  );
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.055, 0.085, 20),
    new THREE.MeshBasicMaterial({ color: '#fda4af', side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.01;
  g.add(core, halo);
  g.visible = false;
  return g;
}

export function buildSpotlightRing(): THREE.Group {
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 32),
    new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.015;
  g.add(ring);
  g.visible = false;
  return g;
}

export function buildPropMesh(propId: PropItemId, gradientMap: THREE.DataTexture): THREE.Group {
  const g = new THREE.Group();

  if (propId === 'boombox') {
    const body = createOutlinedToonMesh(new THREE.BoxGeometry(0.46, 0.24, 0.16), '#334155', gradientMap, 1.06);
    body.position.y = 0.12;
    g.add(body);

    [-0.13, 0.13].forEach((sx) => {
      const speaker = createOutlinedToonMesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.03, 18),
        '#f43f5e',
        gradientMap,
        1.07,
        false
      );
      speaker.rotation.x = Math.PI / 2;
      speaker.position.set(sx, 0.12, 0.082);
      g.add(speaker);
    });

    const handle = createOutlinedToonMesh(
      new THREE.TorusGeometry(0.11, 0.016, 8, 16, Math.PI),
      '#facc15',
      gradientMap,
      1.07,
      false
    );
    handle.position.set(0, 0.24, 0);
    g.add(handle);
    return g;
  }

  if (propId === 'boba') {
    const cup = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.085, 0.062, 0.21, 18),
      '#fde68a',
      gradientMap,
      1.07
    );
    cup.position.y = 0.105;
    g.add(cup);

    const lid = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.085, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      '#f8fafc',
      gradientMap,
      1.06,
      false
    );
    lid.position.y = 0.21;
    g.add(lid);

    const straw = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.014, 0.014, 0.16, 10),
      '#fb7185',
      gradientMap,
      1.08,
      false
    );
    straw.position.set(0.018, 0.27, 0);
    straw.rotation.z = -0.15;
    g.add(straw);
    return g;
  }

  // Birthday Cake
  const base = createOutlinedToonMesh(
    new THREE.CylinderGeometry(0.17, 0.18, 0.14, 20),
    '#fbcfe8',
    gradientMap,
    1.07
  );
  base.position.y = 0.07;
  g.add(base);

  const icing = createOutlinedToonMesh(
    new THREE.CylinderGeometry(0.175, 0.175, 0.045, 20),
    '#fff1f2',
    gradientMap,
    1.06,
    false
  );
  icing.position.y = 0.14;
  g.add(icing);

  [-0.06, 0, 0.06].forEach((cx) => {
    const candle = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8),
      '#38bdf8',
      gradientMap,
      1.08,
      false
    );
    candle.position.set(cx, 0.2, 0);
    g.add(candle);

    const flame = new THREE.Mesh(
      new THREE.SphereGeometry(0.018, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#fde047' })
    );
    flame.scale.set(0.8, 1.4, 0.8);
    flame.position.set(cx, 0.255, 0);
    g.add(flame);
  });

  return g;
}

export function buildHeldPropMesh(
  propId: 'boba' | 'cake',
  gradientMap: THREE.DataTexture
): THREE.Group {
  const g = new THREE.Group();

  if (propId === 'boba') {
    const cup = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.052, 0.038, 0.125, 16),
      '#fde68a',
      gradientMap,
      1.07,
      false
    );
    cup.position.y = 0.045;
    g.add(cup);

    const pearlsBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.041, 0.039, 0.026, 14),
      new THREE.MeshBasicMaterial({ color: '#3f2618' })
    );
    pearlsBand.position.y = -0.002;
    g.add(pearlsBand);

    const lid = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.052, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      '#f8fafc',
      gradientMap,
      1.06,
      false
    );
    lid.position.y = 0.107;
    g.add(lid);

    const straw = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.009, 0.009, 0.095, 8),
      '#fb7185',
      gradientMap,
      1.08,
      false
    );
    straw.position.set(0.011, 0.145, 0);
    straw.rotation.z = -0.16;
    g.add(straw);
    return g;
  }

  // Mini Birthday Cake on tiny saucer
  const plate = createOutlinedToonMesh(
    new THREE.CylinderGeometry(0.072, 0.062, 0.012, 16),
    '#f8fafc',
    gradientMap,
    1.06,
    false
  );
  plate.position.y = 0.006;
  g.add(plate);

  const cakeBase = createOutlinedToonMesh(
    new THREE.CylinderGeometry(0.056, 0.058, 0.055, 16),
    '#fbcfe8',
    gradientMap,
    1.07,
    false
  );
  cakeBase.position.y = 0.04;
  g.add(cakeBase);

  const icing = createOutlinedToonMesh(
    new THREE.CylinderGeometry(0.059, 0.059, 0.02, 16),
    '#fff1f2',
    gradientMap,
    1.06,
    false
  );
  icing.position.y = 0.072;
  g.add(icing);

  const candle = createOutlinedToonMesh(
    new THREE.CylinderGeometry(0.007, 0.007, 0.042, 8),
    '#38bdf8',
    gradientMap,
    1.08,
    false
  );
  candle.position.y = 0.102;
  g.add(candle);

  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.011, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#fde047' })
  );
  flame.scale.set(0.8, 1.4, 0.8);
  flame.position.y = 0.132;
  g.add(flame);

  return g;
}

export function buildBubbleMesh(): THREE.Group {
  const g = new THREE.Group();
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 16, 14),
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.52,
    })
  );
  const rim = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 16, 14),
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      wireframe: false,
      transparent: true,
      opacity: 0.2,
    })
  );
  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  shine.position.set(-0.032, 0.035, 0.065);
  g.add(sphere, rim, shine);
  return g;
}

export function buildFireballMesh(gradientMap: THREE.DataTexture): THREE.Group {
  const g = new THREE.Group();
  const outer = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.068, 12, 10),
    '#fb923c',
    gradientMap,
    1.08,
    false
  );
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.042, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#fef08a' })
  );
  g.add(outer, core);
  return g;
}

export function buildHeartProjectileMesh(gradientMap: THREE.DataTexture): THREE.Group {
  const shape = new THREE.Shape();
  const s = 0.048;
  shape.moveTo(0, -s * 0.65);
  shape.bezierCurveTo(s * 0.9, -s * 0.1, s * 0.9, s * 0.75, 0, s * 0.35);
  shape.bezierCurveTo(-s * 0.9, s * 0.75, -s * 0.9, -s * 0.1, 0, -s * 0.65);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
  });
  geo.center();
  return createOutlinedToonMesh(geo, '#fb7185', gradientMap, 1.08, false);
}

export class WeatherFxSystem {
  public readonly group = new THREE.Group();
  private particles: WeatherParticle[] = [];
  private activeEffect: WeatherEffectId = 'none';

  public setEffect(effect: WeatherEffectId): void {
    if (this.activeEffect === effect) return;
    this.activeEffect = effect;
    this.clear();
    if (effect === 'none') return;

    const palette: Record<Exclude<WeatherEffectId, 'none'>, string[]> = {
      hearts: ['#fb7185', '#f43f5e', '#fda4af'],
      petals: ['#fbcfe8', '#f9a8d4', '#fda4af'],
      sparkles: ['#fde047', '#fef08a', '#bae6fd'],
      confetti: ['#fb7185', '#facc15', '#38bdf8', '#4ade80', '#a78bfa'],
    };

    const colors = palette[effect];
    const count = 26;
    for (let i = 0; i < count; i++) {
      const col = colors[i % colors.length];
      const geo =
        effect === 'confetti'
          ? new THREE.PlaneGeometry(0.055, 0.032)
          : effect === 'sparkles'
            ? new THREE.OctahedronGeometry(0.032, 0)
            : new THREE.SphereGeometry(0.03, 8, 8);
      const mat = new THREE.MeshBasicMaterial({
        color: col,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      });
      const mesh = new THREE.Mesh(geo, mat);
      if (effect === 'petals') {
        mesh.scale.set(1.2, 0.35, 0.9);
      }
      mesh.position.set(
        (Math.random() - 0.5) * 3.4,
        0.2 + Math.random() * 2.2,
        -1.8 + Math.random() * 2.6
      );
      this.group.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.28,
        vy: effect === 'hearts' ? 0.32 + Math.random() * 0.25 : -(0.28 + Math.random() * 0.25),
        vz: (Math.random() - 0.5) * 0.15,
        rotSpeed: (Math.random() - 0.5) * 3.2,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public update(dt: number): void {
    if (this.activeEffect === 'none') return;
    for (const p of this.particles) {
      p.phase += dt * 2.5;
      p.mesh.position.x += (p.vx + Math.sin(p.phase) * 0.16) * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.y += p.rotSpeed * dt;
      p.mesh.rotation.x += p.rotSpeed * 0.6 * dt;

      if (p.vy > 0 && p.mesh.position.y > 2.4) {
        p.mesh.position.y = 0.05;
        p.mesh.position.x = (Math.random() - 0.5) * 3.4;
      } else if (p.vy < 0 && p.mesh.position.y < 0.02) {
        p.mesh.position.y = 2.35;
        p.mesh.position.x = (Math.random() - 0.5) * 3.4;
      }
    }
  }

  public clear(): void {
    disposeGroupTree(this.group);
    this.group.clear();
    this.particles = [];
  }
}
