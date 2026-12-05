import * as THREE from 'three';
import { BREED_LIST, DOG_BREEDS, type BreedId, type SquadMode } from '../data/dogs';
import { FILTER_MAP, type FilterId } from '../data/filters';
import { createCelToonGradient, createOutlinedToonMesh } from './toonShader';
import { buildToonPuppy } from './toonPuppyBuilder';
import { DogController } from './dogController';
import { soundEngine } from '../services/soundEngine';
import type { AccessoryId } from './accessories';

export interface ScreenFxEvent {
  type: 'particle' | 'ripple';
  x: number;
  y: number;
  char?: string;
  color?: string;
}

export interface PetSceneCallbacks {
  onFx: (fx: ScreenFxEvent) => void;
  onPet: (breedId: BreedId) => void;
  onToyCatch: (type: 'ball' | 'treat') => void;
  onReady: (loadedBreeds: BreedId[]) => void;
}

interface ActiveBall {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  phase: 'thrown' | 'carried' | 'dropped';
  carrierId: BreedId | null;
  dropTimer: number;
}

interface ActiveTreat {
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
  eaterId: BreedId | null;
  munchTimer: number;
  biteStage: number;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => m.dispose());
    }
  });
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

  private readonly dogs = new Map<BreedId, DogController>();
  private activeSquad: SquadMode = 'sunny';
  private activeAccessory: AccessoryId = 'beret';
  private activeBall: ActiveBall | null = null;
  private activeTreats: ActiveTreat[] = [];
  private rafId = 0;
  private lastTime = performance.now();
  private disposed = false;

  constructor(container: HTMLElement, callbacks: PetSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    this.camera.position.set(0, 1.48, 3.0);
    this.camera.lookAt(0, 0.22, -0.35);

    this.renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true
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
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight('#fef08a', 0.85);
    this.rimLight.position.set(-2.4, 2.1, -2.2);
    this.scene.add(this.rimLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Completely invisible shadow-catching floor plane (24x24 covers full camera depth)
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.3 });
    this.floorPlane = new THREE.Mesh(floorGeo, floorMat);
    this.floorPlane.rotation.x = -Math.PI / 2;
    this.floorPlane.receiveShadow = true;
    this.worldGroup.add(this.floorPlane);

    this.dogsRoot = new THREE.Group();
    this.worldGroup.add(this.dogsRoot);

    this.buildAllBreeds();
    this.rafId = requestAnimationFrame(this.tick);
  }

  public getCanvas(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public resize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public setDogScale(scale: number): void {
    const clamped = THREE.MathUtils.clamp(scale, 0.4, 1.8);
    this.dogsRoot.scale.setScalar(clamped);
  }

  public setFloorOffset(offsetY: number): void {
    this.worldGroup.position.y = THREE.MathUtils.clamp(offsetY, -0.55, 0.45);
  }

  public setFilter(filterId: FilterId): void {
    const f = FILTER_MAP[filterId];
    this.hemiLight.color.set(f.hemiSky);
    this.hemiLight.groundColor.set(f.hemiGround);
    this.dirLight.color.set(f.keyColor);
    this.rimLight.color.set(f.rimColor);
    this.rimLight.intensity = f.rimIntensity;
  }

  private clearActiveToys(): void {
    for (const ctrl of this.dogs.values()) {
      ctrl.clearMouthToy();
    }
    if (this.activeBall) {
      this.activeBall.mesh.removeFromParent();
      disposeObject3D(this.activeBall.mesh);
      this.activeBall = null;
    }
    for (const t of this.activeTreats) {
      t.mesh.removeFromParent();
      disposeObject3D(t.mesh);
    }
    this.activeTreats = [];
  }

  public setSquad(squad: SquadMode): void {
    this.activeSquad = squad;
    this.clearActiveToys();

    const slots: Record<BreedId, [number, number, number]> = {
      sunny: [0, 0.24, 0.15],
      mochi: [-0.56, 0.08, 0.36],
      bruno: [0.56, 0.08, -0.36]
    };

    for (const [id, ctrl] of this.dogs) {
      const visible = squad === 'all' || squad === id;
      ctrl.root.visible = visible;
      if (visible) {
        if (squad === 'all') {
          const [sx, sz, syaw] = slots[id];
          ctrl.root.position.set(sx, 0, sz);
          ctrl.root.rotation.y = syaw;
          ctrl.targetX = sx;
          ctrl.targetZ = sz;
        } else {
          ctrl.root.position.set(0, 0, 0.14);
          ctrl.root.rotation.y = 0.28;
          ctrl.targetX = 0;
          ctrl.targetZ = 0.14;
        }
      }
    }
  }

  public setAccessory(accId: AccessoryId): void {
    this.activeAccessory = accId;
    for (const ctrl of this.dogs.values()) {
      ctrl.setAccessory(accId);
    }
  }

  public whistlePose(): void {
    const poseSlots: Record<BreedId, [number, number, number]> = {
      mochi: [-0.54, 0.16, 1],
      sunny: [0, 0.26, -1],
      bruno: [0.54, 0.16, 1]
    };
    for (const [id, ctrl] of this.dogs) {
      if (!ctrl.root.visible) continue;
      if (this.activeSquad === 'all') {
        const [sx, sz, tiltDir] = poseSlots[id];
        ctrl.triggerPose(sx, sz, tiltDir);
      } else {
        ctrl.triggerPose(0, 0.22, 1);
      }
    }
  }

  public clampToScreen = (localX: number, localZ: number): { x: number; z: number } => {
    const scale = Math.max(0.4, this.dogsRoot.scale.x || 1);
    const clampedZ = THREE.MathUtils.clamp(localZ, -2.6, 1.15);
    const worldZ = clampedZ * scale;
    const dist = Math.max(0.9, this.camera.position.z - worldZ);
    const vHalf = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * dist;
    const hHalf = vHalf * Math.max(0.4, this.camera.aspect);
    const safeWorldX = Math.max(0.16, hHalf - 0.28 * scale);
    const safeLocalX = safeWorldX / scale;
    return {
      x: THREE.MathUtils.clamp(localX, -safeLocalX, safeLocalX),
      z: clampedZ
    };
  };

  public getDebugState() {
    const dogs: Record<string, { x: number; z: number; state: string; ndcX: number; ndcY: number }> = {};
    for (const [id, ctrl] of this.dogs) {
      const wp = this.dogsRoot.localToWorld(
        new THREE.Vector3(ctrl.root.position.x, ctrl.root.position.y + 0.35, ctrl.root.position.z)
      );
      wp.project(this.camera);
      dogs[id] = {
        x: Number(ctrl.root.position.x.toFixed(2)),
        z: Number(ctrl.root.position.z.toFixed(2)),
        state: ctrl.state,
        ndcX: Number(wp.x.toFixed(2)),
        ndcY: Number(wp.y.toFixed(2))
      };
    }
    const munchingCount = this.activeTreats.filter((t) => Boolean(t.eaterId)).length;
    return {
      ballPhase: this.activeBall ? this.activeBall.phase : null,
      munchingCount,
      dogs
    };
  }

  private createBoneMesh(): THREE.Group {
    const bone = new THREE.Group();
    const bar = createOutlinedToonMesh(
      new THREE.CapsuleGeometry(0.032, 0.11, 6, 10),
      '#f59e0b',
      this.gradientMap,
      1.12
    );
    bar.rotation.z = Math.PI / 2;
    bone.add(bar);

    const knobGeo = new THREE.SphereGeometry(0.036, 10, 8);
    const offsets: [number, number][] = [
      [-0.072, 0.024],
      [-0.072, -0.024],
      [0.072, 0.024],
      [0.072, -0.024]
    ];
    for (const [kx, kz] of offsets) {
      const knob = createOutlinedToonMesh(knobGeo, '#fbbf24', this.gradientMap, 1.12);
      knob.position.set(kx, 0, kz);
      bone.add(knob);
    }
    bone.scale.setScalar(1.2);
    return bone;
  }

  public tossToy(type: 'ball' | 'treat'): void {
    this.clearActiveToys();

    if (type === 'ball') {
      const mesh = createOutlinedToonMesh(
        new THREE.SphereGeometry(0.095, 18, 14),
        '#bef264',
        this.gradientMap,
        1.1
      );
      const targetX = (Math.random() - 0.5) * 1.2;
      const targetZ = -0.9 - Math.random() * 0.45;
      const startY = 0.78;
      const startZ = 1.35;
      const vy = 2.0;
      const flightTime = (vy + Math.sqrt(vy * vy + 2 * 6.8 * (startY - 0.08))) / 6.8;

      mesh.position.set(0, startY, startZ);
      this.dogsRoot.add(mesh);

      this.activeBall = {
        mesh,
        vx: (targetX - 0) / flightTime,
        vy,
        vz: (targetZ - startZ) / flightTime,
        landed: false,
        phase: 'thrown',
        carrierId: null,
        dropTimer: 0
      };

      const offsets: Record<BreedId, [number, number]> = {
        sunny: [0, 0],
        mochi: [-0.38, 0.2],
        bruno: [0.38, 0.2]
      };
      for (const [id, ctrl] of this.dogs) {
        if (ctrl.root.visible) {
          const [ox, oz] = this.activeSquad === 'all' ? offsets[id] : [0, 0];
          ctrl.chaseTo(targetX + ox, targetZ + oz);
        }
      }
      return;
    }

    // Toss Treat: 1 chunky bone per visible puppy in a clean fan!
    const visibleEntries: [BreedId, DogController][] = [];
    for (const entry of this.dogs) {
      if (entry[1].root.visible) visibleEntries.push(entry);
    }

    const fanSpots: Record<BreedId, [number, number]> = {
      mochi: [-0.58, 0.2],
      sunny: [0, 0.34],
      bruno: [0.58, 0.2]
    };

    visibleEntries.forEach(([id, ctrl], idx) => {
      const mesh = this.createBoneMesh();
      const [tx, tz] =
        visibleEntries.length === 1
          ? [(Math.random() - 0.5) * 0.85, -0.15 + Math.random() * 0.45]
          : fanSpots[id];

      const startX = (idx - (visibleEntries.length - 1) / 2) * 0.24;
      const startY = 0.78;
      const startZ = 1.3;
      const vy = 1.95;
      const flightTime = (vy + Math.sqrt(vy * vy + 2 * 6.8 * (startY - 0.06))) / 6.8;
      mesh.position.set(startX, startY, startZ);
      this.dogsRoot.add(mesh);

      this.activeTreats.push({
        mesh,
        vx: (tx - startX) / flightTime,
        vy,
        vz: (tz - startZ) / flightTime,
        landed: false,
        eaterId: null,
        munchTimer: 0,
        biteStage: 0
      });

      ctrl.chaseTo(tx, tz);
    });
  }

  public handleTap(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);

    const visibleDogs: { id: BreedId; ctrl: DogController }[] = [];
    for (const [id, ctrl] of this.dogs) {
      if (ctrl.root.visible) visibleDogs.push({ id, ctrl });
    }

    for (const { id, ctrl } of visibleDogs) {
      const hits = this.raycaster.intersectObject(ctrl.hitProxy, false);
      if (hits.length > 0) {
        ctrl.triggerPet();
        this.callbacks.onPet(id);
        this.emitProjectedParticles(ctrl.root.position, id);

        if (this.activeSquad === 'all') {
          for (const other of visibleDogs) {
            if (other.id !== id) {
              other.ctrl.triggerSympathyHappy();
              this.emitProjectedParticles(other.ctrl.root.position, other.id);
            }
          }
        }
        return;
      }
    }

    const floorHits = this.raycaster.intersectObject(this.floorPlane, false);
    let targetPt: { x: number; z: number };
    if (floorHits.length > 0) {
      const localPt = this.dogsRoot.worldToLocal(floorHits[0].point.clone());
      targetPt = this.clampToScreen(localPt.x, localPt.z);
    } else {
      // Tap above horizon near top of screen -> walk to farthest visible depth at tap's horizontal ratio
      targetPt = this.clampToScreen(ndc.x * 1.4, -2.6);
    }

    this.callbacks.onFx({
      type: 'ripple',
      x: clientX - rect.left,
      y: clientY - rect.top
    });

    const targetDog =
      this.activeSquad === 'all'
        ? this.dogs.get('sunny')
        : this.dogs.get(this.activeSquad);
    targetDog?.walkTo(targetPt.x, targetPt.z);

    if (this.activeSquad === 'all') {
      this.dogs.get('mochi')?.walkTo(targetPt.x - 0.5, targetPt.z + 0.16);
      this.dogs.get('bruno')?.walkTo(targetPt.x + 0.5, targetPt.z + 0.16);
    }
  }

  private emitProjectedParticles(
    worldLocalPos: THREE.Vector3,
    breedId: BreedId,
    chars: [string, string] = ['\u2665', '\u2726'],
    colors?: [string, string]
  ): void {
    const worldPos = this.dogsRoot.localToWorld(
      new THREE.Vector3(worldLocalPos.x, worldLocalPos.y + 0.68, worldLocalPos.z)
    );
    worldPos.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const sx = (worldPos.x * 0.5 + 0.5) * rect.width;
    const sy = (-worldPos.y * 0.5 + 0.5) * rect.height;

    const c1 = colors?.[0] || DOG_BREEDS[breedId].blushColor;
    const c2 = colors?.[1] || '#facc15';
    this.callbacks.onFx({ type: 'particle', x: sx, y: sy, char: chars[0], color: c1 });
    this.callbacks.onFx({ type: 'particle', x: sx + 16, y: sy - 10, char: chars[1], color: c2 });
  }

  private buildAllBreeds(): void {
    const loaded: BreedId[] = [];
    for (const breed of BREED_LIST) {
      const rig = buildToonPuppy(breed, this.gradientMap);
      const ctrl = new DogController(breed, rig, this.gradientMap, this.clampToScreen);
      ctrl.setAccessory(this.activeAccessory);
      this.dogs.set(breed.id, ctrl);
      this.dogsRoot.add(ctrl.root);
      loaded.push(breed.id);
    }

    this.setSquad(this.activeSquad);
    this.callbacks.onReady(loaded);
  }

  private updateBall(dt: number): void {
    const ball = this.activeBall;
    if (!ball) return;

    if (ball.phase === 'thrown') {
      if (!ball.landed) {
        ball.mesh.position.x += ball.vx * dt;
        ball.mesh.position.z += ball.vz * dt;
        ball.mesh.position.y += ball.vy * dt;
        ball.vy -= 6.8 * dt;
        if (ball.mesh.position.y <= 0.08) {
          ball.mesh.position.y = 0.08;
          if (Math.abs(ball.vy) > 0.6) {
            ball.vy = -ball.vy * 0.45;
          } else {
            ball.vy = 0;
            ball.landed = true;
          }
        }
      }

      for (const [id, ctrl] of this.dogs) {
        if (!ctrl.root.visible) continue;
        const d = Math.hypot(
          ctrl.root.position.x - ball.mesh.position.x,
          ctrl.root.position.z - ball.mesh.position.z
        );
        if (d < 0.38 && ball.mesh.position.y < 0.36) {
          // Puppy grabs the ball in its mouth and retrieves it to Cole!
          ball.phase = 'carried';
          ball.carrierId = id;
          ball.mesh.removeFromParent();
          ctrl.startRetrieve(ball.mesh, 0, 0.78);
          soundEngine.playToyCatch();

          // Packmates escort back to Cole
          const escortSpots: Record<BreedId, [number, number]> = {
            sunny: [0, 0.65],
            mochi: [-0.55, 0.62],
            bruno: [0.55, 0.62]
          };
          for (const [otherId, otherCtrl] of this.dogs) {
            if (otherId !== id && otherCtrl.root.visible) {
              const [ex, ez] = escortSpots[otherId];
              otherCtrl.escortTo(ex, ez);
            }
          }
          break;
        }
      }
    } else if (ball.phase === 'carried' && ball.carrierId) {
      const carrier = this.dogs.get(ball.carrierId);
      if (!carrier) {
        this.clearActiveToys();
        return;
      }
      const distHome = Math.hypot(carrier.root.position.x - 0, carrier.root.position.z - 0.78);
      if (distHome < 0.16) {
        // Drop ball proudly at Cole's feet!
        const released = carrier.releaseMouthToy();
        if (released) {
          released.position.set(carrier.root.position.x, 0.26, carrier.root.position.z + 0.25);
          this.dogsRoot.add(released);
        }
        ball.phase = 'dropped';
        ball.vy = 1.05;
        ball.dropTimer = 0.95;
        soundEngine.playBallDrop();
        this.callbacks.onToyCatch('ball');

        for (const [id, ctrl] of this.dogs) {
          if (ctrl.root.visible) {
            ctrl.triggerPet();
            this.emitProjectedParticles(ctrl.root.position, id);
          }
        }
      }
    } else if (ball.phase === 'dropped') {
      ball.mesh.position.y += ball.vy * dt;
      ball.vy -= 6.5 * dt;
      if (ball.mesh.position.y <= 0.08) {
        ball.mesh.position.y = 0.08;
        ball.vy = Math.abs(ball.vy) > 0.4 ? -ball.vy * 0.45 : 0;
      }
      ball.dropTimer -= dt;
      if (ball.dropTimer <= 0) {
        ball.mesh.removeFromParent();
        disposeObject3D(ball.mesh);
        this.activeBall = null;
      }
    }
  }

  private updateTreats(dt: number): void {
    for (let i = this.activeTreats.length - 1; i >= 0; i--) {
      const t = this.activeTreats[i];
      if (!t.eaterId) {
        if (!t.landed) {
          t.mesh.position.x += t.vx * dt;
          t.mesh.position.z += t.vz * dt;
          t.mesh.position.y += t.vy * dt;
          t.vy -= 6.8 * dt;
          if (t.mesh.position.y <= 0.06) {
            t.mesh.position.y = 0.06;
            t.vy = 0;
            t.landed = true;
          }
        }

        for (const [id, ctrl] of this.dogs) {
          if (!ctrl.root.visible) continue;
          const alreadyEating = this.activeTreats.some((other) => other.eaterId === id);
          if (alreadyEating && this.activeTreats.length > 1) continue;

          const d = Math.hypot(
            ctrl.root.position.x - t.mesh.position.x,
            ctrl.root.position.z - t.mesh.position.z
          );
          if (d < 0.36 && t.mesh.position.y < 0.3) {
            t.eaterId = id;
            t.munchTimer = 1.5;
            t.biteStage = 0;
            // Face 3/4 toward camera and place bone clearly right in front of snout
            ctrl.root.rotation.y = id === 'mochi' ? 0.3 : id === 'bruno' ? -0.3 : 0.12;
            const fwdX = Math.sin(ctrl.root.rotation.y) * 0.3;
            const fwdZ = Math.cos(ctrl.root.rotation.y) * 0.3;
            t.mesh.position.set(ctrl.root.position.x + fwdX, 0.06, ctrl.root.position.z + fwdZ);
            ctrl.startMunch(1.5);
            soundEngine.playCrunch();
            this.emitProjectedParticles(ctrl.root.position, id, ['\u2022', '\u2726'], [
              '#f59e0b',
              '#fde68a'
            ]);
            break;
          }
        }
      } else {
        t.munchTimer -= dt;
        if (t.munchTimer < 1.0 && t.biteStage === 0) {
          t.biteStage = 1;
          t.mesh.scale.setScalar(0.82);
          soundEngine.playCrunch();
        } else if (t.munchTimer < 0.5 && t.biteStage === 1) {
          t.biteStage = 2;
          t.mesh.scale.setScalar(0.48);
          soundEngine.playCrunch();
          const eater = this.dogs.get(t.eaterId);
          if (eater) {
            this.emitProjectedParticles(eater.root.position, t.eaterId, ['\u2022', '\u2665'], [
              '#f59e0b',
              '#fb7185'
            ]);
          }
        } else if (t.munchTimer <= 0) {
          const eaterId = t.eaterId;
          t.mesh.removeFromParent();
          disposeObject3D(t.mesh);
          this.activeTreats.splice(i, 1);
          const eater = this.dogs.get(eaterId);
          if (eater) {
            this.emitProjectedParticles(eater.root.position, eaterId);
          }
          this.callbacks.onToyCatch('treat');
        }
      }
    }
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    this.updateBall(dt);
    this.updateTreats(dt);

    for (const ctrl of this.dogs.values()) {
      if (ctrl.root.visible) {
        ctrl.update(dt, this.camera.position);
      }
    }

    this.renderer.render(this.scene, this.camera);
    this.rafId = requestAnimationFrame(this.tick);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.clearActiveToys();

    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m.dispose());
      }
    });

    this.gradientMap.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
