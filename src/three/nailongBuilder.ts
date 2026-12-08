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
  const geo = new THREE.ExtrudeGeometry(shape, { depth: size * 0.28, bevelEnabled: true, bevelThickness: size * 0.08, bevelSize: size * 0.06, bevelSegments: 2 });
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
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 });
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
  torso.scale.set(1.06, 1.12, 0.98);
  bodyPivot.add(torso);

  // Cream belly patch (blended snugly)
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.195, 20, 16),
    new THREE.MeshToonMaterial({ color: DRAGON_CREAM, gradientMap })
  );
  belly.scale.set(0.88, 0.95, 0.56);
  belly.position.set(0, -0.02, 0.148);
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

  // Orange tail ridge spikes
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

  // Stubby legs
  const legGeo = new THREE.CapsuleGeometry(0.072, 0.08, 8, 12);
  const legBL = new THREE.Group();
  legBL.position.set(-0.125, -0.18, 0.02);
  legBL.add(createOutlinedToonMesh(legGeo, DRAGON_YELLOW, gradientMap, 1.07));
  bodyPivot.add(legBL);

  const legBR = new THREE.Group();
  legBR.position.set(0.125, -0.18, 0.02);
  legBR.add(createOutlinedToonMesh(legGeo, DRAGON_YELLOW, gradientMap, 1.07));
  bodyPivot.add(legBR);

  // Dummy front legs (Nailong is bipedal, arms move separately)
  const legFL = new THREE.Group();
  const legFR = new THREE.Group();

  // Stubby arms
  const armGeo = new THREE.CapsuleGeometry(0.048, 0.11, 8, 10);
  const armL = new THREE.Group();
  armL.position.set(-0.22, 0.08, 0.04);
  const armLMesh = createOutlinedToonMesh(armGeo, DRAGON_YELLOW, gradientMap, 1.07);
  armLMesh.position.set(-0.02, -0.05, 0);
  armLMesh.rotation.z = 0.45;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.22, 0.08, 0.04);
  const armRMesh = createOutlinedToonMesh(armGeo, DRAGON_YELLOW, gradientMap, 1.07);
  armRMesh.position.set(0.02, -0.05, 0);
  armRMesh.rotation.z = -0.45;
  armR.add(armRMesh);
  bodyPivot.add(armR);

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.25, 0.02);
  bodyPivot.add(headPivot);

  const head = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.23, 24, 18),
    DRAGON_YELLOW,
    gradientMap,
    1.07
  );
  head.scale.set(1.06, 0.96, 1.0);
  headPivot.add(head);

  // Chubby lower snout / cheeks
  const snout = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.16, 20, 14),
    DRAGON_YELLOW,
    gradientMap,
    1.06,
    false
  );
  snout.scale.set(1.18, 0.72, 0.85);
  snout.position.set(0, -0.065, 0.11);
  headPivot.add(snout);

  // Cute round cheek blush
  const blushMat = new THREE.MeshBasicMaterial({ color: TONGUE_PINK });
  const blushL = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), blushMat);
  blushL.position.set(-0.145, -0.035, 0.195);
  blushL.rotation.y = -0.35;
  headPivot.add(blushL);

  const blushR = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), blushMat);
  blushR.position.set(0.145, -0.035, 0.195);
  blushR.rotation.y = 0.35;
  headPivot.add(blushR);

  // Nostrils
  const nostrilMat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const nosL = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), nostrilMat);
  nosL.position.set(-0.025, -0.012, 0.242);
  headPivot.add(nosL);
  const nosR = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), nostrilMat);
  nosR.position.set(0.025, -0.012, 0.242);
  headPivot.add(nosR);

  // Smooth round egg-head silhouette (no top horns) + empty ear pivots for rig contract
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

  // ---- EYES (Flattened sclera so green iris & pupil always render in front!) ----
  const buildEye = (side: -1 | 1): THREE.Group => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.088, 0.048, 0.205);
    eyeGroup.rotation.y = side * 0.22;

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

  // ---- EXPRESSION OVERLAY GROUPS ----
  const happyEyesGroup = new THREE.Group();
  happyEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.032, 0.008, 8, 16, Math.PI),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    arc.position.set(side * 0.088, 0.045, 0.218);
    arc.rotation.y = side * 0.22;
    happyEyesGroup.add(arc);
  });
  headPivot.add(happyEyesGroup);

  const heartEyesGroup = new THREE.Group();
  heartEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const h = createHeartMesh('#f43f5e', gradientMap, 0.044);
    h.position.set(side * 0.09, 0.05, 0.22);
    h.rotation.y = side * 0.22;
    heartEyesGroup.add(h);
  });
  headPivot.add(heartEyesGroup);

  const starryEyesGroup = new THREE.Group();
  starryEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const s = createStarMesh('#fde047', gradientMap, 0.048);
    s.position.set(side * 0.09, 0.05, 0.22);
    s.rotation.y = side * 0.22;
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
    bar.rotation.y = side * 0.22;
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

  const browGroup = new THREE.Group();
  browGroup.visible = false;
  const browL = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.007, 0.042, 4, 8),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  browL.position.set(-0.088, 0.098, 0.212);
  browL.rotation.z = -0.35;
  const browR = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.007, 0.042, 4, 8),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  browR.position.set(0.088, 0.098, 0.212);
  browR.rotation.z = 0.35;
  browGroup.add(browL, browR);
  headPivot.add(browGroup);

  // Open mouth cavity + Sculpted Tongue
  const tongueGroup = new THREE.Group();
  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  mouthCavity.position.set(0, -0.055, 0.18);
  mouthCavity.scale.set(1.16, 0.78, 0.5);
  tongueGroup.add(mouthCavity);

  const droopingTongue = createDroopingTongue(gradientMap);
  droopingTongue.position.set(0, -0.084, 0.228);
  droopingTongue.rotation.x = -0.52;
  tongueGroup.add(droopingTongue);
  headPivot.add(tongueGroup);

  const smileMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.036, 0.007, 8, 14, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  smileMouth.rotation.z = Math.PI;
  smileMouth.position.set(0, -0.068, 0.228);
  smileMouth.visible = false;
  headPivot.add(smileMouth);

  const poutMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.025, 0.007, 8, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  poutMouth.position.set(0, -0.086, 0.228);
  poutMouth.visible = false;
  headPivot.add(poutMouth);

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
    browL.rotation.z = -0.35;
    browR.rotation.z = 0.35;
    tongueGroup.visible = false;
    smileMouth.visible = false;
    poutMouth.visible = false;

    switch (expr) {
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
        browL.rotation.z = 0.15;
        browR.rotation.z = 0.25;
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
        poutMouth.visible = true;
        break;
    }
  };

  setExpression('bleh');

  // Attachment anchors for hats, bandanas, and held snacks
  const headAttach = new THREE.Group();
  headAttach.position.set(0, 0.22, 0.01);
  headPivot.add(headAttach);

  const neckAttach = new THREE.Group();
  neckAttach.position.set(0, 0.15, 0.06);
  bodyPivot.add(neckAttach);

  const mouthAttach = new THREE.Group();
  mouthAttach.position.set(0, -0.075, 0.245);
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
