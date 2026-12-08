import * as THREE from 'three';
import {
  CHARACTER_MAP,
  DOG_BREEDS,
  type BreedId,
  type CharacterId,
  type CoupleSkitId,
  type NailongExpression,
  type PropItemId,
  type WeatherEffectId,
} from '../data/dogs';
import type { BestieConfig } from '../data/besties';
import { FILTER_MAP, type FilterId } from '../data/filters';
import { createCelToonGradient, createOutlinedToonMesh } from './toonShader';
import { buildToonPuppy, type ToonCharacterRig } from './toonPuppyBuilder';
import { buildNailong } from './nailongBuilder';
import { buildHumanCharacter } from './humanBuilder';
import { DogController } from './dogController';
import {
  buildBubbleMesh,
  buildFireballMesh,
  buildHeartProjectileMesh,
  buildLaserDot,
  buildPropMesh,
  buildSpotlightRing,
  disposeGroupTree,
  WeatherFxSystem,
  type ActiveBubble,
  type ActiveProjectile,
} from './worldEffects';
import { soundEngine } from '../services/soundEngine';
import type { AccessoryId } from './accessories';

export interface ScreenFxEvent {
  type: 'particle' | 'ripple';
  x: number;
  y: number;
  char?: string;
  color?: string;
}

export interface ProjectedCharacterAnchor {
  id: CharacterId;
  name: string;
  x: number;
  y: number;
}

export interface PetSceneCallbacks {
  onFx: (fx: ScreenFxEvent) => void;
  onPet: (charId: CharacterId) => void;
  onToyCatch: (type: 'ball' | 'treat') => void;
  onReady: (loadedIds: CharacterId[]) => void;
  onBubblePop?: () => void;
}

interface ActiveBall {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  phase: 'thrown' | 'carried' | 'dropped';
  carrierId: CharacterId | null;
  dropTimer: number;
}

interface ActiveTreat {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  eaterId: CharacterId | null;
  munchTimer: number;
  biteStage: number;
}

export class PetSceneManager {
  private readonly container: HTMLElement;
  private readonly callbacks: PetSceneCallbacks;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly worldGroup: THREE.Group;
  private readonly dogsRoot: THREE.Group;
  private readonly floorPlane: THREE.Mesh;
  private readonly gradientMap: THREE.DataTexture;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly raycaster = new THREE.Raycaster();

  private readonly characters = new Map<CharacterId, DogController>();
  private bestieCache = new Map<string, BestieConfig>();
  private activeSquad: CharacterId[] = ['sunny', 'nailong', 'you', 'cole'];
  private activeAccessory: AccessoryId = 'none';
  private activeNailongExpr: NailongExpression = 'auto';

  private activeBall: ActiveBall | null = null;
  private activeTreats: ActiveTreat[] = [];
  private activeBubbles: ActiveBubble[] = [];
  private activeProjectiles: ActiveProjectile[] = [];
  private readonly laserDot: THREE.Group;
  private laserActive = false;
  private readonly spotlightRing: THREE.Group;
  private spotlightTargetId: CharacterId | null = null;
  private activePropGroup: THREE.Group | null = null;
  private activePropId: PropItemId | null = null;
  private readonly weatherFx = new WeatherFxSystem();

  private rafId = 0;
  private spinTimer: number | null = null;
  private lastTime = performance.now();
  private disposed = false;

  constructor(container: HTMLElement, callbacks: PetSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    this.updateCameraForAspect(w, h);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.gradientMap = createCelToonGradient();

    this.hemiLight = new THREE.HemisphereLight('#fffdf7', '#a8a29e', 1.45);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#fffaf0', 1.9);
    this.dirLight.position.set(2.2, 4.4, 2.8);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 0.5;
    this.dirLight.shadow.camera.far = 16;
    this.dirLight.shadow.camera.left = -4.5;
    this.dirLight.shadow.camera.right = 4.5;
    this.dirLight.shadow.camera.top = 4.5;
    this.dirLight.shadow.camera.bottom = -4.5;
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight('#fde68a', 0.55);
    this.rimLight.position.set(-2.5, 2.0, -2.5);
    this.scene.add(this.rimLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.floorPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.ShadowMaterial({ opacity: 0.28 })
    );
    this.floorPlane.rotation.x = -Math.PI / 2;
    this.floorPlane.receiveShadow = true;
    this.worldGroup.add(this.floorPlane);

    this.dogsRoot = new THREE.Group();
    this.worldGroup.add(this.dogsRoot);

    this.laserDot = buildLaserDot();
    this.worldGroup.add(this.laserDot);

    this.spotlightRing = buildSpotlightRing();
    this.worldGroup.add(this.spotlightRing);

    this.worldGroup.add(this.weatherFx.group);

    this.applySquadLayout(false);
    this.callbacks.onReady([...this.activeSquad]);
    this.animate();
  }

  private updateCameraForAspect(w: number, h: number): void {
    const isLandscape = w > h * 1.05;
    this.camera.aspect = w / h;
    this.camera.fov = isLandscape ? 38 : 44;
    this.camera.position.set(0, isLandscape ? 1.48 : 1.72, isLandscape ? 3.8 : 4.05);
    this.camera.lookAt(0, 0.26, -0.18);
    this.camera.updateProjectionMatrix();
  }

  private isLandscape(): boolean {
    return this.container.clientWidth > this.container.clientHeight * 1.05;
  }

  private getOrCreateController(id: CharacterId): DogController | null {
    const existing = this.characters.get(id);
    if (existing) return existing;

    let rig: ToonCharacterRig;
    let name: string;

    if (id === 'sunny' || id === 'mochi' || id === 'bruno') {
      const breed = DOG_BREEDS[id as BreedId];
      rig = buildToonPuppy(breed, this.gradientMap);
      name = breed.name;
    } else if (id === 'nailong') {
      rig = buildNailong(this.gradientMap);
      name = 'Nailong';
    } else if (id === 'you' || id === 'cole') {
      rig = buildHumanCharacter(id, this.gradientMap);
      name = CHARACTER_MAP[id].name;
    } else if (id.startsWith('bestie_')) {
      const bestie = this.bestieCache.get(id);
      if (!bestie) return null;
      rig = buildHumanCharacter(bestie, this.gradientMap);
      name = bestie.name;
    } else {
      return null;
    }

    const ctrl = new DogController(
      { id, name, kind: rig.kind },
      rig,
      this.gradientMap,
      (x, z) => this.clampFloorTarget(x, z)
    );
    ctrl.setAccessory(this.activeAccessory);
    if (id === 'nailong') {
      ctrl.setForcedExpression(this.activeNailongExpr);
    }
    this.dogsRoot.add(ctrl.root);
    this.characters.set(id, ctrl);
    return ctrl;
  }

  private computeFormationSlot(index: number, total: number, kind: 'puppy' | 'dragon' | 'human'): { x: number; z: number } {
    if (total <= 1) return { x: 0, z: 0 };

    if (this.isLandscape() || total <= 3) {
      const spread = Math.min(2.85, (total - 1) * 0.62);
      const t = total === 1 ? 0 : index / (total - 1) - 0.5;
      const arcZ = Math.abs(t) * 0.25 - (kind === 'human' ? 0.14 : 0);
      return { x: t * spread, z: arcZ };
    }

    // Portrait 4+ characters: 2 staggered rows (front row pets, back row humans/dragon)
    const frontCount = Math.ceil(total / 2);
    if (index < frontCount) {
      const spread = Math.min(1.22, Math.max(0.68, (frontCount - 1) * 0.52));
      const t = frontCount === 1 ? 0 : index / (frontCount - 1) - 0.5;
      return { x: t * spread, z: 0.28 };
    }
    const backIdx = index - frontCount;
    const backTotal = total - frontCount;
    const spread = Math.min(1.26, Math.max(0.68, (backTotal - 1) * 0.56));
    const t = backTotal === 1 ? 0 : backIdx / (backTotal - 1) - 0.5;
    return { x: t * spread, z: -0.42 };
  }

  private applySquadLayout(snapImmediately = false): void {
    const activeSet = new Set(this.activeSquad);
    this.characters.forEach((ctrl, id) => {
      const visible = activeSet.has(id);
      ctrl.root.visible = visible;
      if (!visible) {
        ctrl.setDancing(false);
        ctrl.setSpotlight(false);
      }
    });

    const activeCtrls: DogController[] = [];
    for (const id of this.activeSquad) {
      const ctrl = this.getOrCreateController(id);
      if (ctrl) {
        ctrl.root.visible = true;
        activeCtrls.push(ctrl);
      }
    }

    // Order pets first so portrait 2-row puts small pets up front
    const sorted = [...activeCtrls].sort((a, b) => {
      const rank = (c: DogController) => (c.rig.kind === 'puppy' ? 0 : c.rig.kind === 'dragon' ? 1 : 2);
      return rank(a) - rank(b);
    });

    sorted.forEach((ctrl, idx) => {
      const slot = this.computeFormationSlot(idx, sorted.length, ctrl.rig.kind);
      ctrl.setHomeOffset(slot.x, slot.z);
      if (snapImmediately || Math.hypot(ctrl.root.position.x, ctrl.root.position.z) < 0.01) {
        ctrl.root.position.set(slot.x, 0, slot.z);
      }
      if (this.activePropId === 'boombox') {
        ctrl.setDancing(true);
      }
    });
  }

  private clampFloorTarget(x: number, z: number): { x: number; z: number } {
    const maxX = this.isLandscape() ? 1.85 : 1.15;
    return {
      x: THREE.MathUtils.clamp(x, -maxX, maxX),
      z: THREE.MathUtils.clamp(z, -2.2, 0.9),
    };
  }

  public setSquad(ids: CharacterId[], besties: BestieConfig[] = []): void {
    this.bestieCache.clear();
    besties.forEach((b) => this.bestieCache.set(b.id, b));

    // Remove deleted besties cleanly
    this.characters.forEach((ctrl, id) => {
      if (id.startsWith('bestie_') && !this.bestieCache.has(id)) {
        ctrl.root.removeFromParent();
        disposeGroupTree(ctrl.root);
        this.characters.delete(id);
      }
    });

    this.activeSquad = ids.length > 0 ? [...ids] : ['sunny'];
    this.applySquadLayout(false);
  }

  public setAccessory(accId: AccessoryId): void {
    this.activeAccessory = accId;
    this.characters.forEach((ctrl) => ctrl.setAccessory(accId));
  }

  public setFilter(filterId: FilterId): void {
    const preset = FILTER_MAP[filterId];
    this.hemiLight.color.set(preset.hemiSky);
    this.hemiLight.groundColor.set(preset.hemiGround);
    this.dirLight.color.set(preset.keyColor);
    this.rimLight.color.set(preset.rimColor);
    this.rimLight.intensity = preset.rimIntensity;
  }

  public setWorldScale(scale: number): void {
    const clamped = THREE.MathUtils.clamp(scale, 0.55, 1.85);
    this.worldGroup.scale.setScalar(clamped);
  }

  public whistleRecall(): void {
    soundEngine.playWhistle();
    const active = this.getActiveControllers();
    active.forEach((ctrl) => {
      ctrl.triggerWhistle(ctrl.homeX, ctrl.homeZ);
    });
  }

  public triggerAllPose(): void {
    this.getActiveControllers().forEach((ctrl) => {
      ctrl.triggerPose(1.5);
    });
  }

  public setNailongExpression(expr: NailongExpression): void {
    this.activeNailongExpr = expr;
    const nailong = this.characters.get('nailong');
    if (nailong) {
      nailong.setForcedExpression(expr);
      nailong.triggerPose(1.2);
    }
  }

  public triggerNailongAction(action: 'squish' | 'wiggle' | 'sneeze'): void {
    const nailong = this.characters.get('nailong');
    if (!nailong || !nailong.root.visible) return;
    if (action === 'squish') {
      nailong.triggerSquish();
      soundEngine.playPetChime();
      this.emitBurst(nailong.root.position, '💛', '#facc15');
    } else if (action === 'wiggle') {
      nailong.triggerWiggle();
      soundEngine.playWhistle();
      this.emitBurst(nailong.root.position, '🎵', '#fb923c');
    } else {
      nailong.triggerSneeze();
      soundEngine.playFireSneeze();
      const fireball = buildFireballMesh(this.gradientMap);
      const start = nailong.root.position.clone().add(new THREE.Vector3(0, 0.42, 0.25));
      fireball.position.copy(start);
      this.worldGroup.add(fireball);
      const dir = new THREE.Vector3(0, 0.25, 1).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        nailong.root.rotation.y
      );
      this.activeProjectiles.push({
        mesh: fireball,
        vx: dir.x * 2.4,
        vy: 0.45,
        vz: dir.z * 2.4,
        life: 0.9,
        kind: 'fire',
      });
    }
  }

  public triggerCoupleSkit(skit: CoupleSkitId): void {
    const you = this.characters.get('you');
    const cole = this.characters.get('cole');
    if (!you || !cole) return;

    const gap = skit === 'hug' || skit === 'kiss' ? 0.24 : 0.36;
    you.triggerSkit(skit, -gap, 0.15);
    cole.triggerSkit(skit, gap, 0.15);
    soundEngine.playPetChime();

    if (skit === 'hug' || skit === 'kiss') {
      for (let i = 0; i < 4; i++) {
        const heart = buildHeartProjectileMesh(this.gradientMap);
        heart.position.set((Math.random() - 0.5) * 0.45, 0.55 + Math.random() * 0.25, 0.2);
        this.worldGroup.add(heart);
        this.activeProjectiles.push({
          mesh: heart,
          vx: (Math.random() - 0.5) * 0.35,
          vy: 0.8 + Math.random() * 0.4,
          vz: 0.1,
          life: 1.5,
          kind: 'heart',
        });
      }
      this.emitBurst(new THREE.Vector3(0, 0.65, 0.2), '💕', '#fb7185');
    }
  }

  public spawnProp(propId: PropItemId | null): void {
    if (this.activePropGroup) {
      this.activePropGroup.removeFromParent();
      disposeGroupTree(this.activePropGroup);
      this.activePropGroup = null;
    }
    this.activePropId = propId;
    soundEngine.stopDanceMusic();
    this.characters.forEach((ctrl) => ctrl.setDancing(false));

    if (!propId) return;

    const prop = buildPropMesh(propId, this.gradientMap);
    prop.position.set(0, 0, 0.55);
    this.worldGroup.add(prop);
    this.activePropGroup = prop;

    if (propId === 'boombox') {
      soundEngine.startDanceMusic();
      this.getActiveControllers().forEach((c) => c.setDancing(true));
    } else if (propId === 'boba') {
      soundEngine.playToyCatch();
      const nailong = this.characters.get('nailong');
      if (nailong && nailong.root.visible) {
        nailong.setForcedExpression('hearts');
        nailong.triggerPet();
        this.emitBurst(nailong.root.position, '🧋', '#fb7185');
      }
    } else if (propId === 'cake') {
      soundEngine.playSpinWin();
      this.getActiveControllers().forEach((c) => c.triggerPose(2.0));
    }
  }

  public setWeatherEffect(effect: WeatherEffectId): void {
    this.weatherFx.setEffect(effect);
  }

  public setLaserActive(active: boolean): void {
    this.laserActive = active;
    this.laserDot.visible = active;
    if (active) {
      this.laserDot.position.set(0, 0.04, 0.25);
    }
  }

  public moveLaserPointer(clientX: number, clientY: number): void {
    if (!this.laserActive) return;
    const hit = this.raycastFloor(clientX, clientY);
    if (!hit) return;
    const clamped = this.clampFloorTarget(hit.x, hit.z);
    this.laserDot.position.set(clamped.x, 0.04, clamped.z);
  }

  public blowBubbles(): void {
    soundEngine.playBubblePop();
    for (let i = 0; i < 6; i++) {
      const b = buildBubbleMesh();
      b.position.set(
        (Math.random() - 0.5) * 1.4,
        0.35 + Math.random() * 0.4,
        -0.2 + Math.random() * 0.7
      );
      this.worldGroup.add(b);
      this.activeBubbles.push({
        mesh: b,
        vx: (Math.random() - 0.5) * 0.35,
        vy: 0.45 + Math.random() * 0.3,
        vz: (Math.random() - 0.5) * 0.2,
        life: 3.8 + Math.random() * 1.4,
        wobblePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  public runSpotlightSpin(onWinner: (id: CharacterId, name: string) => void): void {
    const active = this.getActiveControllers();
    if (active.length === 0) return;

    if (this.spinTimer !== null) {
      window.clearTimeout(this.spinTimer);
      this.spinTimer = null;
    }

    let step = 0;
    const totalSteps = 10 + Math.floor(Math.random() * active.length);
    const tick = () => {
      if (this.disposed) return;
      const current = active[step % active.length];
      this.spotlightTargetId = current.id;
      this.spotlightRing.visible = true;
      this.spotlightRing.position.set(current.root.position.x, 0.01, current.root.position.z);

      if (step < totalSteps) {
        soundEngine.playSpinTick();
        step++;
        const delay = 75 + step * 18;
        this.spinTimer = window.setTimeout(tick, delay);
      } else {
        soundEngine.playSpinWin();
        current.setSpotlight(true);
        this.emitBurst(current.root.position, '⭐', '#fde047');
        onWinner(current.id, current.name);
        this.spinTimer = window.setTimeout(() => {
          this.spotlightRing.visible = false;
          this.spotlightTargetId = null;
        }, 3200);
      }
    };
    tick();
  }

  public throwBall(): void {
    if (this.activeBall) {
      this.activeBall.mesh.removeFromParent();
      disposeGroupTree(this.activeBall.mesh);
      this.activeBall = null;
    }

    const ball = createOutlinedToonMesh(
      new THREE.SphereGeometry(0.11, 16, 12),
      '#f43f5e',
      this.gradientMap,
      1.08
    );
    ball.position.set((Math.random() - 0.5) * 0.4, 0.9, 1.35);
    this.worldGroup.add(ball);

    this.activeBall = {
      mesh: ball,
      vx: (Math.random() - 0.5) * 0.85,
      vy: 1.5,
      vz: -2.4,
      landed: false,
      phase: 'thrown',
      carrierId: null,
      dropTimer: 0,
    };
  }

  public tossTreat(): void {
    const treat = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.052, 0.1, 6, 10),
      '#d97706',
      this.gradientMap,
      1.08
    );
    treat.rotation.z = Math.PI / 2;
    treat.position.set((Math.random() - 0.5) * 0.4, 0.95, 1.3);
    this.worldGroup.add(treat);

    this.activeTreats.push({
      mesh: treat,
      vx: (Math.random() - 0.5) * 0.9,
      vy: 1.3,
      vz: -2.15,
      landed: false,
      eaterId: null,
      munchTimer: 0,
      biteStage: 0,
    });
  }

  public nudgeWorld(dxPx: number, dyPx: number): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.worldGroup.position.x = THREE.MathUtils.clamp(
      this.worldGroup.position.x + (dxPx / w) * 2.2,
      -1.35,
      1.35
    );
    this.worldGroup.position.y = THREE.MathUtils.clamp(
      this.worldGroup.position.y - (dyPx / h) * 1.4,
      -0.65,
      0.85
    );
  }

  public resetWorldTransform(): void {
    this.worldGroup.position.set(0, 0, 0);
    this.worldGroup.scale.setScalar(1);
    this.whistleRecall();
  }

  public handleTap(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    // 1. Tap bubble to pop
    if (this.activeBubbles.length > 0) {
      const bubbleMeshes = this.activeBubbles.map((b) => b.mesh);
      const bHits = this.raycaster.intersectObjects(bubbleMeshes, true);
      if (bHits.length > 0) {
        const hitObj = bHits[0].object;
        const idx = this.activeBubbles.findIndex((b) => b.mesh === hitObj || b.mesh.children.includes(hitObj));
        if (idx !== -1) {
          const popped = this.activeBubbles[idx];
          this.emitBurst(popped.mesh.position, '🫧', '#38bdf8');
          popped.mesh.removeFromParent();
          disposeGroupTree(popped.mesh);
          this.activeBubbles.splice(idx, 1);
          soundEngine.playBubblePop();
          this.callbacks.onBubblePop?.();
          return;
        }
      }
    }

    // 2. Tap character to pet / squish
    const proxies = this.getActiveControllers().map((d) => d.hitProxy);
    const hits = this.raycaster.intersectObjects(proxies, false);
    if (hits.length > 0) {
      const hitMesh = hits[0].object;
      const tapped = this.getActiveControllers().find((d) => d.hitProxy === hitMesh);
      if (tapped) {
        tapped.triggerPet();
        soundEngine.playPetChime();
        this.callbacks.onPet(tapped.id);
        this.emitBurst(tapped.root.position, tapped.id === 'cole' || tapped.id === 'you' ? '💕' : '💖', '#fb7185');
        return;
      }
    }

    // 3. Tap floor to walk there
    const floorHit = this.raycastFloor(clientX, clientY);
    if (floorHit) {
      const clamped = this.clampFloorTarget(floorHit.x, floorHit.z);
      this.callbacks.onFx({ type: 'ripple', x: clientX, y: clientY });
      const active = this.getActiveControllers();
      active.forEach((ctrl, idx) => {
        const offset = active.length > 1 ? (idx - (active.length - 1) / 2) * 0.42 : 0;
        const goal = this.clampFloorTarget(clamped.x + offset, clamped.z);
        ctrl.targetX = goal.x;
        ctrl.targetZ = goal.z;
        ctrl.state = 'walk';
        ctrl.stateTimer = 2.6;
      });
    }
  }

  private raycastFloor(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.floorPlane, false);
    if (hits.length === 0) return null;
    return this.worldGroup.worldToLocal(hits[0].point.clone());
  }

  public getCharacterScreenPositions(): ProjectedCharacterAnchor[] {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return [];

    const anchors: ProjectedCharacterAnchor[] = [];
    this.getActiveControllers().forEach((ctrl) => {
      const worldPos = new THREE.Vector3();
      ctrl.rig.headAttach.getWorldPosition(worldPos);
      worldPos.y += 0.14;
      worldPos.project(this.camera);
      if (worldPos.z > 1) return;
      const x = ((worldPos.x + 1) * 0.5) * rect.width;
      const y = ((-worldPos.y + 1) * 0.5) * rect.height;
      anchors.push({ id: ctrl.id, name: ctrl.name, x, y });
    });
    return anchors;
  }

  public getWebGLCanvas(): HTMLCanvasElement {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement;
  }

  public resize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.updateCameraForAspect(w, h);
    this.renderer.setSize(w, h);
    this.applySquadLayout(true);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.spinTimer !== null) window.clearTimeout(this.spinTimer);
    soundEngine.stopDanceMusic();
    this.weatherFx.clear();

    if (this.activeBall) {
      disposeGroupTree(this.activeBall.mesh);
    }
    this.activeTreats.forEach((t) => disposeGroupTree(t.mesh));
    this.activeBubbles.forEach((b) => disposeGroupTree(b.mesh));
    this.activeProjectiles.forEach((p) => disposeGroupTree(p.mesh));
    if (this.activePropGroup) disposeGroupTree(this.activePropGroup);
    this.characters.forEach((c) => disposeGroupTree(c.root));

    this.gradientMap.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private getActiveControllers(): DogController[] {
    return this.activeSquad
      .map((id) => this.characters.get(id))
      .filter((c): c is DogController => Boolean(c && c.root.visible));
  }

  private emitBurst(localPos: THREE.Vector3, char: string, color: string): void {
    const worldPos = this.worldGroup.localToWorld(localPos.clone());
    worldPos.y += 0.45;
    worldPos.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const x = rect.left + ((worldPos.x + 1) * 0.5) * rect.width;
    const y = rect.top + ((-worldPos.y + 1) * 0.5) * rect.height;
    this.callbacks.onFx({ type: 'particle', x, y, char, color });
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    this.updateBall(dt);
    this.updateTreats(dt);
    this.updateBubbles(dt);
    this.updateProjectiles(dt);
    this.weatherFx.update(dt);

    if (this.activePropGroup && this.activePropId === 'boombox') {
      const pulse = 1 + Math.sin(now * 0.015) * 0.06;
      this.activePropGroup.scale.set(pulse, 1 / Math.sqrt(pulse), pulse);
    }

    if (this.spotlightRing.visible && this.spotlightTargetId) {
      const target = this.characters.get(this.spotlightTargetId);
      if (target) {
        this.spotlightRing.position.set(target.root.position.x, 0.015, target.root.position.z);
        this.spotlightRing.rotation.y += dt * 3;
      }
    }

    const chasePos =
      this.laserActive
        ? this.laserDot.position
        : this.activeBall && this.activeBall.landed && this.activeBall.phase === 'thrown'
          ? this.activeBall.mesh.position
          : null;
    const treatPos =
      this.activeTreats.length > 0 && this.activeTreats[0].landed && !this.activeTreats[0].eaterId
        ? this.activeTreats[0].mesh.position
        : null;

    const active = this.getActiveControllers();
    active.forEach((ctrl) => ctrl.update(dt, chasePos, treatPos));

    this.renderer.render(this.scene, this.camera);
  };

  private updateBall(dt: number): void {
    const ball = this.activeBall;
    if (!ball) return;

    if (ball.phase === 'thrown') {
      if (!ball.landed) {
        ball.vy -= 6.5 * dt;
        ball.mesh.position.x += ball.vx * dt;
        ball.mesh.position.y += ball.vy * dt;
        ball.mesh.position.z += ball.vz * dt;
        if (ball.mesh.position.y <= 0.11) {
          ball.mesh.position.y = 0.11;
          if (Math.abs(ball.vy) > 0.65) {
            ball.vy = -ball.vy * 0.45;
            ball.vx *= 0.6;
            ball.vz *= 0.6;
          } else {
            ball.landed = true;
          }
        }
      } else {
        const catcher = this.getActiveControllers().find(
          (d) =>
            Math.hypot(
              d.root.position.x - ball.mesh.position.x,
              d.root.position.z - ball.mesh.position.z
            ) < 0.38
        );
        if (catcher) {
          ball.phase = 'carried';
          ball.carrierId = catcher.id;
          ball.mesh.removeFromParent();
          catcher.attachMouthToy(ball.mesh);
          catcher.state = 'retrieve';
          catcher.targetX = catcher.homeX;
          catcher.targetZ = catcher.homeZ + 0.35;
          catcher.stateTimer = 2.4;
          soundEngine.playToyCatch();
          this.callbacks.onToyCatch('ball');
        }
      }
    } else if (ball.phase === 'carried' && ball.carrierId) {
      const carrier = this.characters.get(ball.carrierId);
      if (!carrier || carrier.stateTimer <= 0.1) {
        if (carrier) {
          const detached = carrier.detachMouthToy();
          if (detached) {
            this.worldGroup.add(detached);
            detached.position.set(carrier.root.position.x, 0.11, carrier.root.position.z + 0.15);
          }
        }
        ball.phase = 'dropped';
        ball.dropTimer = 2.5;
        soundEngine.playBallDrop();
      }
    } else if (ball.phase === 'dropped') {
      ball.dropTimer -= dt;
      if (ball.dropTimer <= 0) {
        ball.mesh.removeFromParent();
        disposeGroupTree(ball.mesh);
        this.activeBall = null;
      }
    }
  }

  private updateTreats(dt: number): void {
    for (let i = this.activeTreats.length - 1; i >= 0; i--) {
      const t = this.activeTreats[i];
      if (!t.landed) {
        t.vy -= 6.5 * dt;
        t.mesh.position.x += t.vx * dt;
        t.mesh.position.y += t.vy * dt;
        t.mesh.position.z += t.vz * dt;
        if (t.mesh.position.y <= 0.06) {
          t.mesh.position.y = 0.06;
          t.landed = true;
        }
      } else if (!t.eaterId) {
        const eater = this.getActiveControllers().find(
          (d) =>
            Math.hypot(
              d.root.position.x - t.mesh.position.x,
              d.root.position.z - t.mesh.position.z
            ) < 0.38
        );
        if (eater) {
          t.eaterId = eater.id;
          t.munchTimer = 0.9;
          eater.state = 'munch';
          eater.stateTimer = 0.9;
          soundEngine.playCrunch();
          this.callbacks.onToyCatch('treat');
        }
      } else {
        t.munchTimer -= dt;
        t.mesh.scale.setScalar(Math.max(0.15, t.munchTimer / 0.9));
        if (t.munchTimer <= 0) {
          t.mesh.removeFromParent();
          disposeGroupTree(t.mesh);
          this.activeTreats.splice(i, 1);
        }
      }
    }
  }

  private updateBubbles(dt: number): void {
    for (let i = this.activeBubbles.length - 1; i >= 0; i--) {
      const b = this.activeBubbles[i];
      b.life -= dt;
      b.wobblePhase += dt * 3;
      b.mesh.position.x += (b.vx + Math.sin(b.wobblePhase) * 0.14) * dt;
      b.mesh.position.y += b.vy * dt;
      b.mesh.position.z += b.vz * dt;
      if (b.life <= 0 || b.mesh.position.y > 2.4) {
        b.mesh.removeFromParent();
        disposeGroupTree(b.mesh);
        this.activeBubbles.splice(i, 1);
      }
    }
  }

  private updateProjectiles(dt: number): void {
    for (let i = this.activeProjectiles.length - 1; i >= 0; i--) {
      const p = this.activeProjectiles[i];
      p.life -= dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      if (p.kind === 'fire') {
        p.mesh.scale.setScalar(Math.max(0.2, p.life));
      } else {
        p.mesh.rotation.y += dt * 3;
      }
      if (p.life <= 0) {
        p.mesh.removeFromParent();
        disposeGroupTree(p.mesh);
        this.activeProjectiles.splice(i, 1);
      }
    }
  }
}
