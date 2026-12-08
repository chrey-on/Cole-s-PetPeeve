import * as THREE from 'three';
import { createOutlinedToonMesh, INK_COLOR } from './toonShader';

export function createHeartEyeMesh(
  gradientMap: THREE.DataTexture,
  size = 0.042,
  color = '#f43f5e'
): THREE.Group {
  const shape = new THREE.Shape();
  shape.moveTo(0, -size * 0.65);
  shape.bezierCurveTo(size * 0.9, -size * 0.1, size * 0.9, size * 0.75, 0, size * 0.35);
  shape.bezierCurveTo(-size * 0.9, size * 0.75, -size * 0.9, -size * 0.1, 0, -size * 0.65);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.28,
    bevelEnabled: true,
    bevelThickness: size * 0.08,
    bevelSize: size * 0.06,
    bevelSegments: 2,
  });
  geo.center();
  return createOutlinedToonMesh(geo, color, gradientMap, 1.08, false);
}

export function createStarEyeMesh(
  gradientMap: THREE.DataTexture,
  outer = 0.046,
  color = '#fde047'
): THREE.Group {
  const shape = new THREE.Shape();
  const inner = outer * 0.45;
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 1,
  });
  geo.center();
  return createOutlinedToonMesh(geo, color, gradientMap, 1.07, false);
}

export function createHappyArcs(
  xOffset: number,
  yPos: number,
  zPos: number,
  radius = 0.03,
  tube = 0.0075,
  yawSign = 0
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const geo = new THREE.TorusGeometry(radius, tube, 8, 16, Math.PI);
  [-1, 1].forEach((side) => {
    const arc = new THREE.Mesh(geo, mat);
    arc.position.set(side * xOffset, yPos, zPos);
    arc.rotation.y = side * yawSign;
    group.add(arc);
  });
  return group;
}

export function createSleepyArcs(
  xOffset: number,
  yPos: number,
  zPos: number,
  radius = 0.028,
  tube = 0.007,
  yawSign = 0
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const geo = new THREE.TorusGeometry(radius, tube, 8, 16, Math.PI);
  [-1, 1].forEach((side) => {
    const arc = new THREE.Mesh(geo, mat);
    arc.position.set(side * xOffset, yPos, zPos);
    arc.rotation.z = Math.PI;
    arc.rotation.y = side * yawSign;
    group.add(arc);
  });
  return group;
}

export function createPoutBrows(
  xOffset: number,
  yPos: number,
  zPos: number,
  length = 0.042,
  radius = 0.007
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const geo = new THREE.CapsuleGeometry(radius, length, 4, 8);
  const browL = new THREE.Mesh(geo, mat);
  browL.position.set(-xOffset, yPos, zPos);
  // Rotate PI/2 to lie horizontal, then tilt inner end up/outer down for grumpy/sad pout
  browL.rotation.z = Math.PI / 2 - 0.34;
  const browR = new THREE.Mesh(geo, mat);
  browR.position.set(xOffset, yPos, zPos);
  browR.rotation.z = Math.PI / 2 + 0.34;
  group.add(browL, browR);
  return group;
}

export function createCryTears(
  xOffset: number,
  yPos: number,
  zPos: number,
  height = 0.06,
  radius = 0.012
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
  const geo = new THREE.CapsuleGeometry(radius, height, 6, 8);
  [-1, 1].forEach((side) => {
    const tear = new THREE.Mesh(geo, mat);
    tear.position.set(side * xOffset, yPos, zPos);
    group.add(tear);
  });
  return group;
}

export function createCrySquintEyes(
  xOffset: number,
  yPos: number,
  zPos: number,
  length = 0.04,
  radius = 0.007
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const geo = new THREE.CapsuleGeometry(radius, length, 4, 8);
  const eyeL = new THREE.Mesh(geo, mat);
  eyeL.position.set(-xOffset, yPos, zPos);
  eyeL.rotation.z = Math.PI / 2 - 0.25;
  const eyeR = new THREE.Mesh(geo, mat);
  eyeR.position.set(xOffset, yPos, zPos);
  eyeR.rotation.z = Math.PI / 2 + 0.25;
  group.add(eyeL, eyeR);
  return group;
}
