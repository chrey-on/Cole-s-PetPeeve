import * as THREE from 'three';
import type { NailongExpression } from '../data/dogs';
import type { ToonCharacterRig } from './toonPuppyBuilder';
import { createOutlinedToonMesh, INK_COLOR } from './toonShader';
import {
  createCrySquintEyes,
  createCryTears,
  createHappyArcs,
  createHeartEyeMesh,
  createPoutBrows,
  createSleepyArcs,
  createStarEyeMesh,
} from './expressionMeshes';

const DRAGON_YELLOW = '#facc15';
const DRAGON_CREAM = '#fef9c3';
const DRAGON_ORANGE = '#fb923c';
const TONGUE_PINK = '#fb7185';
const TONGUE_CREASE = '#be123c';
const TONGUE_SHINE = '#fecdd3';

function createDroopingTongue(gradientMap: THREE.DataTexture): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-0.044, 0.01);
  shape.quadraticCurveTo(-0.05, -0.058, 0, -0.075);
  shape.quadraticCurveTo(0.05, -0.058, 0.044, 0.01);
  shape.quadraticCurveTo(0, 0.02, -0.044, 0.01);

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

  // Chubby pear-egg dino body
  const torso = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.245, 24, 18),
    DRAGON_YELLOW,
    gradientMap,
    1.07
  );
  torso.scale.set(1.06, 1.08, 0.96);
  bodyPivot.add(torso);

  // Cream belly patch
  const belly = new THREE.Mesh(
    new THREE.SphereGeometry(0.194, 20, 16),
    new THREE.MeshToonMaterial({ color: DRAGON_CREAM, gradientMap })
  );
  belly.scale.set(0.88, 0.96, 0.56);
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

  // Stubby rounded dino arms
  const armGeo = new THREE.CapsuleGeometry(0.05, 0.085, 8, 12);
  const armL = new THREE.Group();
  armL.position.set(-0.215, 0.04, 0.05);
  const armLMesh = createOutlinedToonMesh(armGeo, DRAGON_YELLOW, gradientMap, 1.07);
  armLMesh.position.set(-0.01, -0.052, 0.01);
  armLMesh.rotation.z = -0.35;
  armLMesh.rotation.x = -0.18;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.215, 0.04, 0.05);
  const armRMesh = createOutlinedToonMesh(armGeo, DRAGON_YELLOW, gradientMap, 1.07);
  armRMesh.position.set(0.01, -0.052, 0.01);
  armRMesh.rotation.z = 0.35;
  armRMesh.rotation.x = -0.18;
  armR.add(armRMesh);
  bodyPivot.add(armR);

  // Hand attach on right arm for held Boba/Cake
  const handAttach = new THREE.Group();
  handAttach.position.set(0.03, -0.085, 0.06);
  armR.add(handAttach);

  // Head pivot (smooth rounded pear-egg head seated cleanly on torso, NO nose/nostrils)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.235, 0.015);
  bodyPivot.add(headPivot);

  const head = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.228, 24, 18),
    DRAGON_YELLOW,
    gradientMap,
    1.07
  );
  head.scale.set(1.02, 1.02, 0.96);
  headPivot.add(head);

  const earL = new THREE.Group();
  const earR = new THREE.Group();
  headPivot.add(earL, earR);

  // Back-of-head orange spikes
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

  // Soft rosy cheek blush
  const blushMat = new THREE.MeshBasicMaterial({
    color: TONGUE_PINK,
    transparent: true,
    opacity: 0.82,
  });
  const blushGeo = new THREE.SphereGeometry(0.033, 12, 10);
  blushGeo.scale(1.22, 0.72, 0.35);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(-0.128, -0.022, 0.198);
  const blushR = new THREE.Mesh(blushGeo, blushMat);
  blushR.position.set(0.128, -0.022, 0.198);
  headPivot.add(blushL, blushR);

  // ---- DOG-STYLE GLOSSY BLACK BUTTON EYES ----
  const buildDogStyleEye = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.082, 0.038, 0.208);

    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.036, 16, 14),
      new THREE.MeshBasicMaterial({ color: '#18181b' })
    );
    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.013, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    shine.position.set(-0.011, 0.013, 0.03);
    g.add(pupil, shine);
    return g;
  };

  const eyeL = buildDogStyleEye(-1);
  const eyeR = buildDogStyleEye(1);
  headPivot.add(eyeL, eyeR);

  // ---- EXPRESSION EYE OVERLAYS ----
  const happyEyesGroup = createHappyArcs(0.082, 0.038, 0.222, 0.03, 0.008, 0.15);
  happyEyesGroup.visible = false;
  headPivot.add(happyEyesGroup);

  const heartEyesGroup = new THREE.Group();
  heartEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const h = createHeartEyeMesh(gradientMap, 0.044);
    h.position.set(side * 0.084, 0.042, 0.224);
    h.rotation.y = side * 0.16;
    heartEyesGroup.add(h);
  });
  headPivot.add(heartEyesGroup);

  const starryEyesGroup = new THREE.Group();
  starryEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const s = createStarEyeMesh(gradientMap, 0.048);
    s.position.set(side * 0.084, 0.042, 0.224);
    s.rotation.y = side * 0.16;
    starryEyesGroup.add(s);
  });
  headPivot.add(starryEyesGroup);

  const sleepyEyesGroup = createSleepyArcs(0.082, 0.04, 0.222, 0.028, 0.0075, 0.15);
  sleepyEyesGroup.visible = false;
  headPivot.add(sleepyEyesGroup);

  const crySquintGroup = createCrySquintEyes(0.082, 0.04, 0.224, 0.04, 0.0075);
  crySquintGroup.visible = false;
  headPivot.add(crySquintGroup);

  const cryTearsGroup = createCryTears(0.086, -0.018, 0.222, 0.062, 0.013);
  cryTearsGroup.visible = false;
  headPivot.add(cryTearsGroup);

  const poutBrowGroup = createPoutBrows(0.082, 0.088, 0.224, 0.042, 0.0075);
  poutBrowGroup.visible = false;
  headPivot.add(poutBrowGroup);

  // ---- MOUTHS (Matching Images 1–2 cleanly in front of face) ----
  const smileMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.007, 8, 16, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  smileMouth.rotation.z = Math.PI;
  smileMouth.position.set(0, -0.056, 0.226);
  headPivot.add(smileMouth);

  const poutMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.026, 0.0075, 8, 14, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  poutMouth.position.set(0, -0.072, 0.226);
  poutMouth.visible = false;
  headPivot.add(poutMouth);

  const oMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  oMouth.scale.set(0.95, 1.15, 0.35);
  oMouth.position.set(0, -0.062, 0.223);
  oMouth.visible = false;
  headPivot.add(oMouth);

  const openOvalMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.056, 16, 14),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  openOvalMouth.scale.set(1.12, 0.92, 0.35);
  openOvalMouth.position.set(0, -0.066, 0.218);
  openOvalMouth.visible = false;
  headPivot.add(openOvalMouth);

  // Open laughing / cheeky bleh mouth cavity + drooping pink tongue
  const tongueGroup = new THREE.Group();
  tongueGroup.visible = false;
  const mouthCavity = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 16, 14),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  mouthCavity.position.set(0, -0.058, 0.216);
  mouthCavity.scale.set(1.18, 0.85, 0.35);
  tongueGroup.add(mouthCavity);

  const droopingTongue = createDroopingTongue(gradientMap);
  droopingTongue.position.set(0, -0.086, 0.234);
  droopingTongue.rotation.x = -0.4;
  tongueGroup.add(droopingTongue);
  headPivot.add(tongueGroup);

  const setExpression = (expr: Exclude<NailongExpression, 'auto'>): void => {
    eyeL.visible = false;
    eyeR.visible = false;
    happyEyesGroup.visible = false;
    heartEyesGroup.visible = false;
    starryEyesGroup.visible = false;
    sleepyEyesGroup.visible = false;
    crySquintGroup.visible = false;
    cryTearsGroup.visible = false;
    poutBrowGroup.visible = false;
    tongueGroup.visible = false;
    smileMouth.visible = false;
    poutMouth.visible = false;
    oMouth.visible = false;
    openOvalMouth.visible = false;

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
        tongueGroup.visible = true;
        break;
      case 'pout':
        eyeL.visible = true;
        eyeR.visible = true;
        poutBrowGroup.visible = true;
        poutMouth.visible = true;
        break;
      case 'hearts':
        heartEyesGroup.visible = true;
        oMouth.visible = true;
        break;
      case 'starry':
        starryEyesGroup.visible = true;
        openOvalMouth.visible = true;
        break;
      case 'cry':
        crySquintGroup.visible = true;
        cryTearsGroup.visible = true;
        openOvalMouth.visible = true;
        break;
      case 'sleepy':
        sleepyEyesGroup.visible = true;
        smileMouth.visible = true;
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
  mouthAttach.position.set(0, -0.062, 0.236);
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
    handAttach,
    hitProxy,
    setExpression,
  };
}
