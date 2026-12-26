import * as THREE from 'three';
import { createStudioEnv, disposeObject3D, loadGlbClone } from '../../sdk/threeUtils';

export type StackThemeId = 'pastel-sky' | 'neon-cyber' | 'sweet-cake';

export interface StackSlabData {
  x: number;
  z: number;
  w: number;
  d: number;
  hue: number;
  layer: number;
}

export interface StackChunkData {
  x: number;
  z: number;
  w: number;
  d: number;
  yOffset: number;
  rot: number;
  axis: 'x' | 'z';
  hue: number;
  layer: number;
  alpha: number;
}

export interface StackWaveData {
  x: number;
  z: number;
  w: number;
  d: number;
  layer: number;
  life: number;
  maxLife: number;
}

export interface StackRenderSnapshot {
  theme: StackThemeId;
  baseSize: number;
  baseHue: number;
  score: number;
  animTime: number;
  cameraLayer: number;
  towerBounce: number;
  stack: readonly StackSlabData[];
  chunks: readonly StackChunkData[];
  waves: readonly StackWaveData[];
  activeGlider: {
    visible: boolean;
    x: number;
    z: number;
    w: number;
    d: number;
    layer: number;
    hue: number;
  };
  perfectOverlay: {
    timer: number;
    streak: number;
  };
  bonusGem?: { x: number; z: number; layer: number } | null;
  feverMode?: boolean;
}

interface BurstPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  baseScale: number;
  life: number;
  maxLife: number;
  gravity: number;
}

interface SlabPopAnim {
  t: number;
  dur: number;
  isPerfect: boolean;
  isGrowth: boolean;
}

interface SkyProp {
  root: THREE.Group;
  angle: number;
  radius: number;
  baseY: number;
  speed: number;
  bobPhase: number;
  spinSpeed: number;
}

const WORLD_SCALE = 1 / 118;
const SLAB_H_3D = 0.22;

export class StackTowerScene3D {
  private renderer: THREE.WebGLRenderer;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private fillLight: THREE.PointLight;

  private towerGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private skyGroup = new THREE.Group();
  private pedestalSlot = new THREE.Group();

  private slabGeom: THREE.BufferGeometry;
  private ownsSlabGeom = true;
  private stackedMeshes = new Map<number, THREE.Mesh>();
  private slabMatDirty = new Set<number>();
  private slabAnims = new Map<number, SlabPopAnim>();
  private gliderMesh: THREE.Mesh;
  private bonusGemMesh: THREE.Mesh;
  private chunkPool: THREE.Mesh[] = [];
  private wavePool: THREE.Mesh[] = [];
  private particles: BurstPiece[] = [];
  private confettiGeom: THREE.OctahedronGeometry;
  private sparkGeom: THREE.BoxGeometry;
  private sharedParticleMats: THREE.MeshStandardMaterial[] = [];

  private cloudProps: SkyProp[] = [];
  private crystalProps: SkyProp[] = [];
  private pedestalObj: THREE.Group | null = null;
  private pedestalBeacons: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];

  private currentTheme: StackThemeId = 'pastel-sky';
  private width = 320;
  private height = 420;
  private shakeTimer = 0;
  private camPunch = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, initialTheme: StackThemeId) {
    this.currentTheme = initialTheme;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Khronos PBR Neutral keeps vivid saturated colors without ACES pastel washout!
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.96;

    this.scene = new THREE.Scene();
    this.envRT = createStudioEnv(this.renderer);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.15;

    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);

    // Punchy 3-tone directional lighting for crisp bright-left / deep-right face contrast
    this.hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x312e81, 0.56);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfffbeb, 2.05);
    this.keyLight.position.set(6.2, 9.8, 3.2);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(768, 768);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 26;
    const d = 3.2;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0xa855f7, 0.72);
    this.rimLight.position.set(-5.5, 4.2, -5.2);
    this.scene.add(this.rimLight);

    this.fillLight = new THREE.PointLight(0x38bdf8, 0.55, 11);
    this.fillLight.position.set(-2.4, 2.2, 2.8);
    this.scene.add(this.fillLight);

    this.scene.add(this.skyGroup);
    this.scene.add(this.pedestalSlot);
    this.scene.add(this.towerGroup);
    this.scene.add(this.fxGroup);

    // Fallback matches native 0.22 slab height so scale.y is always 1.0!
    this.slabGeom = new THREE.BoxGeometry(1, SLAB_H_3D, 1);
    this.confettiGeom = new THREE.OctahedronGeometry(0.062, 0);
    this.sparkGeom = new THREE.BoxGeometry(0.045, 0.045, 0.045);

    this.gliderMesh = new THREE.Mesh(this.slabGeom, this.createSlabMaterial(325, initialTheme));
    this.gliderMesh.castShadow = true;
    this.gliderMesh.receiveShadow = true;
    this.towerGroup.add(this.gliderMesh);

    // Spinning 3D Golden Bonus Gem hovering every 4th layer!
    this.bonusGemMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.95,
        roughness: 0.14,
        metalness: 0.5,
      }),
    );
    this.bonusGemMesh.visible = false;
    this.fxGroup.add(this.bonusGemMesh);

    // Shared reusable particle materials (ZERO per-particle new MeshStandardMaterial allocations!)
    const palette = [0xfde047, 0xf43f5e, 0x06b6d4, 0x22c55e, 0xffffff, 0xa855f7, 0xf97316];
    this.sharedParticleMats = palette.map(
      (col) =>
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.28,
        }),
    );

    this.applyThemeLighting(initialTheme);
    void this.loadAssets();
  }

  private async loadAssets(): Promise<void> {
    try {
      const [slabScene, pedScene, cloudScene, crystalScene] = await Promise.all([
        loadGlbClone('models/stack-tower/slab_beveled.glb?v=2'),
        loadGlbClone('models/stack-tower/pedestal.glb?v=2'),
        loadGlbClone('models/stack-tower/cloud.glb?v=2'),
        loadGlbClone('models/stack-tower/crystal.glb?v=2'),
      ]);
      if (this.disposed) {
        disposeObject3D(slabScene, false);
        disposeObject3D(pedScene, false);
        disposeObject3D(cloudScene, false);
        disposeObject3D(crystalScene, false);
        return;
      }

      // Extract flat-chamfered slab geometry and ALWAYS normalize its Y height to exact SLAB_H_3D (0.22)
      let extracted: THREE.BufferGeometry | null = null;
      slabScene.traverse((n) => {
        if (!extracted && (n as THREE.Mesh).isMesh) {
          extracted = (n as THREE.Mesh).geometry.clone();
        }
      });
      if (extracted) {
        const geom = extracted as THREE.BufferGeometry;
        geom.computeBoundingBox();
        const bb = geom.boundingBox;
        if (bb) {
          const cx = (bb.min.x + bb.max.x) * 0.5;
          const cy = (bb.min.y + bb.max.y) * 0.5;
          const cz = (bb.min.z + bb.max.z) * 0.5;
          const sx = Math.max(0.001, bb.max.x - bb.min.x);
          const sy = Math.max(0.001, bb.max.y - bb.min.y);
          const sz = Math.max(0.001, bb.max.z - bb.min.z);
          geom.translate(-cx, -cy, -cz);
          geom.scale(1 / sx, SLAB_H_3D / sy, 1 / sz);
          geom.computeVertexNormals();
        }
        const oldGeom = this.slabGeom;
        this.slabGeom = geom;
        this.ownsSlabGeom = true;
        this.gliderMesh.geometry = this.slabGeom;
        for (const m of this.stackedMeshes.values()) m.geometry = this.slabGeom;
        for (const m of this.chunkPool) m.geometry = this.slabGeom;
        oldGeom.dispose();
      }
      disposeObject3D(slabScene, false);

      // Mount Blender Pedestal flush under layer 0 (Y = 0) and collect animated corner beacons
      this.pedestalObj = pedScene;
      this.pedestalBeacons = [];
      pedScene.traverse((n) => {
        if (n.name.startsWith('Beacon_')) {
          this.pedestalBeacons.push({ obj: n, baseY: n.position.y, phase: this.pedestalBeacons.length * 1.5 });
        }
      });
      this.pedestalSlot.add(pedScene);
      this.stylePedestal(this.currentTheme);

      // Floating 3D Blender clouds (Candy Sky & Sugar Cake)
      const cloudCount = 7;
      for (let i = 0; i < cloudCount; i++) {
        const c = i === 0 ? cloudScene : cloudScene.clone(true);
        const s = 0.52 + (i % 3) * 0.22;
        c.scale.setScalar(s);
        c.traverse((n) => {
          if ((n as THREE.Mesh).isMesh) {
            const mesh = n as THREE.Mesh;
            mesh.castShadow = false;
            mesh.receiveShadow = false;
            mesh.material = new THREE.MeshStandardMaterial({
              color: 0xffffff,
              roughness: 0.72,
              metalness: 0.0,
              transparent: true,
              opacity: 0.92,
            });
          }
        });
        this.skyGroup.add(c);
        this.cloudProps.push({
          root: c,
          angle: (i / cloudCount) * Math.PI * 2 + 0.3,
          radius: 2.5 + (i % 3) * 0.75,
          baseY: -0.5 + i * 0.85,
          speed: 0.12 + (i % 3) * 0.04,
          bobPhase: i * 1.4,
          spinSpeed: 0.06,
        });
      }

      // Floating 3D Blender neon crystals (Neon Prism theme)
      const crysCount = 7;
      for (let i = 0; i < crysCount; i++) {
        const cr = i === 0 ? crystalScene : crystalScene.clone(true);
        const s = 0.44 + (i % 3) * 0.16;
        cr.scale.setScalar(s);
        cr.traverse((n) => {
          if ((n as THREE.Mesh).isMesh) {
            (n as THREE.Mesh).castShadow = false;
          }
        });
        this.skyGroup.add(cr);
        this.crystalProps.push({
          root: cr,
          angle: (i / crysCount) * Math.PI * 2 + 0.6,
          radius: 2.4 + (i % 3) * 0.65,
          baseY: -0.4 + i * 0.82,
          speed: 0.16 + (i % 3) * 0.05,
          bobPhase: i * 1.9,
          spinSpeed: 0.7 + (i % 2) * 0.35,
        });
      }

      this.updateSkyVisibility(this.currentTheme);
    } catch (err) {
      console.warn('[StackTower3D] Asset load fallback active:', err);
    }
  }

  private createSlabMaterial(hue: number, theme: StackThemeId): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xff4d8d,
      emissive: 0x000000,
      emissiveIntensity: 1.0,
      roughness: 0.28,
      metalness: 0.05,
    });
    this.updateSlabMaterial(mat, hue, theme, 1, 0);
    return mat;
  }

  private updateSlabMaterial(
    mat: THREE.MeshStandardMaterial,
    hue: number,
    theme: StackThemeId,
    alpha = 1,
    flashAmt = 0,
  ): void {
    const h = (((hue % 360) + 360) % 360) / 360;
    if (theme === 'neon-cyber') {
      mat.color.setHSL(h, 0.98, 0.48);
      mat.emissive.copy(mat.color).multiplyScalar(0.32 + flashAmt * 0.85);
      if (flashAmt > 0.01) mat.emissive.lerp(new THREE.Color(0xffffff), flashAmt * 0.5);
      mat.roughness = 0.22;
      mat.metalness = 0.18;
    } else if (theme === 'sweet-cake') {
      mat.color.setHSL(h, 0.94, 0.48);
      mat.emissive.copy(mat.color).multiplyScalar(0.08 + flashAmt * 0.7);
      if (flashAmt > 0.01) mat.emissive.lerp(new THREE.Color(0xfef08a), flashAmt * 0.6);
      mat.roughness = 0.3;
      mat.metalness = 0.03;
    } else {
      // Candy Pop — rich, vibrant jewel-candy saturation (zero pastel bleaching!)
      mat.color.setHSL(h, 0.94, 0.47);
      mat.emissive.copy(mat.color).multiplyScalar(0.09 + flashAmt * 0.75);
      if (flashAmt > 0.01) mat.emissive.lerp(new THREE.Color(0xfef08a), flashAmt * 0.55);
      mat.roughness = 0.26;
      mat.metalness = 0.04;
    }
    mat.transparent = alpha < 0.999;
    mat.opacity = alpha;
  }

  private stylePedestal(theme: StackThemeId): void {
    if (!this.pedestalObj) return;
    this.pedestalObj.traverse((n) => {
      if (!(n as THREE.Mesh).isMesh) return;
      const mat = (n as THREE.Mesh).material as THREE.MeshStandardMaterial;
      if (!mat) return;
      if (mat.name === 'PedestalBody') {
        mat.color.set(theme === 'neon-cyber' ? 0x171b3d : theme === 'sweet-cake' ? 0xfef3c7 : 0xe2e8f0);
        mat.roughness = 0.42;
      } else if (mat.name === 'PedestalBase') {
        mat.color.set(theme === 'neon-cyber' ? 0x0c0f28 : theme === 'sweet-cake' ? 0xfb923c : 0x6366f1);
        mat.roughness = 0.46;
      } else if (mat.name === 'PedestalTrim') {
        mat.color.set(theme === 'neon-cyber' ? 0x06b6d4 : theme === 'sweet-cake' ? 0xd97706 : 0xf59e0b);
        mat.metalness = 0.72;
        mat.roughness = 0.24;
      } else if (mat.name === 'PedestalGlow') {
        const glowCol = theme === 'neon-cyber' ? 0xf43f5e : theme === 'sweet-cake' ? 0xf97316 : 0x06b6d4;
        mat.color.set(glowCol);
        mat.emissive?.set(glowCol);
        mat.emissiveIntensity = theme === 'neon-cyber' ? 2.6 : 1.5;
      }
    });
  }

  private updateSkyVisibility(theme: StackThemeId): void {
    const isNeon = theme === 'neon-cyber';
    for (const c of this.cloudProps) {
      c.root.visible = !isNeon;
      if (!isNeon) {
        c.root.traverse((n) => {
          if ((n as THREE.Mesh).isMesh) {
            const m = (n as THREE.Mesh).material as THREE.MeshStandardMaterial;
            m.color.set(theme === 'sweet-cake' ? 0xfff7ed : 0xffffff);
          }
        });
      }
    }
    for (const cr of this.crystalProps) {
      cr.root.visible = isNeon;
    }
  }

  private applyThemeLighting(theme: StackThemeId): void {
    if (theme === 'neon-cyber') {
      this.scene.environmentIntensity = 0.22;
      this.hemiLight.color.set(0x818cf8);
      this.hemiLight.groundColor.set(0x090b1a);
      this.hemiLight.intensity = 0.55;
      this.keyLight.color.set(0xe0f2fe);
      this.keyLight.intensity = 1.85;
      this.rimLight.color.set(0xf43f5e);
      this.rimLight.intensity = 1.45;
      this.fillLight.color.set(0x06b6d4);
      this.fillLight.intensity = 1.3;
      this.renderer.toneMappingExposure = 1.02;
    } else if (theme === 'sweet-cake') {
      this.scene.environmentIntensity = 0.14;
      this.hemiLight.color.set(0xfffbeb);
      this.hemiLight.groundColor.set(0x9a3412);
      this.hemiLight.intensity = 0.58;
      this.keyLight.color.set(0xfff3d6);
      this.keyLight.intensity = 2.05;
      this.rimLight.color.set(0xf97316);
      this.rimLight.intensity = 0.78;
      this.fillLight.color.set(0xf472b6);
      this.fillLight.intensity = 0.5;
      this.renderer.toneMappingExposure = 0.96;
    } else {
      this.scene.environmentIntensity = 0.14;
      this.hemiLight.color.set(0xf0f9ff);
      this.hemiLight.groundColor.set(0x3730a3);
      this.hemiLight.intensity = 0.56;
      this.keyLight.color.set(0xfffef7);
      this.keyLight.intensity = 2.05;
      this.rimLight.color.set(0xec4899);
      this.rimLight.intensity = 0.72;
      this.fillLight.color.set(0x38bdf8);
      this.fillLight.intensity = 0.45;
      this.renderer.toneMappingExposure = 0.96;
    }
    this.stylePedestal(theme);
    this.updateSkyVisibility(theme);
  }

  /**
   * Triggers a juicy squash-and-stretch elastic landing pop on a newly placed slab.
   */
  public triggerSlabPop(layer: number, isPerfect: boolean, isGrowth = false): void {
    this.slabAnims.set(layer, {
      t: 0,
      dur: isPerfect ? 0.42 : 0.28,
      isPerfect,
      isGrowth,
    });
    if (isPerfect) {
      this.camPunch = isGrowth ? 1.0 : 0.65;
    }
  }

  /**
   * Spawns crisp glowing shear sparks + subtle micro-shake when slicing an overhang.
   */
  public triggerSliceImpact(x: number, z: number, layer: number, _hue: number): void {
    this.shakeTimer = 0.18;
    const ox = x * WORLD_SCALE;
    const oz = z * WORLD_SCALE;
    const oy = (layer + 0.5) * SLAB_H_3D;

    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 0.9 + Math.random() * 1.6;
      const mat = this.sharedParticleMats[i % this.sharedParticleMats.length];
      const baseScale = 0.55 + Math.random() * 0.85;
      const mesh = new THREE.Mesh(this.sparkGeom, mat);
      mesh.position.set(ox + (Math.random() - 0.5) * 0.22, oy, oz + (Math.random() - 0.5) * 0.22);
      mesh.scale.setScalar(baseScale);
      this.fxGroup.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, 0.9 + Math.random() * 1.4, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16,
        ),
        baseScale,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.2,
        gravity: 6.4,
      });
    }
  }

  public spawnPerfectBurst(x: number, z: number, layer: number, isGrowth = false): void {
    const originY = (layer + 0.95) * SLAB_H_3D;
    const ox = x * WORLD_SCALE;
    const oz = z * WORLD_SCALE;
    const count = isGrowth ? 34 : 24;

    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
      const spd = (isGrowth ? 1.55 : 1.25) + Math.random() * 2.1;
      const mat = this.sharedParticleMats[i % this.sharedParticleMats.length];
      const baseScale = 0.65 + Math.random() * 0.85;
      const mesh = new THREE.Mesh(this.confettiGeom, mat);
      mesh.position.set(ox + Math.cos(a) * 0.36, originY, oz + Math.sin(a) * 0.36);
      mesh.scale.setScalar(baseScale);
      this.fxGroup.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(a) * spd, (isGrowth ? 2.1 : 1.55) + Math.random() * 1.8, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        ),
        baseScale,
        life: 0,
        maxLife: 0.78 + Math.random() * 0.28,
        gravity: 5.5,
      });
    }
  }

  public resetTower(): void {
    for (const mesh of this.stackedMeshes.values()) {
      this.towerGroup.remove(mesh);
      (mesh.material as THREE.Material).dispose();
    }
    this.stackedMeshes.clear();
    this.slabMatDirty.clear();
    this.slabAnims.clear();

    for (const c of this.particles) {
      this.fxGroup.remove(c.mesh);
    }
    this.particles = [];
    this.shakeTimer = 0;
    this.camPunch = 0;
  }

  public resize(width: number, height: number): void {
    this.width = Math.max(240, Math.floor(width));
    this.height = Math.max(260, Math.floor(height));
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();
  }

  public render(snap: StackRenderSnapshot, dt: number): void {
    if (this.disposed) return;

    let themeChanged = false;
    if (snap.theme !== this.currentTheme) {
      this.currentTheme = snap.theme;
      this.applyThemeLighting(snap.theme);
      themeChanged = true;
    }

    const pedScale = snap.baseSize * WORLD_SCALE;
    this.pedestalSlot.scale.set(pedScale, 1, pedScale);

    // Living pedestal beacons gentle bobbing
    for (const b of this.pedestalBeacons) {
      b.obj.position.y = b.baseY + Math.sin(snap.animTime * 2.6 + b.phase) * 0.025;
      b.obj.rotation.y += dt * 1.4;
    }

    // 1. Sync stacked tower slabs + elastic squash-and-stretch pop animations (dirty-flagged material updates!)
    const minLayer = Math.max(0, snap.stack.length - 34);
    const activeLayers = new Set<number>();
    for (let i = minLayer; i < snap.stack.length; i++) {
      const s = snap.stack[i];
      activeLayers.add(s.layer);
      let mesh = this.stackedMeshes.get(s.layer);
      let needsMatUpdate = themeChanged || this.slabMatDirty.has(s.layer);
      if (!mesh) {
        mesh = new THREE.Mesh(this.slabGeom, this.createSlabMaterial(s.hue, snap.theme));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.towerGroup.add(mesh);
        this.stackedMeshes.set(s.layer, mesh);
        needsMatUpdate = false;
      }

      let popXZ = 1;
      let popY = 1;
      let flashAmt = 0;
      const anim = this.slabAnims.get(s.layer);
      if (anim) {
        anim.t += dt;
        const p = Math.min(1, anim.t / anim.dur);
        const env = Math.pow(1 - p, 2);
        const osc = Math.sin(p * Math.PI * 2.5);
        const amp = anim.isGrowth ? 0.16 : anim.isPerfect ? 0.12 : 0.085;
        popY = 1 - env * osc * amp * 2.1;
        popXZ = 1 + env * osc * amp;
        if (anim.isPerfect) {
          flashAmt = Math.max(0, 1 - p * 1.4);
          needsMatUpdate = true;
        }
        if (p >= 1) {
          this.slabAnims.delete(s.layer);
          this.slabMatDirty.add(s.layer);
        }
      }

      mesh.position.set(s.x * WORLD_SCALE, (s.layer + 0.5) * SLAB_H_3D, s.z * WORLD_SCALE);
      mesh.scale.set(s.w * WORLD_SCALE * popXZ, popY, s.d * WORLD_SCALE * popXZ);
      if (needsMatUpdate) {
        this.updateSlabMaterial(mesh.material as THREE.MeshStandardMaterial, s.hue, snap.theme, 1, flashAmt);
        if (!anim) this.slabMatDirty.delete(s.layer);
      }
    }
    for (const [layer, mesh] of this.stackedMeshes.entries()) {
      if (!activeLayers.has(layer)) {
        this.towerGroup.remove(mesh);
        (mesh.material as THREE.Material).dispose();
        this.stackedMeshes.delete(layer);
        this.slabAnims.delete(layer);
        this.slabMatDirty.delete(layer);
      }
    }

    // 2. Sync active gliding 3D slab (rainbow fever shimmer + hover breathing)
    const ag = snap.activeGlider;
    this.gliderMesh.visible = ag.visible;
    if (ag.visible) {
      const hover = Math.sin(snap.animTime * 6.5) * 0.008;
      this.gliderMesh.position.set(ag.x * WORLD_SCALE, (ag.layer + 0.5) * SLAB_H_3D + hover, ag.z * WORLD_SCALE);
      this.gliderMesh.scale.set(ag.w * WORLD_SCALE, 1, ag.d * WORLD_SCALE);
      const gliderHue = snap.feverMode ? (snap.animTime * 220) % 360 : ag.hue;
      const gliderFlash = snap.feverMode ? 0.35 + 0.2 * Math.sin(snap.animTime * 12) : 0.08;
      this.updateSlabMaterial(this.gliderMesh.material as THREE.MeshStandardMaterial, gliderHue, snap.theme, 1, gliderFlash);
    }

    // 2.5 Floating Spinning 3D Bonus Gem!
    if (snap.bonusGem && ag.visible) {
      this.bonusGemMesh.visible = true;
      this.bonusGemMesh.position.set(
        snap.bonusGem.x * WORLD_SCALE,
        (snap.bonusGem.layer + 0.85) * SLAB_H_3D + Math.sin(snap.animTime * 5.2) * 0.05,
        snap.bonusGem.z * WORLD_SCALE,
      );
      this.bonusGemMesh.rotation.y = snap.animTime * 3.4;
      this.bonusGemMesh.rotation.x = Math.sin(snap.animTime * 2.5) * 0.25;
    } else {
      this.bonusGemMesh.visible = false;
    }

    // 3. Sync tumbling 3D sliced chunks (scale.y = 1.0 since geometry is natively 0.22 tall!)
    while (this.chunkPool.length < snap.chunks.length) {
      const m = new THREE.Mesh(this.slabGeom, this.createSlabMaterial(0, snap.theme));
      m.castShadow = true;
      m.receiveShadow = false;
      this.fxGroup.add(m);
      this.chunkPool.push(m);
    }
    for (let i = 0; i < this.chunkPool.length; i++) {
      const mesh = this.chunkPool[i];
      const ch = snap.chunks[i];
      if (!ch) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(
        ch.x * WORLD_SCALE,
        (ch.layer + 0.5) * SLAB_H_3D - ch.yOffset * WORLD_SCALE * 1.15,
        ch.z * WORLD_SCALE,
      );
      mesh.scale.set(Math.max(0.03, ch.w * WORLD_SCALE), 1, Math.max(0.03, ch.d * WORLD_SCALE));
      if (ch.axis === 'x') {
        mesh.rotation.set(0, 0, -ch.rot);
      } else {
        mesh.rotation.set(ch.rot, 0, 0);
      }
      this.updateSlabMaterial(mesh.material as THREE.MeshStandardMaterial, ch.hue, snap.theme, ch.alpha, 0);
    }

    // 4. Dual staggered expanding 3D perfect shockwave rings
    const neededWaves = snap.waves.length * 2;
    while (this.wavePool.length < neededWaves) {
      const g = new THREE.RingGeometry(0.66, 0.78, 4);
      g.rotateX(-Math.PI / 2);
      g.rotateY(Math.PI / 4);
      const isOuter = this.wavePool.length % 2 === 1;
      const mat = new THREE.MeshBasicMaterial({
        color: isOuter ? 0xffffff : 0xfde047,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const m = new THREE.Mesh(g, mat);
      this.fxGroup.add(m);
      this.wavePool.push(m);
    }
    for (let i = 0; i < this.wavePool.length; i++) {
      const mesh = this.wavePool[i];
      const wv = snap.waves[Math.floor(i / 2)];
      if (!wv) {
        mesh.visible = false;
        continue;
      }
      const isOuter = i % 2 === 1;
      const rawT = wv.life / wv.maxLife;
      const t = isOuter ? Math.max(0, (rawT - 0.12) / 0.88) : rawT;
      if (t <= 0) {
        mesh.visible = false;
        continue;
      }
      const grow = 1 + t * (isOuter ? 1.15 : 0.78);
      mesh.visible = true;
      mesh.position.set(wv.x * WORLD_SCALE, (wv.layer + (isOuter ? 1.05 : 0.92)) * SLAB_H_3D, wv.z * WORLD_SCALE);
      mesh.scale.set(wv.w * WORLD_SCALE * grow, 1, wv.d * WORLD_SCALE * grow);
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - t) * (isOuter ? 0.75 : 0.98));
    }

    // 5. Update 3D confetti & slice spark particles (shared materials + shrink-out — zero material churn!)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      const scaleFrac = Math.max(0.01, 1 - p.life / p.maxLife);
      p.mesh.scale.setScalar(p.baseScale * scaleFrac);
    }

    // 6. Camera climb + micro-shake + Perfect punch zoom!
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.camPunch > 0) this.camPunch = Math.max(0, this.camPunch - dt * 3.8);

    const topSlab = snap.stack[snap.stack.length - 1];
    const focusX = (topSlab?.x ?? 0) * WORLD_SCALE * 0.35;
    const focusZ = (topSlab?.z ?? 0) * WORLD_SCALE * 0.35;
    const bounce = Math.sin(snap.towerBounce * Math.PI) * 0.06;
    const targetY = (snap.cameraLayer + 0.55) * SLAB_H_3D - bounce;

    const aspect = this.width / Math.max(1, this.height);
    const portraitBoost = aspect < 0.78 ? 0.78 / Math.max(0.45, aspect) : 1.0;
    const punchZoom = Math.sin(this.camPunch * Math.PI) * 0.22;
    const dist = 4.85 * Math.min(1.42, portraitBoost) - punchZoom;
    const sway = Math.sin(snap.animTime * 0.38) * 0.14;

    const shakeMag = this.shakeTimer * 0.22;
    const sx = shakeMag > 0 ? Math.sin(snap.animTime * 95) * shakeMag : 0;
    const sy = shakeMag > 0 ? Math.cos(snap.animTime * 115) * shakeMag : 0;

    this.camera.position.set(
      focusX + dist * Math.cos(Math.PI / 4 + sway * 0.18) + sx,
      targetY + dist * 0.6 + sy,
      focusZ + dist * Math.sin(Math.PI / 4 + sway * 0.18),
    );
    this.camera.lookAt(focusX, targetY - 0.18, focusZ);

    this.keyLight.position.set(focusX + 5.8, targetY + 7.2, focusZ + 2.8);
    this.keyLight.target.position.set(focusX, targetY, focusZ);
    this.keyLight.target.updateMatrixWorld();
    this.fillLight.position.set(focusX - 2.4, targetY + 1.2, focusZ + 2.8);

    // 7. Orbiting parallax clouds & neon crystals
    const skyList = snap.theme === 'neon-cyber' ? this.crystalProps : this.cloudProps;
    for (const sp of skyList) {
      const a = sp.angle + snap.animTime * sp.speed;
      const wrapSpan = 6.2;
      const relY = ((((sp.baseY - targetY * 0.55) % wrapSpan) + wrapSpan) % wrapSpan) - wrapSpan * 0.45;
      sp.root.position.set(
        focusX + Math.cos(a) * sp.radius,
        targetY + relY + Math.sin(snap.animTime * 1.1 + sp.bobPhase) * 0.12,
        focusZ + Math.sin(a) * sp.radius - 0.6,
      );
      sp.root.rotation.y += sp.spinSpeed * dt;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.disposed = true;
    this.resetTower();

    for (const m of this.chunkPool) {
      this.fxGroup.remove(m);
      (m.material as THREE.Material).dispose();
    }
    this.chunkPool = [];

    for (const m of this.wavePool) {
      this.fxGroup.remove(m);
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    }
    this.wavePool = [];

    this.towerGroup.remove(this.gliderMesh);
    (this.gliderMesh.material as THREE.Material).dispose();
    this.fxGroup.remove(this.bonusGemMesh);
    this.bonusGemMesh.geometry.dispose();
    (this.bonusGemMesh.material as THREE.Material).dispose();
    for (const m of this.sharedParticleMats) m.dispose();
    this.sharedParticleMats = [];

    if (this.ownsSlabGeom) {
      this.slabGeom.dispose();
    }
    this.confettiGeom.dispose();
    this.sparkGeom.dispose();

    if (this.pedestalObj) {
      disposeObject3D(this.pedestalObj, false);
      this.pedestalObj = null;
    }
    for (const c of this.cloudProps) disposeObject3D(c.root, false);
    for (const cr of this.crystalProps) disposeObject3D(cr.root, false);
    this.cloudProps = [];
    this.crystalProps = [];
    this.pedestalBeacons = [];

    this.envRT.dispose();
    this.renderer.dispose();
  }
}
