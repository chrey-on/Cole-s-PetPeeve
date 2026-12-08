import * as THREE from 'three';
import type { DogBreedConfig, NailongExpression } from '../data/dogs';
import { createOutlinedToonMesh, INK_COLOR } from './toonShader';
import {
  createCrySquintEyes,
  createCryTears,
  createHeartEyeMesh,
  createPoutBrows,
  createSleepyArcs,
  createStarEyeMesh,
} from './expressionMeshes';

export interface ToonCharacterRig {
  kind: 'puppy' | 'dragon' | 'human';
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  earL: THREE.Group;
  earR: THREE.Group;
  legFL: THREE.Group;
  legFR: THREE.Group;
  legBL: THREE.Group;
  legBR: THREE.Group;
  tailPivot: THREE.Group;
  armL?: THREE.Group;
  armR?: THREE.Group;
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  happyEyesGroup: THREE.Group;
  tongueGroup: THREE.Group;
  headAttach: THREE.Group;
  neckAttach: THREE.Group;
  mouthAttach: THREE.Group;
  handAttach: THREE.Group;
  hitProxy: THREE.Mesh;
  setExpression?: (expr: Exclude<NailongExpression, 'auto'>) => void;
}

export type ToonPuppyRig = ToonCharacterRig;

export function buildToonPuppy(
  breed: DogBreedConfig,
  gradientMap: THREE.DataTexture
): ToonCharacterRig {
  const root = new THREE.Group();
  const scaleWrap = new THREE.Group();
  scaleWrap.scale.setScalar(breed.scale);
  root.add(scaleWrap);

  // Invisible hit-proxy sphere for reliable tap-to-pet raycasting
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, 0.36, 0.06);
  root.add(hitProxy);

  // Body Pivot (center of plump puppy torso)
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.25, 0);
  scaleWrap.add(bodyPivot);

  const torso = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.22, 28, 22),
    breed.mainColor,
    gradientMap,
    1.075
  );
  torso.scale.set(0.95, 0.85, 1.18);
  bodyPivot.add(torso);

  // Soft cream chest belly patch
  const chestMat = new THREE.MeshToonMaterial({
    color: new THREE.Color(breed.lightColor),
    gradientMap
  });
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 18), chestMat);
  chest.position.set(0, -0.01, 0.14);
  chest.scale.set(0.88, 0.88, 0.72);
  chest.castShadow = true;
  bodyPivot.add(chest);

  // Mochi's fluffy cloud neck ruff
  if (breed.hasFluffyRuff) {
    const ruffGeo = new THREE.SphereGeometry(0.088, 16, 12);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const puff = createOutlinedToonMesh(ruffGeo, breed.lightColor, gradientMap, 1.09);
      puff.position.set(Math.cos(a) * 0.12, 0.11, 0.12 + Math.sin(a) * 0.11);
      puff.scale.set(1.05, 0.82, 1.05);
      bodyPivot.add(puff);
    }
  }

  // Bruno's signature red collar + gold tag
  if (breed.hasCollar) {
    const collar = createOutlinedToonMesh(
      new THREE.TorusGeometry(0.15, 0.03, 12, 24),
      '#f43f5e',
      gradientMap,
      1.09
    );
    collar.position.set(0, 0.085, 0.135);
    collar.rotation.x = Math.PI / 2 - 0.35;
    bodyPivot.add(collar);

    const tag = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.028, 12, 10),
      '#fbbf24',
      gradientMap,
      1.12
    );
    tag.position.set(0, 0.02, 0.275);
    bodyPivot.add(tag);
  }

  // 4 plump rounded puppy legs (paw bottoms grounded at y = 0)
  const makeLeg = (x: number, z: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(x, 0.19, z);
    const legMesh = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.056, 0.085, 8, 14),
      breed.mainColor,
      gradientMap,
      1.09
    );
    legMesh.position.set(0, -0.09, 0);
    legPivot.add(legMesh);

    const paw = new THREE.Mesh(
      new THREE.SphereGeometry(0.054, 14, 12),
      new THREE.MeshToonMaterial({ color: new THREE.Color(breed.lightColor), gradientMap })
    );
    paw.position.set(0, -0.145, 0.015);
    paw.scale.set(1.0, 0.72, 1.15);
    legPivot.add(paw);

    scaleWrap.add(legPivot);
    return legPivot;
  };

  const legFL = makeLeg(0.115, 0.135);
  const legFR = makeLeg(-0.115, 0.135);
  const legBL = makeLeg(0.115, -0.135);
  const legBR = makeLeg(-0.115, -0.135);

  // Tail Pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.06, -0.22);
  bodyPivot.add(tailPivot);

  if (breed.tailStyle === 'curled') {
    const pomTail = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.09, 18, 14),
      breed.lightColor,
      gradientMap,
      1.09
    );
    pomTail.position.set(0, 0.09, -0.03);
    tailPivot.add(pomTail);
  } else if (breed.tailStyle === 'plume') {
    const plume = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.048, 0.14, 8, 14),
      breed.mainColor,
      gradientMap,
      1.09
    );
    plume.position.set(0, 0.09, -0.06);
    plume.rotation.x = -0.65;
    tailPivot.add(plume);
  } else {
    const stubby = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.042, 0.075, 8, 12),
      breed.mainColor,
      gradientMap,
      1.1
    );
    stubby.position.set(0, 0.055, -0.04);
    stubby.rotation.x = -0.75;
    tailPivot.add(stubby);
  }

  // Head Pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.22, 0.14);
  bodyPivot.add(headPivot);

  const cranium = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.22, 30, 24),
    breed.mainColor,
    gradientMap,
    1.07
  );
  cranium.scale.set(1.06, 0.96, 0.98);
  headPivot.add(cranium);

  // Cream Snout
  const snout = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.098, 22, 18),
    breed.lightColor,
    gradientMap,
    1.08,
    false
  );
  snout.position.set(0, -0.045, 0.18);
  snout.scale.set(1.14, 0.78, 0.88);
  headPivot.add(snout);

  // Cute Glossy Nose + White Catchlight
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 14, 12),
    new THREE.MeshBasicMaterial({ color: '#18181b' })
  );
  nose.position.set(0, -0.015, 0.258);
  nose.scale.set(1.25, 0.85, 0.8);
  headPivot.add(nose);

  const noseShine = new THREE.Mesh(
    new THREE.SphereGeometry(0.009, 8, 8),
    new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );
  noseShine.position.set(-0.012, -0.005, 0.283);
  headPivot.add(noseShine);

  // Rosy Cheek Blush Spots (tucked neatly below eyes)
  const blushMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(breed.blushColor),
    transparent: true,
    opacity: 0.72
  });
  const blushGeo = new THREE.SphereGeometry(0.034, 12, 10);
  blushGeo.scale(1.25, 0.72, 0.35);
  const blushL = new THREE.Mesh(blushGeo, blushMat);
  const blushR = new THREE.Mesh(blushGeo, blushMat);
  blushL.position.set(0.125, -0.045, 0.185);
  blushR.position.set(-0.125, -0.045, 0.185);
  headPivot.add(blushL, blushR);

  // Expressive Glossy Eyes with White Catchlights
  const makeEye = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.032, 0.195);
    const pupil = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 16, 14),
      new THREE.MeshBasicMaterial({ color: '#18181b' })
    );
    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.012, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    shine.position.set(-0.01, 0.012, 0.028);
    g.add(pupil, shine);
    headPivot.add(g);
    return g;
  };
  const eyeL = makeEye(0.085);
  const eyeR = makeEye(-0.085);

  // Happy ^ ^ Eyes (shown when petted)
  const happyEyesGroup = new THREE.Group();
  const arcMat = new THREE.MeshBasicMaterial({ color: INK_COLOR });
  const arcGeo = new THREE.TorusGeometry(0.028, 0.007, 8, 16, Math.PI);
  const arcL = new THREE.Mesh(arcGeo, arcMat);
  const arcR = new THREE.Mesh(arcGeo, arcMat);
  arcL.position.set(0.085, 0.025, 0.21);
  arcR.position.set(-0.085, 0.025, 0.21);
  happyEyesGroup.add(arcL, arcR);
  happyEyesGroup.visible = false;
  headPivot.add(happyEyesGroup);

  const heartEyesGroup = new THREE.Group();
  heartEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const h = createHeartEyeMesh(gradientMap, 0.038);
    h.position.set(side * 0.085, 0.032, 0.215);
    h.rotation.y = side * 0.16;
    heartEyesGroup.add(h);
  });
  headPivot.add(heartEyesGroup);

  const starryEyesGroup = new THREE.Group();
  starryEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const s = createStarEyeMesh(gradientMap, 0.042);
    s.position.set(side * 0.085, 0.032, 0.215);
    s.rotation.y = side * 0.16;
    starryEyesGroup.add(s);
  });
  headPivot.add(starryEyesGroup);

  const sleepyEyesGroup = createSleepyArcs(0.085, 0.03, 0.212, 0.026, 0.0065, 0.14);
  sleepyEyesGroup.visible = false;
  headPivot.add(sleepyEyesGroup);

  const crySquintGroup = createCrySquintEyes(0.085, 0.032, 0.214, 0.036, 0.0065);
  crySquintGroup.visible = false;
  headPivot.add(crySquintGroup);

  const cryTearsGroup = createCryTears(0.088, -0.022, 0.212, 0.052, 0.011);
  cryTearsGroup.visible = false;
  headPivot.add(cryTearsGroup);

  const poutBrowGroup = createPoutBrows(0.085, 0.075, 0.205, 0.036, 0.0065);
  poutBrowGroup.visible = false;
  headPivot.add(poutBrowGroup);

  const poutMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.022, 0.0065, 8, 14, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  poutMouth.position.set(0, -0.098, 0.236);
  poutMouth.visible = false;
  headPivot.add(poutMouth);

  const oMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  oMouth.scale.set(0.95, 1.15, 0.4);
  oMouth.position.set(0, -0.094, 0.236);
  oMouth.visible = false;
  headPivot.add(oMouth);

  // Happy Panting Pink Tongue
  const tongueGroup = new THREE.Group();
  const tongue = createOutlinedToonMesh(
    new THREE.CapsuleGeometry(0.022, 0.026, 6, 10),
    '#fb7185',
    gradientMap,
    1.12,
    false
  );
  tongue.rotation.x = 0.5;
  tongueGroup.add(tongue);
  tongueGroup.position.set(0, -0.105, 0.215);
  tongueGroup.visible = false;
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
    poutMouth.visible = false;
    oMouth.visible = false;
    tongueGroup.visible = false;

    switch (expr) {
      case 'normal':
        eyeL.visible = true;
        eyeR.visible = true;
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
        tongueGroup.visible = true;
        break;
      case 'cry':
        crySquintGroup.visible = true;
        cryTearsGroup.visible = true;
        poutMouth.visible = true;
        break;
      case 'sleepy':
        sleepyEyesGroup.visible = true;
        break;
    }
  };
  setExpression('normal');

  // Breed-Specific Ears
  const makeEar = (isLeft: boolean) => {
    const sign = isLeft ? 1 : -1;
    const earPivot = new THREE.Group();
    if (breed.earStyle === 'perky') {
      earPivot.position.set(sign * 0.13, 0.15, 0.02);
      const earCone = createOutlinedToonMesh(
        new THREE.ConeGeometry(0.068, 0.145, 16),
        breed.darkColor,
        gradientMap,
        1.09
      );
      earCone.position.set(0, 0.065, 0);
      earPivot.add(earCone);

      const innerEar = new THREE.Mesh(
        new THREE.ConeGeometry(0.036, 0.09, 12),
        new THREE.MeshBasicMaterial({ color: '#fda4af' })
      );
      innerEar.position.set(0, 0.055, 0.028);
      earPivot.add(innerEar);
      earPivot.rotation.z = -sign * 0.2;
    } else {
      earPivot.position.set(sign * 0.205, 0.05, 0.02);
      const floppy = createOutlinedToonMesh(
        new THREE.CapsuleGeometry(0.058, 0.105, 8, 14),
        breed.darkColor,
        gradientMap,
        1.09
      );
      floppy.position.set(0, -0.065, 0);
      floppy.scale.set(0.85, 1.0, 0.56);
      earPivot.add(floppy);
      earPivot.rotation.z = sign * 0.22;
    }
    headPivot.add(earPivot);
    return earPivot;
  };

  const earL = makeEar(true);
  const earR = makeEar(false);

  // 1:1 Accessory Mount Anchors
  const headAttach = new THREE.Group();
  headAttach.position.set(0, 0.2, 0.01);
  headPivot.add(headAttach);

  const neckAttach = new THREE.Group();
  neckAttach.position.set(0, 0.11, 0.15);
  bodyPivot.add(neckAttach);

  const mouthAttach = new THREE.Group();
  mouthAttach.position.set(0, -0.072, 0.315);
  headPivot.add(mouthAttach);

  const handAttach = new THREE.Group();
  handAttach.position.set(-0.115, -0.095, 0.245);
  bodyPivot.add(handAttach);

  return {
    kind: 'puppy',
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
