import * as THREE from 'three';
import type { BestieConfig } from '../data/besties';
import type { NailongExpression } from '../data/dogs';
import type { ToonCharacterRig } from './toonPuppyBuilder';
import { createOutlinedToonMesh, INK_COLOR } from './toonShader';
import {
  createCrySquintEyes,
  createCryTears,
  createHeartEyeMesh,
  createPoutBrows,
  createSleepyArcs,
  createStarEyeMesh,
} from './expressionMeshes';

export type HumanPreset = 'you' | 'cole' | BestieConfig;

function buildSleekGlasses(frameColor: string): THREE.Group {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshBasicMaterial({ color: frameColor });
  const lensMat = new THREE.MeshBasicMaterial({
    color: '#e2e8f0',
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });

  [-1, 1].forEach((side) => {
    const lx = side * 0.082;
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.102, 0.009, 0.01), frameMat);
    top.position.set(lx, 0.039, 0);
    const bot = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.008, 0.01), frameMat);
    bot.position.set(lx, -0.037, 0);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.078, 0.01), frameMat);
    left.position.set(lx - 0.047, 0.001, 0);
    const right = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.078, 0.01), frameMat);
    right.position.set(lx + 0.047, 0.001, 0);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.068), lensMat);
    lens.position.set(lx, 0.001, -0.002);
    group.add(top, bot, left, right, lens);
  });

  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.008, 0.01), frameMat);
  bridge.position.set(0, 0.02, 0);
  group.add(bridge);

  return group;
}

export function buildHumanCharacter(
  preset: HumanPreset,
  gradientMap: THREE.DataTexture
): ToonCharacterRig {
  const isYou = preset === 'you';
  const isCole = preset === 'cole';
  const cfg: BestieConfig =
    typeof preset === 'object'
      ? preset
      : isYou
        ? {
            id: 'bestie_you',
            name: 'Ian',
            skinTone: '#f3c69f',
            hairStyle: 'fluffy',
            hairColor: '#26242b',
            hasGlasses: true,
            glassesColor: '#94a3b8',
            outfitStyle: 'track',
            outfitColor: '#27272a',
            accentColor: '#27272a',
          }
        : {
            id: 'bestie_cole',
            name: 'Cole',
            skinTone: '#fde2c4',
            hairStyle: 'long',
            hairColor: '#855236',
            hasGlasses: true,
            glassesColor: '#27272a',
            outfitStyle: 'track',
            outfitColor: '#fb7185',
            accentColor: '#fb7185',
          };

  const root = new THREE.Group();
  const hitProxy = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 10, 8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(0, 0.45, 0.04);
  root.add(hitProxy);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.34, 0);
  root.add(bodyPivot);

  // Torso (Jacket / Hoodie / Tee / Dress)
  const torsoGeo =
    cfg.outfitStyle === 'dress'
      ? new THREE.CylinderGeometry(0.11, 0.21, 0.36, 16)
      : new THREE.CapsuleGeometry(0.145, 0.14, 10, 16);
  const torso = createOutlinedToonMesh(torsoGeo, cfg.outfitColor, gradientMap, 1.07);
  torso.scale.set(1.05, 1.0, 0.85);
  bodyPivot.add(torso);

  // Track jacket zipper & collar accent
  if (cfg.outfitStyle === 'track') {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.26, 0.02),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    stripe.position.set(0, 0.01, 0.122);
    bodyPivot.add(stripe);

    const collar = createOutlinedToonMesh(
      new THREE.TorusGeometry(0.088, 0.022, 8, 16),
      cfg.outfitColor,
      gradientMap,
      1.07,
      false
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.17, 0);
    bodyPivot.add(collar);
  } else if (cfg.outfitStyle === 'hoodie') {
    const pocket = createOutlinedToonMesh(
      new THREE.BoxGeometry(0.15, 0.075, 0.03),
      cfg.outfitColor,
      gradientMap,
      1.06,
      false
    );
    pocket.position.set(0, -0.06, 0.12);
    bodyPivot.add(pocket);
  }

  // Legs + Sculpted Rounded Sneakers
  const legBL = new THREE.Group();
  legBL.position.set(-0.075, -0.18, 0);
  const legBR = new THREE.Group();
  legBR.position.set(0.075, -0.18, 0);

  const pantsColor = cfg.outfitStyle === 'dress' ? cfg.skinTone : '#1e293b';
  [legBL, legBR].forEach((legPivot) => {
    const pant = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.048, 0.1, 8, 12),
      pantsColor,
      gradientMap,
      1.07
    );
    pant.position.set(0, -0.05, 0);
    legPivot.add(pant);

    // Ankle cuff
    const cuff = createOutlinedToonMesh(
      new THREE.CylinderGeometry(0.042, 0.046, 0.025, 12),
      '#f8fafc',
      gradientMap,
      1.06,
      false
    );
    cuff.position.set(0, -0.115, 0.006);
    legPivot.add(cuff);

    // Rounded sneaker upper
    const shoeUpper = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.054, 16, 12),
      '#ffffff',
      gradientMap,
      1.07
    );
    shoeUpper.scale.set(0.95, 0.62, 1.32);
    shoeUpper.position.set(0, -0.14, 0.022);
    legPivot.add(shoeUpper);

    // Subtle rubber sole trim
    const sole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.05, 0.016, 14),
      new THREE.MeshBasicMaterial({ color: '#334155' })
    );
    sole.scale.set(0.96, 1.0, 1.34);
    sole.position.set(0, -0.165, 0.022);
    legPivot.add(sole);
  });
  bodyPivot.add(legBL, legBR);

  const legFL = new THREE.Group();
  const legFR = new THREE.Group();

  // Relaxed arms connected smoothly at shoulders & cuffs
  const armL = new THREE.Group();
  armL.position.set(-0.155, 0.1, 0.01);
  const armR = new THREE.Group();
  armR.position.set(0.155, 0.1, 0.01);

  [
    { pivot: armL, side: -1 },
    { pivot: armR, side: 1 },
  ].forEach(({ pivot, side }) => {
    const sleeve = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.042, 0.125, 8, 12),
      cfg.outfitStyle === 'tee' ? cfg.skinTone : cfg.outfitColor,
      gradientMap,
      1.07
    );
    sleeve.position.set(side * 0.012, -0.072, 0);
    sleeve.rotation.z = side * 0.16;
    pivot.add(sleeve);

    if (cfg.outfitStyle === 'track') {
      const strip = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.008, 0.105, 4, 8),
        new THREE.MeshBasicMaterial({ color: '#ffffff' })
      );
      strip.position.set(side * 0.051, -0.072, 0.01);
      strip.rotation.z = side * 0.16;
      pivot.add(strip);
    }

    const hand = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.038, 12, 10),
      cfg.skinTone,
      gradientMap,
      1.07,
      false
    );
    hand.position.set(side * 0.026, -0.158, 0.01);
    pivot.add(hand);
  });
  bodyPivot.add(armL, armR);

  const handAttach = new THREE.Group();
  handAttach.position.set(0.03, -0.155, 0.05);
  armR.add(handAttach);

  // Dummy tail pivot
  const tailPivot = new THREE.Group();
  bodyPivot.add(tailPivot);

  // Head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.34, 0);
  bodyPivot.add(headPivot);

  const head = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.205, 24, 18),
    cfg.skinTone,
    gradientMap,
    1.07
  );
  head.scale.set(1.03, 0.98, 0.96);
  headPivot.add(head);

  // Chibi ears
  const earL = new THREE.Group();
  earL.position.set(-0.205, -0.01, 0);
  earL.add(createOutlinedToonMesh(new THREE.SphereGeometry(0.042, 10, 10), cfg.skinTone, gradientMap, 1.07, false));
  headPivot.add(earL);

  const earR = new THREE.Group();
  earR.position.set(0.205, -0.01, 0);
  earR.add(createOutlinedToonMesh(new THREE.SphereGeometry(0.042, 10, 10), cfg.skinTone, gradientMap, 1.07, false));
  headPivot.add(earR);

  // Hair cap + Style geometry (high hairline so eyes & glasses stay clear)
  const hairCap = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.216, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.54),
    cfg.hairColor,
    gradientMap,
    1.05,
    false
  );
  hairCap.position.set(0, 0.044, -0.015);
  hairCap.rotation.x = -0.24;
  headPivot.add(hairCap);

  if (cfg.hairStyle === 'fluffy') {
    for (let i = -2; i <= 2; i++) {
      const tuft = createOutlinedToonMesh(
        new THREE.SphereGeometry(0.045, 10, 8),
        cfg.hairColor,
        gradientMap,
        1.06,
        false
      );
      tuft.position.set(i * 0.048, 0.145 - Math.abs(i) * 0.008, 0.15 - Math.abs(i) * 0.015);
      headPivot.add(tuft);
    }
  } else if (cfg.hairStyle === 'long') {
    const backHair = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.175, 0.24, 8, 14),
      cfg.hairColor,
      gradientMap,
      1.05
    );
    backHair.position.set(0, -0.09, -0.095);
    backHair.scale.set(1.18, 1, 0.65);
    headPivot.add(backHair);

    [-1, 1].forEach((side) => {
      const sideLock = createOutlinedToonMesh(
        new THREE.CapsuleGeometry(0.052, 0.22, 8, 12),
        cfg.hairColor,
        gradientMap,
        1.07,
        false
      );
      sideLock.position.set(side * 0.185, -0.075, 0.02);
      sideLock.rotation.z = side * 0.14;
      headPivot.add(sideLock);
    });
  } else if (cfg.hairStyle === 'bob') {
    const bobBack = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.212, 18, 14),
      cfg.hairColor,
      gradientMap,
      1.05
    );
    bobBack.scale.set(1.04, 1.0, 0.68);
    bobBack.position.set(0, -0.04, -0.085);
    headPivot.add(bobBack);
  } else if (cfg.hairStyle === 'bun') {
    const bun = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.095, 14, 12),
      cfg.hairColor,
      gradientMap,
      1.07
    );
    bun.position.set(0, 0.25, -0.04);
    headPivot.add(bun);
  }

  // Eyes (cute toon ovals + catchlights centered inside hollow glasses)
  const buildHumanEye = (side: -1 | 1): THREE.Group => {
    const g = new THREE.Group();
    g.position.set(side * 0.082, 0.018, 0.194);

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 12, 12),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    orb.scale.set(0.9, 1.2, 0.5);
    g.add(orb);

    const shine = new THREE.Mesh(
      new THREE.CircleGeometry(0.007, 10),
      new THREE.MeshBasicMaterial({ color: '#ffffff' })
    );
    shine.position.set(-0.006, 0.009, 0.015);
    g.add(shine);
    return g;
  };

  const eyeL = buildHumanEye(-1);
  const eyeR = buildHumanEye(1);
  headPivot.add(eyeL, eyeR);

  const happyEyesGroup = new THREE.Group();
  happyEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.026, 0.006, 8, 14, Math.PI),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    arc.position.set(side * 0.082, 0.018, 0.202);
    happyEyesGroup.add(arc);
  });
  headPivot.add(happyEyesGroup);

  const heartEyesGroup = new THREE.Group();
  heartEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const h = createHeartEyeMesh(gradientMap, 0.032);
    h.position.set(side * 0.082, 0.018, 0.202);
    heartEyesGroup.add(h);
  });
  headPivot.add(heartEyesGroup);

  const starryEyesGroup = new THREE.Group();
  starryEyesGroup.visible = false;
  [-1, 1].forEach((side) => {
    const s = createStarEyeMesh(gradientMap, 0.034);
    s.position.set(side * 0.082, 0.018, 0.202);
    starryEyesGroup.add(s);
  });
  headPivot.add(starryEyesGroup);

  const sleepyEyesGroup = createSleepyArcs(0.082, 0.018, 0.202, 0.024, 0.006, 0);
  sleepyEyesGroup.visible = false;
  headPivot.add(sleepyEyesGroup);

  const crySquintGroup = createCrySquintEyes(0.082, 0.018, 0.202, 0.034, 0.006);
  crySquintGroup.visible = false;
  headPivot.add(crySquintGroup);

  const cryTearsGroup = createCryTears(0.082, -0.028, 0.202, 0.048, 0.01);
  cryTearsGroup.visible = false;
  headPivot.add(cryTearsGroup);

  const poutBrowGroup = createPoutBrows(0.082, 0.058, 0.202, 0.036, 0.006);
  poutBrowGroup.visible = false;
  headPivot.add(poutBrowGroup);

  // Blush
  const blushMat = new THREE.MeshBasicMaterial({ color: '#fb7185' });
  [-1, 1].forEach((side) => {
    const b = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), blushMat);
    b.position.set(side * 0.11, -0.036, 0.175);
    b.rotation.y = side * 0.35;
    headPivot.add(b);
  });

  // Smile / Rosy Lips + Pout + Open Mouth + Tongue
  let defaultMouth: THREE.Mesh;
  if (isCole) {
    defaultMouth = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 10, 8),
      new THREE.MeshBasicMaterial({ color: '#e11d48' })
    );
    defaultMouth.position.set(0, -0.06, 0.194);
    defaultMouth.scale.set(1.38, 0.58, 0.5);
    headPivot.add(defaultMouth);
  } else {
    defaultMouth = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.006, 8, 14, Math.PI),
      new THREE.MeshBasicMaterial({ color: INK_COLOR })
    );
    defaultMouth.rotation.z = Math.PI;
    defaultMouth.position.set(0, -0.056, 0.194);
    headPivot.add(defaultMouth);
  }

  const poutMouth = new THREE.Mesh(
    new THREE.TorusGeometry(0.022, 0.006, 8, 14, Math.PI),
    new THREE.MeshBasicMaterial({ color: INK_COLOR })
  );
  poutMouth.position.set(0, -0.07, 0.197);
  poutMouth.visible = false;
  headPivot.add(poutMouth);

  const openMouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#2a120a' })
  );
  openMouth.scale.set(1.05, 1.0, 0.35);
  openMouth.position.set(0, -0.062, 0.195);
  openMouth.visible = false;
  headPivot.add(openMouth);

  const tongueGroup = new THREE.Group();
  tongueGroup.visible = false;
  tongueGroup.position.set(0, -0.072, 0.195);
  const tongueMesh = createOutlinedToonMesh(
    new THREE.SphereGeometry(0.022, 10, 10),
    '#fb7185',
    gradientMap,
    1.07,
    false
  );
  tongueMesh.scale.set(1.0, 1.1, 0.55);
  tongueGroup.add(tongueMesh);
  headPivot.add(tongueGroup);

  // Hollow sleek glasses
  if (cfg.hasGlasses) {
    const glasses = buildSleekGlasses(cfg.glassesColor);
    glasses.position.set(0, 0.015, 0.218);
    headPivot.add(glasses);
  }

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
    defaultMouth.visible = false;
    poutMouth.visible = false;
    openMouth.visible = false;
    tongueGroup.visible = false;

    switch (expr) {
      case 'normal':
        eyeL.visible = true;
        eyeR.visible = true;
        defaultMouth.visible = true;
        break;
      case 'bleh':
        eyeL.visible = true;
        eyeR.visible = true;
        defaultMouth.visible = true;
        tongueGroup.visible = true;
        break;
      case 'happy':
        happyEyesGroup.visible = true;
        defaultMouth.visible = true;
        break;
      case 'pout':
        eyeL.visible = true;
        eyeR.visible = true;
        poutBrowGroup.visible = true;
        poutMouth.visible = true;
        break;
      case 'hearts':
        heartEyesGroup.visible = true;
        defaultMouth.visible = true;
        break;
      case 'starry':
        starryEyesGroup.visible = true;
        openMouth.visible = true;
        break;
      case 'cry':
        crySquintGroup.visible = true;
        cryTearsGroup.visible = true;
        poutMouth.visible = true;
        break;
      case 'sleepy':
        sleepyEyesGroup.visible = true;
        defaultMouth.visible = true;
        break;
    }
  };

  setExpression('normal');

  const headAttach = new THREE.Group();
  headAttach.position.set(0, 0.21, 0);
  headPivot.add(headAttach);

  const neckAttach = new THREE.Group();
  neckAttach.position.set(0, 0.15, 0.04);
  bodyPivot.add(neckAttach);

  const mouthAttach = new THREE.Group();
  mouthAttach.position.set(0, -0.06, 0.21);
  headPivot.add(mouthAttach);

  return {
    kind: 'human',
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
