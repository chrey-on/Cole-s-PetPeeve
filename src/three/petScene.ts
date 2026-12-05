import * as THREE from 'three';
import { BREED_LIST, DOG_BREEDS, type BreedId, type SquadMode } from '../data/dogs';
import { FILTER_MAP, type FilterId } from '../data/filters';
import { createCelToonGradient, createOutlinedToonMesh } from './toonShader';
import { buildToonPuppy } from './toonPuppyBuilder';
import { DogController } from './dogController';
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

interface ActiveToy {
  type: 'ball' | 'treat';
  mesh: THREE.Group;
  vx: number;
  vy: number;
  vz: number;
  landed: boolean;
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
  private activeToy: ActiveToy | null = null;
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
    this.camera.position.set(0, 0.95, 2.95);
    this.camera.lookAt(0, 0.34, 0);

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
    this.dirLight.shadow.camera.far = 14;
    this.dirLight.shadow.camera.left = -2.4;
    this.dirLight.shadow.camera.right = 2.4;
    this.dirLight.shadow.camera.top = 2.4;
    this.dirLight.shadow.camera.bottom = -2.4;
    this.dirLight.shadow.bias = -0.0005;
    this.scene.add(this.dirLight);

    this.rimLight = new THREE.DirectionalLight('#fef08a', 0.85);
    this.rimLight.position.set(-2.4, 2.1, -2.2);
    this.scene.add(this.rimLight);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Completely invisible shadow-catching floor plane
    const floorGeo = new THREE.PlaneGeometry(14, 14);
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

  public setSquad(squad: SquadMode): void {
    this.activeSquad = squad;
    const slots: Record<BreedId, [number, number, number]> = {
      sunny: [0, 0.14, 0.25],
      mochi: [-0.56, 0.04, 0.38],
      bruno: [0.56, -0.02, -0.36]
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
    for (const ctrl of this.dogs.values()) {
      if (ctrl.root.visible) {
        ctrl.triggerPose();
      }
    }
  }

  public tossToy(type: 'ball' | 'treat'): void {
    if (this.activeToy) {
      this.activeToy.mesh.removeFromParent();
      this.activeToy = null;
    }

    const mesh =
      type === 'ball'
        ? createOutlinedToonMesh(
            new THREE.SphereGeometry(0.08, 16, 14),
            '#bef264',
            this.gradientMap,
            1.1
          )
        : createOutlinedToonMesh(
            new THREE.CapsuleGeometry(0.032, 0.08, 6, 10),
            '#f59e0b',
            this.gradientMap,
            1.12
          );
    if (type === 'treat') mesh.rotation.z = Math.PI / 2;

    const targetX = (Math.random() - 0.5) * 1.0;
    const targetZ = (Math.random() - 0.5) * 0.7 + 0.12;
    mesh.position.set(0, 0.78, 1.3);
    this.dogsRoot.add(mesh);

    this.activeToy = {
      type,
      mesh,
      vx: (targetX - 0) / 0.52,
      vy: 2.0,
      vz: (targetZ - 1.3) / 0.52,
      landed: false
    };

    const offsets: Record<BreedId, [number, number]> = {
      sunny: [0, 0],
      mochi: [-0.38, 0.18],
      bruno: [0.38, 0.18]
    };
    for (const [id, ctrl] of this.dogs) {
      if (ctrl.root.visible) {
        const [ox, oz] = this.activeSquad === 'all' ? offsets[id] : [0, 0];
        ctrl.chaseTo(targetX + ox, targetZ + oz);
      }
    }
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
        return;
      }
    }

    const floorHits = this.raycaster.intersectObject(this.floorPlane, false);
    if (floorHits.length > 0) {
      const localPt = this.dogsRoot.worldToLocal(floorHits[0].point.clone());
      this.callbacks.onFx({
        type: 'ripple',
        x: clientX - rect.left,
        y: clientY - rect.top
      });

      const targetDog =
        this.activeSquad === 'all'
          ? this.dogs.get('sunny')
          : this.dogs.get(this.activeSquad);
      targetDog?.walkTo(localPt.x, localPt.z);

      if (this.activeSquad === 'all') {
        this.dogs.get('mochi')?.walkTo(localPt.x - 0.44, localPt.z + 0.18);
        this.dogs.get('bruno')?.walkTo(localPt.x + 0.44, localPt.z + 0.15);
      }
    }
  }

  private emitProjectedParticles(worldLocalPos: THREE.Vector3, breedId: BreedId): void {
    const worldPos = this.dogsRoot.localToWorld(
      new THREE.Vector3(worldLocalPos.x, worldLocalPos.y + 0.72, worldLocalPos.z)
    );
    worldPos.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    const sx = (worldPos.x * 0.5 + 0.5) * rect.width;
    const sy = (-worldPos.y * 0.5 + 0.5) * rect.height;

    const color = DOG_BREEDS[breedId].blushColor;
    this.callbacks.onFx({ type: 'particle', x: sx, y: sy, char: '\u2665', color });
    this.callbacks.onFx({
      type: 'particle',
      x: sx + 16,
      y: sy - 10,
      char: '\u2726',
      color: '#facc15'
    });
  }

  private buildAllBreeds(): void {
    const loaded: BreedId[] = [];
    for (const breed of BREED_LIST) {
      const rig = buildToonPuppy(breed, this.gradientMap);
      const ctrl = new DogController(breed, rig, this.gradientMap);
      ctrl.setAccessory(this.activeAccessory);
      this.dogs.set(breed.id, ctrl);
      this.dogsRoot.add(ctrl.root);
      loaded.push(breed.id);
    }

    this.setSquad(this.activeSquad);
    this.callbacks.onReady(loaded);
  }

  private tick = (now: number): void => {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    if (this.activeToy) {
      const toy = this.activeToy;
      if (!toy.landed) {
        toy.mesh.position.x += toy.vx * dt;
        toy.mesh.position.z += toy.vz * dt;
        toy.mesh.position.y += toy.vy * dt;
        toy.vy -= 6.8 * dt;
        if (toy.mesh.position.y <= 0.08) {
          toy.mesh.position.y = 0.08;
          if (toy.type === 'ball' && Math.abs(toy.vy) > 0.6) {
            toy.vy = -toy.vy * 0.45;
          } else {
            toy.vy = 0;
            toy.landed = true;
          }
        }
      }

      for (const [id, ctrl] of this.dogs) {
        if (!ctrl.root.visible) continue;
        const d = Math.hypot(
          ctrl.root.position.x - toy.mesh.position.x,
          ctrl.root.position.z - toy.mesh.position.z
        );
        if (d < 0.28 && toy.mesh.position.y < 0.3) {
          const type = toy.type;
          toy.mesh.removeFromParent();
          this.activeToy = null;
          ctrl.triggerEat();
          this.emitProjectedParticles(ctrl.root.position, id);
          this.callbacks.onToyCatch(type);
          break;
        }
      }
    }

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
