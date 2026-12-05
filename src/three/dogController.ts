import * as THREE from 'three';
import type { DogBreedConfig } from '../data/dogs';
import type { ToonPuppyRig } from './toonPuppyBuilder';
import { attachBoneAccessory, type AccessoryId } from './accessories';

export type DogBehaviorState =
  | 'roam'
  | 'walk'
  | 'idle'
  | 'sit'
  | 'bow'
  | 'chase'
  | 'eat'
  | 'happy'
  | 'pose';

export class DogController {
  public readonly breed: DogBreedConfig;
  public readonly rig: ToonPuppyRig;
  public readonly root: THREE.Group;
  public readonly hitProxy: THREE.Mesh;
  private accessoryGroup: THREE.Group | null = null;
  private readonly gradientMap: THREE.DataTexture;

  public state: DogBehaviorState = 'roam';
  public targetX = 0;
  public targetZ = 0;
  public stateTimer = 2.0;
  public petTimer = 0;

  private hopY = 0;
  private hopVy = 0;
  private elapsed = 0;
  private walkCycle = 0;
  private blinkTimer = 2.4;
  private isBlinking = false;
  private earSpring = 0;
  private earVel = 0;

  constructor(
    breed: DogBreedConfig,
    rig: ToonPuppyRig,
    gradientMap: THREE.DataTexture
  ) {
    this.breed = breed;
    this.rig = rig;
    this.root = rig.root;
    this.hitProxy = rig.hitProxy;
    this.gradientMap = gradientMap;
  }

  public setAccessory(accId: AccessoryId): void {
    this.accessoryGroup = attachBoneAccessory(
      this.rig,
      accId,
      this.gradientMap,
      this.accessoryGroup
    );
  }

  public walkTo(x: number, z: number): void {
    this.targetX = THREE.MathUtils.clamp(x, -1.15, 1.15);
    this.targetZ = THREE.MathUtils.clamp(z, -0.95, 0.95);
    this.state = 'walk';
    this.stateTimer = 4.0;
  }

  public chaseTo(x: number, z: number): void {
    this.targetX = THREE.MathUtils.clamp(x, -1.2, 1.2);
    this.targetZ = THREE.MathUtils.clamp(z, -1.0, 1.0);
    this.state = 'chase';
    this.stateTimer = 4.5;
  }

  public triggerEat(): void {
    this.state = 'eat';
    this.stateTimer = 1.65;
    this.petTimer = 1.4;
    this.hopVy = 1.3;
  }

  public triggerPet(): void {
    this.petTimer = 2.0;
    this.state = 'happy';
    this.stateTimer = 2.1;
    if (this.hopY === 0) {
      this.hopVy = 1.8;
    }
  }

  public triggerPose(): void {
    this.targetX = 0;
    this.targetZ = 0.22;
    this.state = 'pose';
    this.stateTimer = 4.2;
  }

  public update(dt: number, cameraPos: THREE.Vector3): void {
    this.elapsed += dt;
    if (this.petTimer > 0) this.petTimer = Math.max(0, this.petTimer - dt);

    // Blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.12 : 2.2 + Math.random() * 2.4;
    }

    // Hop physics
    if (this.hopY > 0 || this.hopVy !== 0) {
      this.hopY += this.hopVy * dt;
      this.hopVy -= 6.8 * dt;
      if (this.hopY <= 0) {
        this.hopY = 0;
        this.hopVy = 0;
      }
    }

    const dx = this.targetX - this.root.position.x;
    const dz = this.targetZ - this.root.position.z;
    const dist = Math.hypot(dx, dz);

    const isMoving =
      (this.state === 'walk' ||
        this.state === 'roam' ||
        this.state === 'chase' ||
        (this.state === 'pose' && dist > 0.08)) &&
      dist > 0.05;

    if (isMoving) {
      const speed = this.state === 'chase' ? 1.45 : 0.72;
      const step = Math.min(dist, speed * dt);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;

      const desiredYaw = Math.atan2(dx, dz);
      let diff = desiredYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 9);

      this.walkCycle += dt * (this.state === 'chase' ? 15 : 10);
    } else if (this.state === 'pose') {
      const camYaw = Math.atan2(
        cameraPos.x - this.root.position.x,
        cameraPos.z - this.root.position.z
      );
      let diff = camYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.root.rotation.y += diff * Math.min(1, dt * 7);

      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.pickNextMood();
    } else {
      if (this.state === 'walk' || this.state === 'roam') {
        this.state = 'sit';
        this.stateTimer = 2.4 + Math.random() * 1.4;
      } else {
        this.stateTimer -= dt;
        if (this.stateTimer <= 0 && this.state !== 'chase') {
          this.pickNextMood();
        }
      }
    }

    // Articulated chibi 3D animation
    const isHappy = this.petTimer > 0 || this.state === 'happy';
    const isSit = this.state === 'sit' || (this.state === 'pose' && !isMoving);
    const isBow = this.state === 'bow' || this.state === 'eat';

    const stride = isMoving ? Math.sin(this.walkCycle) * 0.55 : 0;
    const bounce = isMoving ? Math.abs(Math.sin(this.walkCycle)) * 0.032 : 0;
    this.root.position.y = this.hopY + bounce;

    // Legs
    const legSitFront = isSit ? -0.18 : 0;
    const legSitBack = isSit ? -0.95 : 0;
    this.rig.legFL.rotation.x = isMoving ? stride : legSitFront;
    this.rig.legFR.rotation.x = isMoving ? -stride : legSitFront;
    this.rig.legBL.rotation.x = isMoving ? -stride : legSitBack;
    this.rig.legBR.rotation.x = isMoving ? stride : legSitBack;

    // Body posture + subtle breathing
    const breath = Math.sin(this.elapsed * 3.0) * 0.015;
    const targetBodyPitch = isSit ? -0.26 : isBow ? 0.28 : 0;
    const targetBodyY = isSit ? 0.21 : isBow ? 0.22 : 0.25;
    this.rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(
      this.rig.bodyPivot.rotation.x,
      targetBodyPitch,
      Math.min(1, dt * 8)
    );
    this.rig.bodyPivot.position.y = THREE.MathUtils.lerp(
      this.rig.bodyPivot.position.y,
      targetBodyY + breath * 0.2,
      Math.min(1, dt * 8)
    );

    // Head tilt & nod
    const targetHeadTilt =
      this.state === 'pose' ? 0.24 : isHappy ? Math.sin(this.elapsed * 7) * 0.12 : 0;
    const targetHeadPitch = isSit ? 0.2 : isBow ? 0.12 : 0;
    this.rig.headPivot.rotation.z = THREE.MathUtils.lerp(
      this.rig.headPivot.rotation.z,
      targetHeadTilt,
      Math.min(1, dt * 7)
    );
    this.rig.headPivot.rotation.x = THREE.MathUtils.lerp(
      this.rig.headPivot.rotation.x,
      targetHeadPitch,
      Math.min(1, dt * 7)
    );

    // Spring-physics ear bounce
    const earForce = (isMoving ? Math.sin(this.walkCycle * 2) * 0.22 : 0) - this.hopVy * 0.12;
    this.earVel += (earForce - this.earSpring) * 45 * dt;
    this.earVel *= Math.exp(-8 * dt);
    this.earSpring += this.earVel * dt;

    const baseEarZ = this.breed.earStyle === 'perky' ? -0.2 : 0.22;
    const petRelax = isHappy ? 0.16 : 0;
    this.rig.earL.rotation.z = baseEarZ + petRelax + this.earSpring;
    this.rig.earR.rotation.z = -(baseEarZ + petRelax + this.earSpring);

    // Tail wag
    const wagSpeed = isHappy || isBow || this.state === 'chase' ? 15 : 6.5;
    const wagAmp = isHappy || isBow ? 0.55 : 0.24;
    this.rig.tailPivot.rotation.z = Math.sin(this.elapsed * wagSpeed) * wagAmp;

    // Eyes (happy ^ ^ when petted, blinking, or glossy normal)
    this.rig.happyEyesGroup.visible = isHappy;
    this.rig.eyeL.visible = !isHappy;
    this.rig.eyeR.visible = !isHappy;
    const eyeScaleY = this.isBlinking ? 0.12 : 1.0;
    this.rig.eyeL.scale.y = eyeScaleY;
    this.rig.eyeR.scale.y = eyeScaleY;

    // Happy panting tongue
    this.rig.tongueGroup.visible = isHappy || isSit || isBow || this.state === 'pose';
    if (this.rig.tongueGroup.visible) {
      this.rig.tongueGroup.position.y = -0.105 + Math.sin(this.elapsed * 12) * 0.008;
    }
  }

  private pickNextMood(): void {
    const roll = Math.random();
    if (roll < 0.45) {
      this.targetX = (Math.random() - 0.5) * 1.3;
      this.targetZ = (Math.random() - 0.5) * 0.9;
      this.state = 'roam';
      this.stateTimer = 3.8;
    } else if (roll < 0.72) {
      this.state = 'sit';
      this.stateTimer = 2.4 + Math.random() * 1.4;
    } else if (roll < 0.88) {
      this.state = 'bow';
      this.stateTimer = 1.9;
    } else {
      this.state = 'idle';
      this.stateTimer = 2.0;
    }
  }
}
