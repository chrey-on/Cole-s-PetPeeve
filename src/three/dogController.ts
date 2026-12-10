import * as THREE from 'three';
import type { CharacterId, CoupleSkitId, NailongExpression } from '../data/dogs';
import type { ToonCharacterRig } from './toonPuppyBuilder';
import { attachBoneAccessory, type AccessoryId } from './accessories';
import { disposeGroupTree } from './worldEffects';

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
  private heldPropGroup: THREE.Group | null = null;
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
  private poseOnArrive = false;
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
  private vx = 0;
  private vz = 0;
  private isWalking = false;
  private blockedTimer = 0;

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

  public isMoving(): boolean {
    return this.isWalking;
  }

  public getActiveSkit(): CoupleSkitId | null {
    return this.state === 'skit' ? this.activeSkit : null;
  }

  public getSpeed(): number {
    return Math.hypot(this.vx, this.vz);
  }

  public syncIdleTarget(): void {
    if (this.isWalking) return;
    const clamped = this.clampTarget(this.root.position.x, this.root.position.z);
    this.targetX = clamped.x;
    this.targetZ = clamped.z;
  }

  private tryHop(vy: number): void {
    if (this.hopY <= 0.02 && this.hopVy <= 0.05) {
      this.hopVy = vy;
    }
  }

  public setAccessory(accId: AccessoryId): void {
    this.accessoryGroup = attachBoneAccessory(
      this.rig,
      accId,
      this.gradientMap,
      this.accessoryGroup
    );
  }

  public setHeldProp(propGroup: THREE.Group | null): void {
    if (this.heldPropGroup) {
      this.heldPropGroup.removeFromParent();
      disposeGroupTree(this.heldPropGroup);
      this.heldPropGroup = null;
    }
    this.rig.handAttach.rotation.set(0, 0, 0);
    if (propGroup) {
      propGroup.position.set(0, 0, 0);
      propGroup.rotation.set(0, 0, 0);
      this.rig.handAttach.add(propGroup);
      this.heldPropGroup = propGroup;
    }
  }

  public hasHeldProp(): boolean {
    return this.heldPropGroup !== null;
  }

  public setForcedExpression(expr: NailongExpression): void {
    this.forcedExpression = expr;
    if (this.rig.setExpression) {
      this.rig.setExpression(expr === 'auto' ? 'normal' : expr);
    }
  }

  public setDancing(dancing: boolean): void {
    this.isDancing = dancing;
    if (dancing && this.state !== 'chase' && this.state !== 'skit' && this.state !== 'retrieve') {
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
      this.tryHop(2.5);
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
    this.tryHop(2.4);
    this.earVel = Math.min(this.earVel + 9, 14);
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
    this.tryHop(1.7);
  }

  public triggerSneeze(): void {
    this.state = 'sneeze';
    this.stateTimer = 1.3;
    this.tryHop(1.9);
  }

  public triggerSkit(skit: CoupleSkitId, targetX: number, targetZ: number): void {
    this.activeSkit = skit;
    this.poseOnArrive = false;
    const clamped = this.clampTarget(targetX, targetZ);
    this.targetX = clamped.x;
    this.targetZ = clamped.z;
    this.state = 'skit';
    this.stateTimer = 6.0;
    if (skit === 'jump_wave') {
      this.tryHop(2.7);
    }
  }

  public triggerWhistle(homeX: number, homeZ: number): void {
    const clamped = this.clampTarget(homeX, homeZ);
    this.homeX = clamped.x;
    this.homeZ = clamped.z;
    this.targetX = clamped.x;
    this.targetZ = clamped.z;
    this.poseOnArrive = true;
    this.state = 'walk';
    this.stateTimer = 3.0;
    this.tryHop(1.9);
    this.earVel = Math.min(this.earVel + 7, 12);
  }

  public triggerPose(duration = 1.35): void {
    this.poseOnArrive = false;
    this.state = 'pose';
    this.stateTimer = duration;
    this.poseTiltDir = Math.random() > 0.5 ? 1 : -1;
    this.tryHop(1.6);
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
    watchPos: THREE.Vector3 | null = null,
    neighbors: ReadonlyArray<DogController> = []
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
      this.poseOnArrive = false;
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
      this.poseOnArrive = false;
    } else if (isHuman && watchPos && this.state !== 'skit' && this.state !== 'dance') {
      watching = true;
    } else if (this.stateTimer <= 0 && this.state !== 'retrieve') {
      this.activeSkit = null;
      this.poseOnArrive = false;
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

    let maxSpeed = 0;
    if (this.state === 'chase') maxSpeed = 1.85;
    else if (this.state === 'retrieve') maxSpeed = 1.45;
    else if (this.state === 'walk') maxSpeed = 1.25;
    else if (this.state === 'roam') maxSpeed = 0.65;
    else if (this.state === 'skit') maxSpeed = 1.55;

    // Hysteresis prevents 60 Hz start/stop flip-flopping near target
    if (maxSpeed <= 0) {
      this.isWalking = false;
    } else if (this.isWalking) {
      if (dist <= 0.06) this.isWalking = false;
    } else if (dist >= 0.14) {
      this.isWalking = true;
    }

    let desVx = 0;
    let desVz = 0;

    if (this.isWalking) {
      const arriveScale = this.state === 'chase' ? 1 : Math.min(1, dist / 0.35);
      const seekSpeed = maxSpeed * Math.max(0.28, arriveScale);
      let dirX = dx / dist;
      let dirZ = dz / dist;

      // Soft velocity-level separation + deterministic tangential slide
      let blockedByNeighbor = false;
      if (neighbors.length > 0 && this.state !== 'skit') {
        let sepX = 0;
        let sepZ = 0;
        const avoidRad = 0.68;
        for (const other of neighbors) {
          if (other === this) continue;
          const ox = this.root.position.x - other.root.position.x;
          const oz = this.root.position.z - other.root.position.z;
          const od = Math.hypot(ox, oz);
          if (od > 0.001 && od < avoidRad) {
            const weight = (avoidRad - od) / avoidRad;
            const nx = ox / od;
            const nz = oz / od;
            sepX += nx * weight;
            sepZ += nz * weight;

            // Tangential slide so crossing characters curve smoothly past each other
            const sideSign = this.id < other.id ? 1 : -1;
            sepX += -nz * sideSign * weight * 0.65;
            sepZ += nx * sideSign * weight * 0.65;

            if (this.state !== 'chase' && this.state !== 'retrieve' && dist < 0.72 && od < 0.62) {
              const otherToGoal = Math.hypot(
                this.targetX - other.root.position.x,
                this.targetZ - other.root.position.z
              );
              if (otherToGoal < dist) {
                blockedByNeighbor = true;
              }
            }
          }
        }

        const sepLen = Math.hypot(sepX, sepZ);
        if (sepLen > 0.001) {
          const blend = Math.min(1.1, sepLen);
          const sX = dirX + (sepX / sepLen) * blend * 0.85;
          const sZ = dirZ + (sepZ / sepLen) * blend * 0.85;
          const sLen = Math.hypot(sX, sZ);
          if (sLen > 0.01) {
            dirX = sX / sLen;
            dirZ = sZ / sLen;
          }
        }
      }

      if (blockedByNeighbor) {
        this.blockedTimer += dt;
        if (this.blockedTimer > 0.35) {
          this.targetX = this.root.position.x;
          this.targetZ = this.root.position.z;
          this.isWalking = false;
          this.blockedTimer = 0;
        }
      } else {
        this.blockedTimer = Math.max(0, this.blockedTimer - dt * 2);
      }

      if (this.isWalking) {
        desVx = dirX * seekSpeed;
        desVz = dirZ * seekSpeed;
      }
    } else {
      this.blockedTimer = 0;
    }

    // Smooth exponential velocity damping
    const accelRate = this.isWalking ? 8.5 : 12.0;
    const dampT = 1 - Math.exp(-accelRate * dt);
    this.vx += (desVx - this.vx) * dampT;
    this.vz += (desVz - this.vz) * dampT;

    let curSpeed = Math.hypot(this.vx, this.vz);
    if (!this.isWalking && curSpeed < 0.015) {
      this.vx = 0;
      this.vz = 0;
      curSpeed = 0;
    }

    if (curSpeed > 0) {
      this.root.position.x += this.vx * dt;
      this.root.position.z += this.vz * dt;
    }

    const moving = curSpeed > 0.14;
    if (curSpeed > 0.18) {
      const desiredYaw = Math.atan2(this.vx, this.vz);
      this.root.rotation.y = lerpAngle(this.root.rotation.y, desiredYaw, 1 - Math.exp(-7.5 * dt), dt);
    } else {
      if (this.poseOnArrive && this.state === 'walk' && !this.isWalking) {
        this.poseOnArrive = false;
        this.state = 'pose';
        this.stateTimer = 1.4;
        this.poseTiltDir = Math.random() > 0.5 ? 1 : -1;
      }

      if (watching && watchPos) {
        const wx = watchPos.x - this.root.position.x;
        const wz = watchPos.z - this.root.position.z;
        const watchYaw = Math.atan2(wx, wz) * 0.65;
        this.root.rotation.y = lerpAngle(this.root.rotation.y, watchYaw, 1 - Math.exp(-6.0 * dt), dt);
      } else {
        let faceYaw = 0;
        if (this.state === 'skit') {
          const sign = this.id === 'you' ? 1 : -1;
          if (this.activeSkit === 'hug') faceYaw = sign * 0.42;
          else if (this.activeSkit === 'kiss') faceYaw = sign * 0.48;
          else if (this.activeSkit === 'hold_hands') faceYaw = sign * 0.14;
        }
        this.root.rotation.y = lerpAngle(this.root.rotation.y, faceYaw, 1 - Math.exp(-6.5 * dt), dt);
      }
    }

    if (curSpeed > 0.02) {
      this.walkCycle += dt * (4.0 + curSpeed * 6.5);
    }

    if (this.hopY > 0 || this.hopVy !== 0) {
      this.hopVy -= 11.5 * dt;
      this.hopY = Math.min(0.45, this.hopY + this.hopVy * dt);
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

    const isHappyExpr =
      this.petTimer > 0 ||
      this.state === 'happy' ||
      this.state === 'pose' ||
      this.state === 'dance' ||
      this.isSpotlighted;

    let resolvedExpr: Exclude<NailongExpression, 'auto'> = 'normal';
    if (this.forcedExpression !== 'auto') {
      resolvedExpr = this.forcedExpression;
    } else if (this.state === 'sneeze') {
      resolvedExpr = 'pout';
    } else if (this.state === 'skit' && (this.activeSkit === 'hug' || this.activeSkit === 'kiss')) {
      resolvedExpr = 'hearts';
    } else if (this.state === 'skit' && (this.activeSkit === 'hold_hands' || this.activeSkit === 'jump_wave')) {
      resolvedExpr = 'happy';
    } else if (this.state === 'skit' && this.activeSkit === 'tease') {
      resolvedExpr = 'bleh';
    } else if (this.state === 'wiggle' || isHappyExpr) {
      resolvedExpr = 'happy';
    }

    if (this.rig.setExpression) {
      this.rig.setExpression(resolvedExpr);
    }

    if (this.state === 'retrieve') {
      this.rig.tongueGroup.visible = false;
    }

    const blinkScale = resolvedExpr === 'normal' && this.isBlinking ? 0.12 : 1;
    this.rig.eyeL.scale.y = blinkScale;
    this.rig.eyeR.scale.y = blinkScale;

    const baseBodyY = this.rig.kind === 'human' ? 0.34 : this.rig.kind === 'dragon' ? 0.28 : 0.25;
    const breath = Math.sin(this.elapsed * 2.8) * 0.008;
    const isSitPuppy = this.state === 'sit' && this.rig.kind === 'puppy' && !moving;

    let rootBounceY = 0;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let scaleX = 1;
    let scaleY = 1;
    let scaleZ = 1;

    const moveBlend = Math.min(1, curSpeed / 0.65);
    if (this.state === 'squish') {
      this.squishPhase += dt * 12;
      const damp = Math.exp(-this.squishPhase * 0.22);
      const wave = Math.sin(this.squishPhase) * damp;
      scaleY = 1 - wave * 0.22;
      scaleX = 1 + wave * 0.18;
      scaleZ = 1 + wave * 0.18;
    } else if (this.state === 'wiggle') {
      bodyRoll = Math.sin(this.elapsed * 14) * 0.16;
      rootBounceY = Math.abs(Math.sin(this.elapsed * 14)) * 0.04;
    } else if (this.state === 'dance') {
      bodyRoll = Math.sin(this.elapsed * 9) * 0.12;
      rootBounceY = Math.abs(Math.sin(this.elapsed * 9)) * 0.055;
    } else if (this.state === 'sneeze') {
      bodyPitch = this.stateTimer > 0.75 ? -0.22 : 0.26;
    } else if (isSitPuppy) {
      bodyPitch = -0.18;
    } else if (this.state === 'munch') {
      bodyPitch = 0.24 + Math.sin(this.elapsed * 20) * 0.09;
    } else if (this.state === 'skit' && this.activeSkit === 'hug') {
      bodyRoll = (this.id === 'you' ? -0.06 : 0.06) + Math.sin(this.elapsed * 3.2) * 0.025;
    } else if (moveBlend > 0.05) {
      rootBounceY = Math.abs(Math.sin(this.walkCycle)) * 0.03 * moveBlend;
    }

    // Lift root.position.y so puppy legs (attached to scaleWrap) never detach from torso!
    this.root.position.y = Math.min(0.45, this.hopY + rootBounceY);
    this.rig.bodyPivot.position.y = baseBodyY + breath - (isSitPuppy ? 0.038 : 0);
    this.rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.rig.bodyPivot.rotation.x, bodyPitch, dt * 10);
    this.rig.bodyPivot.rotation.z = THREE.MathUtils.lerp(this.rig.bodyPivot.rotation.z, bodyRoll, dt * 12);
    this.rig.bodyPivot.scale.set(
      THREE.MathUtils.lerp(this.rig.bodyPivot.scale.x, scaleX, dt * 14),
      THREE.MathUtils.lerp(this.rig.bodyPivot.scale.y, scaleY, dt * 14),
      THREE.MathUtils.lerp(this.rig.bodyPivot.scale.z, scaleZ, dt * 14)
    );

    const swing = Math.sin(this.walkCycle) * 0.52 * moveBlend;
    const sitFront = isSitPuppy ? -0.18 : 0;
    const sitBack = isSitPuppy ? -0.95 : 0;
    this.rig.legFL.rotation.x = THREE.MathUtils.lerp(this.rig.legFL.rotation.x, moveBlend > 0.05 ? swing : sitFront, dt * 12);
    this.rig.legFR.rotation.x = THREE.MathUtils.lerp(this.rig.legFR.rotation.x, moveBlend > 0.05 ? -swing : sitFront, dt * 12);
    this.rig.legBL.rotation.x = THREE.MathUtils.lerp(this.rig.legBL.rotation.x, moveBlend > 0.05 ? -swing : sitBack, dt * 12);
    this.rig.legBR.rotation.x = THREE.MathUtils.lerp(this.rig.legBR.rotation.x, moveBlend > 0.05 ? swing : sitBack, dt * 12);

    if (this.rig.armL && this.rig.armR) {
      const isDragon = this.rig.kind === 'dragon';
      const holdingProp = this.heldPropGroup !== null;
      const inCoupleEmbrace =
        this.state === 'skit' && (this.activeSkit === 'hug' || this.activeSkit === 'hold_hands');

      if (
        this.state === 'dance' ||
        this.state === 'wiggle' ||
        (this.state === 'skit' && this.activeSkit === 'jump_wave') ||
        (isDragon && (this.state === 'happy' || this.state === 'squish'))
      ) {
        const base = isDragon ? 0.55 : 0.7;
        const amp = isDragon ? 0.25 : 0.35;
        this.rig.armL.rotation.z = -base + Math.sin(this.elapsed * 11) * amp;
        this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, 0, dt * 8);
        if (!holdingProp) {
          this.rig.armR.rotation.z = base - Math.sin(this.elapsed * 11) * amp;
          this.rig.armR.rotation.x = 0;
        }
      } else if (this.state === 'skit' && this.activeSkit === 'hold_hands') {
        const sway = Math.sin(this.elapsed * 4.5) * 0.05;
        if (this.id === 'you') {
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0.92 + sway, dt * 10);
          this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, -0.12, dt * 10);
          this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -0.12, dt * 10);
          this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, 0, dt * 10);
        } else {
          this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -0.92 - sway, dt * 10);
          this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, -0.12, dt * 10);
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0.12, dt * 10);
          this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, 0, dt * 10);
        }
      } else if (this.state === 'skit' && this.activeSkit === 'hug') {
        if (this.id === 'you') {
          // Inner arm wraps behind Cole, outer arm wraps warmly across Cole's front
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 1.05, dt * 10);
          this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, 0.38, dt * 10);
          this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, -1.25, dt * 10);
          this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, 0.68, dt * 10);
        } else {
          // Inner arm wraps behind Ian, outer arm wraps warmly across Ian's front
          this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -1.05, dt * 10);
          this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, 0.38, dt * 10);
          this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, -1.25, dt * 10);
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, -0.68, dt * 10);
        }
      } else if (this.state === 'skit' && this.activeSkit === 'kiss') {
        if (this.id === 'you') {
          this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, -0.85, dt * 10);
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0.35, dt * 10);
          this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -0.1, dt * 10);
          this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, 0, dt * 10);
        } else {
          this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, -0.85, dt * 10);
          this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -0.35, dt * 10);
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0.1, dt * 10);
          this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, 0, dt * 10);
        }
      } else if (watching) {
        this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, -0.25, dt * 8);
        this.rig.armL.rotation.x = THREE.MathUtils.lerp(this.rig.armL.rotation.x, 0, dt * 8);
        if (!holdingProp) {
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(
            this.rig.armR.rotation.z,
            0.25 + Math.sin(this.elapsed * 7) * 0.14,
            dt * 8
          );
          this.rig.armR.rotation.x = 0;
        }
      } else {
        this.rig.armL.rotation.z = THREE.MathUtils.lerp(this.rig.armL.rotation.z, 0, dt * 8);
        this.rig.armL.rotation.x = -swing * 0.6;
        if (!holdingProp) {
          this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0, dt * 8);
          this.rig.armR.rotation.x = swing * 0.6;
        }
      }

      if (holdingProp && !inCoupleEmbrace) {
        this.rig.armR.rotation.x = THREE.MathUtils.lerp(this.rig.armR.rotation.x, -0.78, dt * 10);
        this.rig.armR.rotation.z = THREE.MathUtils.lerp(this.rig.armR.rotation.z, 0.22, dt * 10);
        this.rig.handAttach.rotation.x = -this.rig.armR.rotation.x;
        this.rig.handAttach.rotation.z = -this.rig.armR.rotation.z;
      }
    }

    const headRoll =
      this.state === 'pose'
        ? 0.24 * this.poseTiltDir
        : this.state === 'skit' && this.activeSkit === 'hug'
          ? this.id === 'you'
            ? -0.1
            : 0.1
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

function lerpAngle(a: number, b: number, t: number, dt = 0.016): number {
  const TAU = Math.PI * 2;
  const diff = ((((b - a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  const maxStep = 5.5 * dt;
  const delta = THREE.MathUtils.clamp(diff * Math.min(1, t), -maxStep, maxStep);
  return a + delta;
}
