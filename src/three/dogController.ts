import * as THREE from 'three';
import type { CharacterId, CoupleSkitId, NailongExpression } from '../data/dogs';
import type { ToonCharacterRig } from './toonPuppyBuilder';
import { attachBoneAccessory, type AccessoryId } from './accessories';

export type DogBehaviorState =
  | 'roam'
  | 'walk'
  | 'idle'
  | 'sit'
  | 'bow'
  | 'chase'
  | 'retrieve'
  | 'munch'
  | 'happy'
  | 'pose'
  | 'skit'
  | 'dance'
  | 'squish'
  | 'wiggle'
  | 'sneeze';

export interface CharacterDescriptor {
  id: CharacterId;
  name: string;
  kind: 'puppy' | 'dragon' | 'human';
}

export class DogController {
  public readonly id: CharacterId;
  public readonly name: string;
  public readonly rig: ToonCharacterRig;
  public readonly root: THREE.Group;
  public readonly hitProxy: THREE.Mesh;
  private accessoryGroup: THREE.Group | null = null;
  private heldMouthToy: THREE.Object3D | null = null;
  private readonly gradientMap: THREE.DataTexture;
  private readonly clampTarget: (x: number, z: number) => { x: number; z: number };

  public state: DogBehaviorState = 'roam';
  public targetX = 0;
  public targetZ = 0;
  public stateTimer = 2.0;
  public petTimer = 0;
  public homeX = 0;
  public homeZ = 0;

  private forcedExpression: NailongExpression = 'auto';
  private activeSkit: CoupleSkitId | null = null;
  private isDancing = false;
  private isSpotlighted = false;
  private hopY = 0;
  private hopVy = 0;
  private elapsed = 0;
  private walkCycle = 0;
  private blinkTimer = 2.4;
  private isBlinking = false;
  private earSpring = 0;
  private earVel = 0;
  private poseTiltDir = 1;
  private squishPhase = 0;

  constructor(
    desc: CharacterDescriptor,
    rig: ToonCharacterRig,
    gradientMap: THREE.DataTexture,
    clampTarget?: (x: number, z: number) => { x: number; z: number }
  ) {
    this.id = desc.id;
    this.name = desc.name;
    this.rig = rig;
    this.root = rig.root;
    this.hitProxy = rig.hitProxy;
    this.gradientMap = gradientMap;
    this.clampTarget =
      clampTarget ||
      ((x, z) => ({
        x: THREE.MathUtils.clamp(x, -1.65, 1.65),
        z: THREE.MathUtils.clamp(z, -2.5, 1.15),
      }));
  }

  public setAccessory(accId: AccessoryId): void {
    this.accessoryGroup = attachBoneAccessory(
      this.rig,
      accId,
      this.gradientMap,
      this.accessoryGroup
    );
  }

  public setForcedExpression(expr: NailongExpression): void {
    this.forcedExpression = expr;
    if (this.rig.setExpression) {
      this.rig.setExpression(expr === 'auto' ? 'normal' : expr);
    }
  }

  public setDancing(dancing: boolean): void {
    this.isDancing = dancing;
    if (dancing && this.state !== 'chase' && this.state !== 'skit') {
      this.state = 'dance';
      this.stateTimer = 999;
    } else if (!dancing && this.state === 'dance') {
      this.state = 'idle';
      this.stateTimer = 1.4;
    }
  }

  public setSpotlight(active: boolean): void {
    this.isSpotlighted = active;
    if (active) {
      this.hopVy = Math.max(this.hopVy, 2.8);
      this.state = 'happy';
      this.stateTimer = 3.2;
    }
  }

  public attachMouthToy(obj: THREE.Object3D): void {
    this.detachMouthToy();
    this.heldMouthToy = obj;
    obj.position.set(0, 0, 0);
    obj.rotation.set(0, 0, 0);
    this.rig.mouthAttach.add(obj);
  }

  public detachMouthToy(): THREE.Object3D | null {
    if (!this.heldMouthToy) return null;
    const ref = this.heldMouthToy;
    this.rig.mouthAttach.remove(ref);
    this.heldMouthToy = null;
    return ref;
  }

  public triggerPet(): void {
    this.petTimer = 1.6;
    this.hopVy = 2.6;
    this.earVel += 11;
    if (this.rig.kind === 'dragon') {
      this.state = 'squish';
      this.stateTimer = 1.1;
      this.squishPhase = 0;
    } else {
      this.state = 'happy';
      this.stateTimer = 1.8;
    }
  }

  public triggerSquish(): void {
    this.petTimer = 1.2;
    this.squishPhase = 0;
    this.state = 'squish';
    this.stateTimer = 1.25;
  }

  public triggerWiggle(): void {
    this.state = 'wiggle';
    this.stateTimer = 2.6;
    this.hopVy = 1.8;
  }

  public triggerSneeze(): void {
    this.state = 'sneeze';
    this.stateTimer = 1.3;
    this.hopVy = 2.0;
  }

  public triggerSkit(skit: CoupleSkitId, targetX: number, targetZ: number): void {
    this.activeSkit = skit;
    const clamped = this.clampTarget(targetX, targetZ);
    this.targetX = clamped.x;
    this.targetZ = clamped.z;
    this.state = 'skit';
    this.stateTimer = 4.2;
    if (skit === 'jump_wave') {
      this.hopVy = 3.1;
    }
  }

  public triggerWhistle(homeX: number, homeZ: number): void {
    const clamped = this.clampTarget(homeX, homeZ);
    this.homeX = clamped.x;
    this.homeZ = clamped.z;
    this.targetX = clamped.x;
    this.targetZ = clamped.z;
    this.state = 'walk';
    this.stateTimer = 2.2;
    this.hopVy = 2.1;
    this.earVel += 8;
  }

  public triggerPose(duration = 1.35): void {
    this.state = 'pose';
    this.stateTimer = duration;
    this.poseTiltDir = Math.random() > 0.5 ? 1 : -1;
    this.hopVy = 1.8;
  }

  public setHomeOffset(x: number, z: number): void {
    const clamped = this.clampTarget(x, z);
    this.homeX = clamped.x;
    this.homeZ = clamped.z;
    this.targetX = clamped.x;
    this.targetZ = clamped.z;
  }

  private pickNextRoamGoal(): void {
    const roll = Math.random();
    if (roll < 0.42) {
      const clamped = this.clampTarget(
        this.homeX + (Math.random() - 0.5) * 0.65,
        this.homeZ + (Math.random() - 0.5) * 0.5
      );
      this.targetX = clamped.x;
      this.targetZ = clamped.z;
      this.state = 'roam';
      this.stateTimer = 2.4 + Math.random() * 2.0;
    } else if (roll < 0.72) {
      this.state = 'sit';
      this.stateTimer = 2.0 + Math.random() * 2.0;
    } else {
      this.state = 'idle';
      this.stateTimer = 1.6 + Math.random() * 1.5;
    }
  }

  public update(
    dt: number,
    chaseTarget: THREE.Vector3 | null,
    treatPos: THREE.Vector3 | null,
    watchPos: THREE.Vector3 | null = null
  ): void {
    this.elapsed += dt;
    this.stateTimer = Math.max(0, this.stateTimer - dt);
    this.petTimer = Math.max(0, this.petTimer - dt);

    const isHuman = this.rig.kind === 'human';
    let watching = false;

    if (!isHuman && chaseTarget && this.state !== 'retrieve' && this.state !== 'munch' && this.state !== 'skit') {
      const clamped = this.clampTarget(chaseTarget.x, chaseTarget.z);
      this.state = 'chase';
      this.targetX = clamped.x;
      this.targetZ = clamped.z;
    } else if (
      !isHuman &&
      treatPos &&
      this.state !== 'chase' &&
      this.state !== 'retrieve' &&
      this.state !== 'munch' &&
      this.state !== 'skit'
    ) {
      const clamped = this.clampTarget(treatPos.x, treatPos.z);
      this.state = 'chase';
      this.targetX = clamped.x;
      this.targetZ = clamped.z;
    } else if (isHuman && watchPos && this.state !== 'skit' && this.state !== 'dance') {
      watching = true;
    } else if (this.stateTimer <= 0 && this.state !== 'retrieve') {
      this.activeSkit = null;
      if (this.isDancing) {
        this.state = 'dance';
        this.stateTimer = 999;
      } else {
        this.pickNextRoamGoal();
      }
    }

    const dx = this.targetX - this.root.position.x;
    const dz = this.targetZ - this.root.position.z;
    const dist = Math.hypot(dx, dz);

    let speed = 0;
    if (this.state === 'chase') speed = 1.85;
    else if (this.state === 'retrieve') speed = 1.45;
    else if (this.state === 'walk') speed = 1.15;
    else if (this.state === 'roam') speed = 0.65;
    else if (this.state === 'skit') speed = 1.55;

    const moving = speed > 0 && dist > 0.06;
    if (moving) {
      const step = Math.min(dist, speed * dt);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;
      const desiredYaw = Math.atan2(dx, dz);
      this.root.rotation.y = lerpAngle(this.root.rotation.y, desiredYaw, dt * 8.5);
      this.walkCycle += dt * (this.state === 'chase' ? 14 : 9.5);
    } else if (watching && watchPos) {
      const wx = watchPos.x - this.root.position.x;
      const wz = watchPos.z - this.root.position.z;
      const watchYaw = Math.atan2(wx, wz) * 0.65;
      this.root.rotation.y = lerpAngle(this.root.rotation.y, watchYaw, dt * 6);
    } else {
      const faceYaw =
        this.state === 'skit' && this.activeSkit === 'hug'
          ? this.id === 'you'
            ? 0.35
            : -0.35
          : 0;
      this.root.rotation.y = lerpAngle(this.root.rotation.y, faceYaw, dt * 7);
    }

    if (this.hopY > 0 || this.hopVy !== 0) {
      this.hopVy -= 11.5 * dt;
      this.hopY += this.hopVy * dt;
      if (this.hopY <= 0) {
        this.hopY = 0;
        this.hopVy = 0;
      }
    }

    const earForce = -this.earSpring * 95 - this.earVel * 11;
    this.earVel += earForce * dt;
    this.earSpring += this.earVel * dt;

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.11 : 2.3 + Math.random() * 2.5;
    }

    // Expressions: 'auto' always defaults to 'normal' (open eyes + gentle smile)
    const isHappyExpr =
      this.petTimer > 0 ||
      this.state === 'happy' ||
      this.state === 'pose' ||
      this.state === 'dance' ||
      this.isSpotlighted;

    if (this.rig.setExpression) {
      if (this.forcedExpression !== 'auto') {
        this.rig.setExpression(this.forcedExpression);
      } else if (this.state === 'sneeze') {
        this.rig.setExpression('pout');
      } else if (this.state === 'skit' && (this.activeSkit === 'hug' || this.activeSkit === 'kiss')) {
        this.rig.setExpression('hearts');
      } else if (this.state === 'skit' && this.activeSkit === 'tease' && this.id === 'cole') {
        this.rig.setExpression('smug');
      } else if (this.state === 'wiggle' || isHappyExpr) {
        this.rig.setExpression('happy');
      } else {
        this.rig.setExpression('normal');
      }
    } else {
      const blinkScale = this.isBlinking ? 0.12 : 1;
      this.rig.eyeL.visible = !isHappyExpr;
      this.rig.eyeR.visible = !isHappyExpr;
      this.rig.happyEyesGroup.visible = isHappyExpr;
      this.rig.eyeL.scale.y = blinkScale;
      this.rig.eyeR.scale.y = blinkScale;
      this.rig.tongueGroup.visible =
        this.state === 'happy' || this.state === 'chase' || this.state === 'pose' || this.petTimer > 0;
    }

    const baseBodyY = this.rig.kind === 'human' ? 0.34 : this.rig.kind === 'dragon' ? 0.28 : 0.25;
    let bodyY = baseBodyY + this.hopY;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let scaleX = 1;
    let scaleY = 1;
    let scaleZ = 1;

    if (this.state === 'squish') {
      this.squishPhase += dt * 12;
      const damp = Math.exp(-this.squishPhase * 0.22);
      const wave = Math.sin(this.squishPhase) * damp;
      scaleY = 1 - wave * 0.22;
      scaleX = 1 + wave * 0.18;
      scaleZ = 1 + wave * 0.18;
    } else if (this.state === 'wiggle') {
      bodyRoll = Math.sin(this.elapsed * 14) * 0.16;
      bodyY += Math.abs(Math.sin(this.elapsed * 14)) * 0.04;
    } else if (this.state === 'dance') {
      bodyRoll = Math.sin(this.elapsed * 9) * 0.12;
      bodyY += Math.abs(Math.sin(this.elapsed * 9)) * 0.055;
    } else if (this.state === 'sneeze') {
      bodyPitch = this.stateTimer > 0.75 ? -0.22 : 0.26;
    } else if (this.state === 'sit' && this.rig.kind === 'puppy') {
      bodyY -= 0.045;
      bodyPitch = -0.18;
    } else if (this.state === 'munch') {
      bodyPitch = 0.24 + Math.sin(this.elapsed * 20) * 0.09;
    } else if (moving) {
      bodyY += Math.abs(Math.sin(this.walkCycle)) * 0.032;
    } else {
      bodyY += Math.sin(this.elapsed * 2.8) * 0.01;
    }

    this.rig.bodyPivot.position.y = bodyY;
    this.rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.rig.bodyPivot.rotation.x, bodyPitch, dt * 10);
    this.rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.rig.bodyPivot.rotation.z, bodyRoll, dt * 12);
    this.rig.bodyPivot.scale.set(
      THREE.MathUtils.lerp(this.rig.bodyPivot.scale.x, scaleX, dt * 14),
      THREE.MathUtils.lerp(this.rig.bodyPivot.scale.y, scaleY, dt * 14),
      THREE.MathUtils.lerp(this.rig.bodyPivot.scale.z, scaleZ, dt * 14)
    );

    const swing = moving ? Math.sin(this.walkCycle) * 0.55 : 0;
    this.rig.legFL.rotation.x = swing;
    this.rig.legBR.rotation.x = swing;
    this.rig.legFR.rotation.x = -swing;
    this.rig.legBL.rotation.x = -swing;

    if (this.rig.armL && this.rig.armR) {
      const isDragon = this.rig.kind === 'dragon';
      if (
        this.state === 'dance' ||
        this.state === 'wiggle' ||
        (this.state === 'skit' && this.activeSkit === 'jump_wave') ||
        (isDragon && (this.state === 'happy' || this.state === 'squish'))
      ) {
        const base = isDragon ? 0.55 : 0.7;
        const amp = isDragon ? 0.25 : 0.35;
        this.rig.armL.rotation.z = -base + Math.sin(this.elapsed * 11) * amp;
        this.rig.armR.rotation.z = base - Math.sin(this.elapsed * 11) * amp;
      } else if (this.state === 'skit' && (this.activeSkit === 'hug' || this.activeSkit === 'hold_hands')) {
        this.rig.armL.rotation.z = this.id === 'you' ? 0.08 : -0.55;
        this.rig.armR.rotation.z = this.id === 'you' ? 0.55 : -0.08;
      } else if (watching) {
        this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -0.25, dt * 8);
        this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0.25 + Math.sin(this.elapsed * 7) * 0.14, dt * 8);
      } else {
        this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, 0, dt * 8);
        this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0, dt * 8);
        this.rig.armL.rotation.x = -swing * 0.6;
        this.rig.armR.rotation.x = swing * 0.6;
      }
    }

    const headRoll =
      this.state === 'pose'
        ? 0.24 * this.poseTiltDir
        : this.state === 'skit' && this.activeSkit === 'tease'
          ? Math.sin(this.elapsed * 8) * 0.18
          : Math.sin(this.elapsed * 2.1) * 0.04;
    this.rig.headPivot.rotation.z = THREE.MathUtils.lerp(this.rig.headPivot.rotation.z, headRoll, dt * 8);
    this.rig.headPivot.rotation.x = THREE.MathUtils.lerp(
      this.rig.headPivot.rotation.x,
      this.state === 'munch' ? 0.25 : this.state === 'sneeze' && this.stateTimer > 0.75 ? -0.22 : 0,
      dt * 10
    );

    const wagSpeed = this.petTimer > 0 || this.state === 'happy' || this.state === 'dance' ? 16 : 6;
    this.rig.tailPivot.rotation.y = Math.sin(this.elapsed * wagSpeed) * 0.36;

    this.rig.earL.rotation.z = 0.1 + this.earSpring * 0.04;
    this.rig.earR.rotation.z = -0.1 - this.earSpring * 0.04;
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
