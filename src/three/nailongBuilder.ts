import * as THREE from 'three';
import type { NailongExpression } from '../data/dogs';
import type { ToonCharacterRig } from './toonPuppyBuilder';
import { createOutlinedToonMesh, INK_COLOR } from './toonShader';

const DRAGON_YELLOW = '#facc15';
const DRAGON_CREAM = '#fef9c3';
const DRAGON_ORANGE = '#fb923c';
const TONGUE_PINK = '#fb7185';
const TONGUE_CREASE = '#be123c';
const TONGUE_SHINE = '#fecdd3';

function createHeartMesh(color: string, gradientMap: THREE.DataTexture, size = 0.042): THREE.Group {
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

function createStarMesh(color: string, gradientMap: THREE.DataTexture, outer = 0.048): THREE.Group {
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

function createDroopingTongue(gradientMap: THREE.DataTexture): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.042, 0.01);
  shape.quadraticCurveTo(-0.048, -0.055, 0, -0.072);
  shape.quadraticCurveTo(0.048, -0.055, 0.042, 0.01);
  shape.quadraticCurveTo(0, 0.02, -0.042, 0.01);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.center();

  const tongueBody = createOutlinedToonMesh(geo, TONGUE_PINK, gradientMap, 1.08, false);
  group.add(tongueBody);

  const crease = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.004, 0.036, 4, 6),
    new THREE.MeshBasicMaterial({ color: TONGUE_CREASE })
  );
  crease.position.set(0, -0.004, 0.013);
  group.add(crease);

  const shine = new THREE.Mesh(
    new THREE.SphereGeometry(0.01, 8, 8),
    new THREE.MeshBasicMaterial({ color: TONGUE_SHINE })
  );
  shine.scale.set(0.7, 1.3, 0.4);
  shine.position.set(-0.017, 0.006, 0.014);
  group.add(shine);

  return group;
}

export function buildNailong(gradientMap: THREE.DataTexture): ToonCharacterRig {
  const root = new THREE.Group();
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, 0.42, 0.04);
  root.add(hitProxy);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.28, 0);
  root.add(bodyPivot);

  // Chubby pear-shaped dino body
  const torso = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.24, 24, 18),
    DRAGON_YELLOW,
    gradientMap,
    1.07
  );
  torso.scale.set(1.04, 1.1, 0.96);
  bodyPivot.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.192, 20, 16),
    new THREE.MeshToonMaterial({ color: DRAGON_CREAM, gradientMap })
  );
  belly.scale.set(0.88, 0.95, 0.56);
  belly.position.set(0, -0.02, 0.145);
  bodyPivot.add(belly);

  // Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.08, -0.18);
  bodyPivot.add(tailPivot);

  const tailBody = createOutlinedToonMesh(
    new THREE.ConeGeometry(0.11, 0.34, 14),
    DRAGON_YELLOW,
    gradientMap,
    1.07
  );
  tailBody.rotation.x = -Math.PI * 0.56;
  tailBody.position.set(0, 0.03, -0.14);
  tailPivot.add(tailBody);

  for (let i = 0; i < 3; i++) {
    const spike = createOutlinedToonMesh(
      new THREE.ConeGeometry(0.032 - i * 0.005, 0.075, 10),
      DRAGON_ORANGE,
      gradientMap,
      1.08,
      false
    );
    spike.position.set(0, 0.1 - i * 0.01, -0.05 - i * 0.085);
    spike.rotation.x = -0.4;
    tailPivot.add(spike);
  }

  // Stubby legs + soft rounded feet
  const legGeo = new THREE.CapsuleGeometry(0.068, 0.075, 8, 12);
  const footGeo = new THREE.SphereGeometry(0.068, 14, 10);

  const legBL = new THREE.Group();
  legBL.position.set(-0.12, -0.17, 0.02);
  legBL.add(createOutlinedToonMesh(legGeo, DRAGON_YELLOW, gradientMap, 1.07));
  const footL = createOutlinedToonMesh(footGeo, DRAGON_YELLOW, gradientMap, 1.07);
  footL.scale.set(1.0, 0.72, 1.25);
  footL.position.set(0, -0.065, 0.025);
  legBL.add(footL);
  bodyPivot.add(legBL);

  const legBR = new THREE.Group();
  legBR.position.set(0.12, -0.17, 0.02);
  legBR.add(createOutlinedToonMesh(legGeo, DRAGON_YELLOW, gradientMap, 1.07));
  const footR = createOutlinedToonMesh(footGeo, DRAGON_YELLOW, gradientMap, 1.07);
  footR.scale.set(1.0, 0.72, 1.25);
  footR.position.set(0, -0.065, 0.025);
  legBR.add(footR);
  bodyPivot.add(legBR);

  const legFL = new THREE.Group();
  const legFR = new THREE.Group();

  // Relaxed rounded dino arms hanging naturally at sides of belly
  const armGeo = new THREE.CapsuleGeometry(0.048, 0.095, 8, 12);
  const armL = new THREE.Group();
  armL.position.set(-0.21, 0.04, 0.05);
  const armLMesh = createOutlinedToonMesh(armGeo, DRAGON_YELLOW, gradientMap, 1.07);
  armLMesh.position.set(-0.01, -0.055, 0.01);
  armLMesh.rotation.z = -0.32;
  armLMesh.rotation.x = -0.2;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.21, 0.04, 0.05);
  const armRMesh = createOutlinedToonMesh(armGeo, DRAGON_YELLOW, gradientMap, 1.07);
  armRMesh.position.set(0.01, -0.055, 0.01);
  armRMesh.rotation.z = 0.32;
  armRMesh.rotation.x = -0.2;
  armR.add(armRMesh);
  bodyPivot.add(armR);

  // Head pivot (smooth egg-head silhouette without swallowing mouth meshes)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.25, 0.02);
  bodyPivot.add(headPivot);

  const head = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.23, 24, 18),
    DRAGON_YELLOW,
    gradientMap,
    1.07
  );
  head.scale.set(1.02, 1.0, 0.96);
  headPivot.add(head);

  // Empty ear pivots for rig contract
  const earL = new THREE.Group();
  const earR = new THREE.Group();
  headPivot.add(earL, earR);

  // Back-of-head spikes
  for (let i = 0; i < 2; i++) {
    const hSpike = createOutlinedToonMesh(
      new THREE.ConeGeometry(0.034, 0.075, 10),
      DRAGON_ORANGE,
      gradientMap,
      1.08,
      false
    );
    hSpike.position.set(0, 0.12 - i * 0.11, -0.2 - i * 0.03);
    hSpike.rotation.x = -0.9;
    headPivot.add(hSpike);
  }

  // Cheek blush
  const blushMat = new THREE.MeshBasicMaterial({ color: TONGUE_PINK });
  const blushL = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), blushMat);
  blushL.position.set(-0.135, -0.032, 0.195);
  blushL.rotation.y = -0.35;
  headPivot.add(blushL);

  const blushR = new THREE.Mesh(new THREE.CircleGeometry(0.034, 16), blushMat);
  blushR.position.set(0.135, -0.032, 0.195);
  blushR.rotation.y = 0.35;
  headPivot.add(blushR);

  // Nostrils cleanly in front of head (frontmost z ≈ 0.221)
  const nostrilMat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const nosL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), nostrilMat);
  nosL.position.set(-0.024, -0.012, 0.225);
  headPivot.add(nosL);
  const nosR = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), nostrilMat);
  nosR.position.set(0.024, -0.012, 0.225);
  headPivot.add(nosR);

  // ---- EYES (Flattened sclera so green iris & pupil render in front) ----
  const buildEye = (side: -1 | 1): THREE.Group => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.088, 0.048, 0.205);
    eyeGroup.rotation.y = side * 0.2;

    const sclera = new THREE.Mesh(
      new THREE.SphereGeometry(0.048, 16, 14),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    sclera.scale.set(0.9, 1.12, 0.42);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(
      new THREE.CircleGeometry(0.033, 18),
      new THREE.MeshBasicMaterial({ color: '#16a34a' })
    );
    iris.position.set(0, -0.003, 0.022);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.CircleGeometry(0.02, 16),
      new THREE.MeshBasicMaterial({ color: '#18181b' })
    );
    pupil.position.set(0, -0.003, 0.025);
    eyeGroup.add(pupil);

    const shine = new THREE.Mesh(
      new THREE.CircleGeometry(0.009, 12),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    shine.position.set(-0.011, 0.012, 0.028);
    eyeGroup.add(shine);

    return eyeGroup;
  };

  const eyeL = buildEye(-1);
  const eyeR = buildEye(1);
  headPivot.add(eyeL, eyeR);

  // ---- EXPRESSION OVERLAYS ----
  const happyEyesGroup = new THREE.Group();
  happyEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.008, 8, 16, Math.PI),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    arc.position.set(side * 0.088, 0.045, 0.218);
    arc.rotation.y = side * 0.2;
    happyEyesGroup.add(arc);
  });
  headPivot.add(happyEyesGroup);

  const heartEyesGroup = new THREE.Group();
  heartEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const h = createHeartMesh('#f43f5e', gradientMap, 0.044);
    h.position.set(side * 0.09, 0.05, 0.22);
    h.rotation.y = side * 0.2;
    heartEyesGroup.add(h);
  });
  headPivot.add(heartEyesGroup);

  const starryEyesGroup = new THREE.Group();
  starryEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const s = createStarMesh('#fde047', gradientMap, 0.048);
    s.position.set(side * 0.09, 0.05, 0.22);
    s.rotation.y = side * 0.2;
    starryEyesGroup.add(s);
  });
  headPivot.add(starryEyesGroup);

  const sleepyEyesGroup = new THREE.Group();
  sleepyEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const bar = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.007, 0.045, 4, 8),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    bar.rotation.z = Math.PI / 2;
    bar.rotation.y = side * 0.2;
    bar.position.set(side * 0.088, 0.045, 0.218);
    sleepyEyesGroup.add(bar);
  });
  headPivot.add(sleepyEyesGroup);

  const cryGroup = new THREE.Group();
  cryGroup.visible = false;
  [-1, 1].forEach((side) => {
    const tear = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, 0.055, 6, 8),
      new THREE.MeshBasicMaterial({ color: '#38bdf8' })
    );
    tear.position.set(side * 0.095, -0.005, 0.215);
    cryGroup.add(tear);
  });
  headPivot.add(cryGroup);

  // Horizontal eyebrows rotated Math.PI / 2 first!
  const browGroup = new THREE.Group();
  browGroup.visible = false;
  const browL = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0075, 0.044, 4, 8),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  browL.position.set(-0.088, 0.095, 0.224);
  browL.rotation.z = Math.PI / 2 - 0.32;
  const browR = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0075, 0.044, 4, 8),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  browR.position.set(0.088, 0.095, 0.224);
  browR.rotation.z = Math.PI / 2 + 0.32;
  browGroup.add(browL, browR);
  headPivot.add(browGroup);

  // ---- MOUTHS (All seated clearly in front of head at z = 0.228+) ----
  const smileMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.038, 0.0075, 8, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  smileMouth.rotation.z = Math.PI;
  smileMouth.position.set(0, -0.062, 0.228);
  headPivot.add(smileMouth);

  const poutMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.0075, 8, 14, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  poutMouth.position.set(0, -0.078, 0.228);
  poutMouth.visible = false;
  headPivot.add(poutMouth);

  const sleepyMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.016, 0.006, 8, 14),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  sleepyMouth.position.set(0, -0.072, 0.228);
  sleepyMouth.visible = false;
  headPivot.add(sleepyMouth);

  const tongueGroup = new THREE.Group();
  tongueGroup.visible = false;
  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  mouthCavity.position.set(0, -0.064, 0.214);
  mouthCavity.scale.set(1.18, 0.78, 0.35);
  tongueGroup.add(mouthCavity);

  const droopingTongue = createDroopingTongue(gradientMap);
  droopingTongue.position.set(0, -0.09, 0.234);
  droopingTongue.rotation.x = -0.45;
  tongueGroup.add(droopingTongue);
  headPivot.add(tongueGroup);

  const setExpression = (expr: Exclude<NailongExpression, 'auto'>): void => {
    eyeL.visible = false;
    eyeR.visible = false;
    eyeL.scale.set(1, 1, 1);
    eyeR.scale.set(1, 1, 1);
    happyEyesGroup.visible = false;
    heartEyesGroup.visible = false;
    starryEyesGroup.visible = false;
    sleepyEyesGroup.visible = false;
    cryGroup.visible = false;
    browGroup.visible = false;
    browL.rotation.z = Math.PI / 2 - 0.32;
    browR.rotation.z = Math.PI / 2 + 0.32;
    tongueGroup.visible = false;
    smileMouth.visible = false;
    poutMouth.visible = false;
    sleepyMouth.visible = false;

    switch (expr) {
      case 'normal':
        eyeL.visible = true;
        eyeR.visible = true;
        smileMouth.visible = true;
        break;
      case 'bleh':
        eyeL.visible = true;
        eyeR.visible = true;
        tongueGroup.visible = true;
        break;
      case 'happy':
        happyEyesGroup.visible = true;
        smileMouth.visible = true;
        break;
      case 'pout':
        eyeL.visible = true;
        eyeR.visible = true;
        browGroup.visible = true;
        poutMouth.visible = true;
        break;
      case 'hearts':
        heartEyesGroup.visible = true;
        smileMouth.visible = true;
        break;
      case 'smug':
        eyeL.visible = true;
        eyeR.visible = true;
        eyeR.scale.y = 0.25;
        browGroup.visible = true;
        browL.rotation.z = Math.PI / 2 + 0.12;
        browR.rotation.z = Math.PI / 2 - 0.18;
        smileMouth.visible = true;
        break;
      case 'starry':
        starryEyesGroup.visible = true;
        smileMouth.visible = true;
        break;
      case 'cry':
        happyEyesGroup.visible = true;
        cryGroup.visible = true;
        poutMouth.visible = true;
        break;
      case 'sleepy':
        sleepyEyesGroup.visible = true;
        sleepyMouth.visible = true;
        break;
    }
  };

  setExpression('normal');

  const headAttach = new THREE.Group();
  headAttach.position.set(0, 0.22, 0.01);
  headPivot.add(headAttach);

  const neckAttach = new THREE.Group();
  neckAttach.position.set(0, 0.15, 0.06);
  bodyPivot.add(neckAttach);

  const mouthAttach = new THREE.Group();
  mouthAttach.position.set(0, -0.068, 0.236);
  headPivot.add(mouthAttach);

  return {
    kind: 'dragon',
    root,
    bodyPivot,
    headPivot,
    earL,
    earR,
    legFL,
    legFR,
    legBL,
    legBR,
    tailPivot,
    armL,
    armR,
    eyeL,
    eyeR,
    happyEyesGroup,
    tongueGroup,
    headAttach,
    neckAttach,
    mouthAttach,
    hitProxy,
    setExpression,
  };
}
