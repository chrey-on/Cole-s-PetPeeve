import * as THREE from 'three';
import { createOutlinedToonMesh } from './toonShader';
import type { ToonPuppyRig } from './toonPuppyBuilder';

export type AccessoryId =
  | 'none'
  | 'beret'
  | 'daisy'
  | 'bandana'
  | 'shades'
  | 'crown'
  | 'strawberry';

export interface AccessoryOption {
  id: AccessoryId;
  label: string;
}

export const ACCESSORIES: AccessoryOption[] = [
  { id: 'none', label: 'None' },
  { id: 'beret', label: 'Beret' },
  { id: 'daisy', label: 'Daisy' },
  { id: 'bandana', label: 'Bandana' },
  { id: 'shades', label: 'Shades' },
  { id: 'crown', label: 'Crown' },
  { id: 'strawberry', label: 'Berry Cap' }
];

function disposeGroup(group: THREE.Object3D): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m.dispose());
    }
  });
}

export function attachBoneAccessory(
  rig: ToonPuppyRig,
  accId: AccessoryId,
  gradientMap: THREE.DataTexture,
  previousGroup: THREE.Group | null
): THREE.Group | null {
  if (previousGroup) {
    previousGroup.removeFromParent();
    disposeGroup(previousGroup);
  }
  if (accId === 'none') return null;

  const group = new THREE.Group();

  if (accId === 'beret') {
    const cap = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.145, 18, 14),
      '#e11d48',
      gradientMap,
      1.07,
      false
    );
    cap.scale.set(1.12, 0.42, 1.12);
    const stem = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.045, 8),
      '#3f2618',
      gradientMap,
      1.1,
      false
    );
    stem.position.y = 0.06;
    group.add(cap, stem);
    group.position.set(0.03, 0.025, 0);
    group.rotation.z = -0.22;
    rig.headAttach.add(group);
  } else if (accId === 'daisy') {
    const petalGeo = new THREE.SphereGeometry(0.032, 12, 10);
    petalGeo.scale(1.3, 0.45, 0.8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = createOutlinedToonMesh(petalGeo, '#ffffff', gradientMap, 1.12, false);
      p.position.set(Math.cos(a) * 0.045, 0, Math.sin(a) * 0.045);
      p.rotation.y = -a;
      group.add(p);
    }
    const center = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.024, 12, 10),
      '#facc15',
      gradientMap,
      1.12,
      false
    );
    group.add(center);
    group.position.set(0.145, -0.01, 0.08);
    group.rotation.x = 0.65;
    group.rotation.z = -0.5;
    rig.headAttach.add(group);
  } else if (accId === 'crown') {
    const base = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.082, 0.072, 0.062, 10),
      '#fbbf24',
      gradientMap,
      1.09,
      false
    );
    group.add(base);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = createOutlinedToonMesh(
        new THREE.ConeGeometry(0.022, 0.048, 8),
        '#fde047',
        gradientMap,
        1.1,
        false
      );
      spike.position.set(Math.cos(a) * 0.062, 0.046, Math.sin(a) * 0.062);
      group.add(spike);
    }
    const gem = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.018, 10, 8),
      '#fb7185',
      gradientMap,
      1.15,
      false
    );
    gem.position.set(0, 0.008, 0.075);
    group.add(gem);
    group.position.set(0, 0.042, 0.01);
    rig.headAttach.add(group);
  } else if (accId === 'shades') {
    const lensGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.016, 16);
    const lensL = createOutlinedToonMesh(lensGeo, '#ec4899', gradientMap, 1.12, false);
    const lensR = createOutlinedToonMesh(lensGeo, '#ec4899', gradientMap, 1.12, false);
    lensL.rotation.x = Math.PI / 2;
    lensR.rotation.x = Math.PI / 2;
    lensL.position.set(0.082, 0, 0);
    lensR.position.set(-0.082, 0, 0);

    const bridge = createOutlinedToonMesh(
      new THREE.BoxGeometry(0.07, 0.012, 0.012),
      '#3f2618',
      gradientMap,
      1.15,
      false
    );
    group.add(lensL, lensR, bridge);
    // Seated directly over the character's eyes on headAttach
    if (rig.kind === 'puppy') {
      group.position.set(0, -0.168, 0.215);
    } else {
      group.position.set(0, -0.19, 0.228);
    }
    rig.headAttach.add(group);
  } else if (accId === 'strawberry') {
    const cap = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.135, 18, 14),
      '#fb7185',
      gradientMap,
      1.07,
      false
    );
    cap.scale.set(1.05, 0.68, 1.05);
    const leaf = createOutlinedToonMesh(
      new THREE.ConeGeometry(0.072, 0.032, 6),
      '#4ade80',
      gradientMap,
      1.1,
      false
    );
    leaf.position.y = 0.092;
    leaf.rotation.x = Math.PI;
    group.add(cap, leaf);
    group.position.set(0, 0.02, 0);
    rig.headAttach.add(group);
  } else if (accId === 'bandana') {
    const scarf = createOutlinedToonMesh(
      new THREE.TorusGeometry(0.135, 0.03, 10, 20),
      '#ef4444',
      gradientMap,
      1.09,
      false
    );
    scarf.rotation.x = Math.PI / 2;
    const knot = createOutlinedToonMesh(
      new THREE.ConeGeometry(0.075, 0.13, 4),
      '#ef4444',
      gradientMap,
      1.09,
      false
    );
    knot.position.set(0, -0.055, 0.125);
    knot.rotation.x = Math.PI * 0.85;
    group.add(scarf, knot);
    group.position.set(0, -0.015, 0.01);
    rig.neckAttach.add(group);
  }

  return group;
}
