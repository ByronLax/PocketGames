import * as THREE from 'three';
import { createStudioEnv, disposeObject3D, loadGlbClone } from '../../sdk/threeUtils';
import type { ParkingCarDef } from './levels';

export type ParkingThemeId = 'toy-city' | 'harbor' | 'night-drive';

export interface ParkingVehiclePaint {
  base: string;
  accent: string;
  kind: 'sports' | 'sedan' | 'taxi' | 'suv';
}

export interface ParkingCarRenderInfo {
  car: ParkingCarDef;
  paint: ParkingVehiclePaint;
  drawC: number;
  drawR: number;
  braking: boolean;
  selected: boolean;
  bumpOffset: number;
}

export interface ParkingRenderSnapshot {
  theme: ParkingThemeId;
  cars: readonly ParkingCarRenderInfo[];
  exitZoom: number;
  heroClearFrac: number;
}

interface VehicleInstance {
  id: number;
  modelKey: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  taillightMats: THREE.MeshStandardMaterial[];
  headlightMats: THREE.MeshStandardMaterial[];
  beamMesh: THREE.Mesh;
  selectRing: THREE.Mesh;
  lastCoord: number;
  wheelAngle: number;
  pitchTilt: number;
  liftY: number;
  bounceT: number;
  wasSelected: boolean;
}

interface FxParticle3D {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
  growScale: number;
  baseOpacity: number;
}

const MODEL_PATHS: Record<string, string> = {
  sports: 'models/parking-jam/car_sports.glb',
  sedan: 'models/parking-jam/car_sedan.glb',
  taxi: 'models/parking-jam/car_taxi.glb',
  suv: 'models/parking-jam/car_suv.glb',
  bus: 'models/parking-jam/car_bus.glb',
};

function createAsphaltTexture(theme: ParkingThemeId): THREE.CanvasTexture {
  const size = 1024;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d')!;

  const isNight = theme === 'night-drive';
  const isHarbor = theme === 'harbor';

  // Rich high-contrast asphalt gradient (makes vibrant toy cars POP!)
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  if (isNight) {
    grad.addColorStop(0, '#111827');
    grad.addColorStop(1, '#070b14');
  } else if (isHarbor) {
    grad.addColorStop(0, '#1c3552');
    grad.addColorStop(1, '#12243a');
  } else {
    grad.addColorStop(0, '#2e3b4e');
    grad.addColorStop(1, '#1f2937');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle asphalt mineral grain
  for (let i = 0; i < 4200; i++) {
    const x = (i * 2654435761) % size;
    const y = ((i * 2246822519) >>> 0) % size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2.2, 2.2);
  }

  const cell = size / 6;

  // Vivid EXIT lane emerald guide strip + crisp chevrons on Row 2
  ctx.fillStyle = isNight ? 'rgba(16, 185, 129, 0.25)' : 'rgba(16, 185, 129, 0.30)';
  ctx.fillRect(0, 2 * cell + 8, size, cell - 16);

  ctx.strokeStyle = isNight ? '#34d399' : '#6ee7b7';
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let col = 3; col < 6; col++) {
    const ax = (col + 0.5) * cell;
    const ay = 2.5 * cell;
    ctx.beginPath();
    ctx.moveTo(ax - 22, ay - 30);
    ctx.lineTo(ax + 16, ay);
    ctx.lineTo(ax - 22, ay + 30);
    ctx.stroke();
  }

  // Crisp dashed white parking bay lines
  ctx.save();
  ctx.setLineDash([22, 20]);
  ctx.strokeStyle = isNight ? 'rgba(148, 163, 184, 0.32)' : 'rgba(255, 255, 255, 0.30)';
  ctx.lineWidth = 5.5;
  for (let i = 1; i < 6; i++) {
    const p = i * cell;
    ctx.beginPath();
    ctx.moveTo(p, 16);
    ctx.lineTo(p, size - 16);
    ctx.moveTo(16, p);
    ctx.lineTo(size - 16, p);
    ctx.stroke();
  }
  ctx.restore();

  // Vibrant gold / neon cyan safety perimeter stripe
  ctx.strokeStyle = isNight ? '#22d3ee' : '#facc15';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(size - 6, 2 * cell);
  ctx.lineTo(size - 6, 6);
  ctx.lineTo(6, 6);
  ctx.lineTo(6, size - 6);
  ctx.lineTo(size - 6, size - 6);
  ctx.lineTo(size - 6, 3 * cell);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createExitSignTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 96;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#86efac';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 240, 80);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px Nunito, system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 128, 51);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createOuterWorldTexture(theme: ParkingThemeId): THREE.CanvasTexture {
  const size = 1536;
  const cv = document.createElement('canvas');
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext('2d')!;

  // World plane is 38x38 centered at (0,0) so full-bleed mobile & desktop screens never show edges
  const U = size / 38;
  const half = size / 2;
  const wx = (x: number) => half + x * U;
  const wz = (z: number) => half + z * U;

  if (theme === 'harbor') {
    // Rich tropical marina water with soft turquoise depth gradient & coastal ripples
    const waterGrad = ctx.createLinearGradient(0, 0, size, size);
    waterGrad.addColorStop(0, '#0284c7');
    waterGrad.addColorStop(0.5, '#0369a1');
    waterGrad.addColorStop(1, '#075985');
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, 0, size, size);

    // Subtle shimmering harbor wave arcs covering full 38x38 ocean
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.28)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (let r = 0; r < 26; r++) {
      for (let c = 0; c < 18; c++) {
        const rx = ((c * 88 + (r % 2) * 44) % (size - 32)) + 16;
        const ry = r * 58 + 18;
        ctx.beginPath();
        ctx.arc(rx, ry, 18, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      }
    }

    // Wooden marina pier boardwalk apron framing the parking deck
    const px = wx(-4.15);
    const pz = wz(-4.15);
    const pw = 8.3 * U;
    ctx.fillStyle = '#92400e';
    ctx.fillRect(px - 8, pz - 8, pw + 16, pw + 16);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(px, pz, pw, pw);
    ctx.strokeStyle = 'rgba(69, 26, 3, 0.35)';
    ctx.lineWidth = 2;
    for (let y = pz; y < pz + pw; y += 9) {
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px + pw, y);
      ctx.stroke();
    }

    // Connecting marina causeway exit bridge on right (+X)
    ctx.fillStyle = '#1e3a5f';
    ctx.fillRect(wx(3.2), wz(-1.15), 16 * U, 1.3 * U);
    ctx.strokeStyle = '#fde047';
    ctx.setLineDash([16, 14]);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(wx(3.6), wz(-0.5));
    ctx.lineTo(size, wz(-0.5));
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (theme === 'night-drive') {
    // Sleek downtown midnight district with tiled stone plazas & neon boulevard!
    ctx.fillStyle = '#070c18';
    ctx.fillRect(0, 0, size, size);

    // Subtle dark architectural plaza pavers
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= size; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Outer sidewalk promenade halo
    ctx.fillStyle = '#111827';
    ctx.fillRect(wx(-4.2), wz(-4.2), 8.4 * U, 8.4 * U);
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(wx(-4.1), wz(-4.1), 8.2 * U, 8.2 * U);

    // Connecting downtown avenue along right side (X = 4.15..6.45)
    ctx.fillStyle = '#0b1120';
    ctx.fillRect(wx(4.15), 0, 2.3 * U, size);
    ctx.strokeStyle = '#facc15';
    ctx.setLineDash([18, 16]);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(wx(5.3), 0);
    ctx.lineTo(wx(5.3), size);
    ctx.stroke();
    ctx.setLineDash([]);

    // Neon glowing zebra crosswalk stripes across the right avenue at EXIT
    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    for (let k = 0; k < 5; k++) {
      ctx.fillRect(wx(4.32 + k * 0.4), wz(-1.35), 0.22 * U, 0.34 * U);
      ctx.fillRect(wx(4.32 + k * 0.4), wz(0.05), 0.22 * U, 0.34 * U);
    }

    // Glowing pink/cyan park garden beds on west & south boulevards
    ctx.fillStyle = '#0f293a';
    ctx.fillRect(wx(-7.2), wz(-4.0), 2.5 * U, 8.0 * U);
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(wx(-7.2), wz(-4.0), 2.5 * U, 8.0 * U);
  } else {
    // TOY CITY: Manicured sunlit park lawn with mowing stripes, stone paths, & city boulevard!
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, 0, size, size);

    // Subtle crisp lawn-mowing stripes across the full 38x38 park meadow
    ctx.fillStyle = '#16a34a';
    for (let i = -size; i < size * 2; i += 48) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 24, 0);
      ctx.lineTo(i - 360 + 24, size);
      ctx.lineTo(i - 360, size);
      ctx.closePath();
      ctx.fill();
    }

    // Warm cream stone pedestrian plaza / walkway surrounding the parking lot
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(wx(-4.15), wz(-4.15), 8.3 * U, 8.3 * U);
    ctx.strokeStyle = 'rgba(120, 113, 108, 0.22)';
    ctx.lineWidth = 1.8;
    for (let x = wx(-4.15); x <= wx(4.15); x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, wz(-4.15));
      ctx.lineTo(x, wz(4.15));
      ctx.stroke();
    }
    for (let y = wz(-4.15); y <= wz(4.15); y += 20) {
      ctx.beginPath();
      ctx.moveTo(wx(-4.15), y);
      ctx.lineTo(wx(4.15), y);
      ctx.stroke();
    }

    // Connecting 2-lane Toy City Boulevard running along right side (X = 4.15..6.45)
    ctx.fillStyle = '#334155';
    ctx.fillRect(wx(4.15), 0, 2.3 * U, size);
    // White avenue shoulder lines
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(wx(4.24), 0, 3.5, size);
    ctx.fillRect(wx(6.35), 0, 3.5, size);
    // Dashed yellow center divider
    ctx.strokeStyle = '#facc15';
    ctx.setLineDash([18, 16]);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(wx(5.3), 0);
    ctx.lineTo(wx(5.3), size);
    ctx.stroke();
    ctx.setLineDash([]);

    // Crisp white pedestrian zebra crosswalks bracketing the EXIT intersection
    ctx.fillStyle = '#f8fafc';
    for (let k = 0; k < 5; k++) {
      ctx.fillRect(wx(4.36 + k * 0.39), wz(-1.42), 0.22 * U, 0.36 * U);
      ctx.fillRect(wx(4.36 + k * 0.39), wz(0.08), 0.22 * U, 0.36 * U);
    }

    // Cozy park walking path running along bottom park lawn (Z = 4.75..5.47)
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, wz(4.75), wx(4.15), 0.72 * U);
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, wz(4.75), wx(4.15), 0.72 * U);

    // Cheerful tiny painted wildflower clusters on the lawn
    const flowerCols = ['#fef08a', '#f472b6', '#ffffff', '#fb923c'];
    for (let i = 0; i < 160; i++) {
      const fx = ((i * 227 + 43) % (size - 40)) + 20;
      const fy = ((i * 353 + 71) % (size - 40)) + 20;
      if (fx > wx(-4.3) && fx < wx(6.6) && fy > wz(-4.3) && fy < wz(4.3)) continue;
      if (fx > wx(4.0) && fx < wx(6.6)) continue;
      if (fy > wz(4.65) && fy < wz(5.55) && fx < wx(4.2)) continue;
      ctx.fillStyle = flowerCols[i % flowerCols.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createHeadlightBeamTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 128;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  for (const cy of [38, 90]) {
    const grad = ctx.createRadialGradient(8, cy, 4, 115, cy, 148);
    grad.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
    grad.addColorStop(0.45, 'rgba(254, 240, 138, 0.35)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, cy - 12);
    ctx.lineTo(256, cy - 52);
    ctx.lineTo(256, cy + 52);
    ctx.lineTo(0, cy + 12);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class ParkingJamScene3D {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private envRT: THREE.WebGLRenderTarget;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private lampLights: THREE.PointLight[] = [];

  private worldGroup = new THREE.Group();
  private lotGroup = new THREE.Group();
  private propsGroup = new THREE.Group();
  private carsGroup = new THREE.Group();
  private fxGroup = new THREE.Group();

  private asphaltMesh: THREE.Mesh;
  private asphaltTex: THREE.CanvasTexture;
  private outerWorldTex: THREE.CanvasTexture;
  private exitApronMesh: THREE.Mesh;
  private outerGroundMesh: THREE.Mesh;
  private curbMeshes: THREE.Mesh[] = [];
  private exitSignTex: THREE.CanvasTexture;
  private beamTex: THREE.CanvasTexture;

  private gateArm: THREE.Object3D | null = null;
  private gateBeaconMat: THREE.MeshStandardMaterial | null = null;
  private gateOpenCurrent = 0;
  private lampBulbs: THREE.MeshStandardMaterial[] = [];
  private treeRoots: { obj: THREE.Object3D; phase: number }[] = [];
  private cityPropsGroup = new THREE.Group();
  private harborPropsGroup = new THREE.Group();
  private buildingWindows: THREE.MeshStandardMaterial[] = [];
  private boatRoots: { obj: THREE.Object3D; baseY: number; phase: number }[] = [];

  private vehicles = new Map<number, VehicleInstance>();
  private loadingIds = new Set<number>();
  private particles: FxParticle3D[] = [];
  private puffGeom = new THREE.SphereGeometry(0.11, 10, 8);
  private sparkGeom = new THREE.OctahedronGeometry(0.065, 0);
  private beamGeom: THREE.PlaneGeometry;

  private raycaster = new THREE.Raycaster();
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.22);
  private pointerNdc = new THREE.Vector2();

  private currentTheme: ParkingThemeId = 'toy-city';
  private texturesTheme: ParkingThemeId | null = null;
  private renderPaused = false;
  private lastSnapshot: ParkingRenderSnapshot | null = null;
  private animRaf: number | null = null;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, initialTheme: ParkingThemeId) {
    this.canvas = canvas;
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
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    // Khronos PBR Neutral preserves bold, juicy toy-city colors without ACES washout!
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.98;

    this.scene = new THREE.Scene();
    this.envRT = createStudioEnv(this.renderer);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.18;

    this.camera = new THREE.PerspectiveCamera(34, 1, 0.2, 60);
    this.camera.position.set(0.65, 11.4, 6.2);
    this.camera.lookAt(0.32, 0.0, 0.02);

    this.hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x15803d, 0.58);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfffbeb, 1.95);
    this.sunLight.position.set(5.5, 11.5, 6.0);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(768, 768);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 26;
    const s = 5.4;
    this.sunLight.shadow.camera.left = -s;
    this.sunLight.shadow.camera.right = s;
    this.sunLight.shadow.camera.top = s;
    this.sunLight.shadow.camera.bottom = -s;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.45);
    this.rimLight.position.set(-6, 5, -5);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);
    this.worldGroup.add(this.lotGroup, this.propsGroup, this.cityPropsGroup, this.harborPropsGroup, this.carsGroup, this.fxGroup);

    this.beamGeom = new THREE.PlaneGeometry(1.32, 0.88);
    this.beamGeom.rotateX(-Math.PI / 2);

    this.exitSignTex = createExitSignTexture();
    this.beamTex = createHeadlightBeamTexture();
    this.asphaltTex = createAsphaltTexture(initialTheme);
    this.outerWorldTex = createOuterWorldTexture(initialTheme);
    this.texturesTheme = initialTheme;

    // 1. Rich textured outer diorama world (38x38 seamless edge-to-edge full-bleed)
    const outerGeo = new THREE.PlaneGeometry(38, 38);
    outerGeo.rotateX(-Math.PI / 2);
    this.outerGroundMesh = new THREE.Mesh(
      outerGeo,
      new THREE.MeshStandardMaterial({ map: this.outerWorldTex, roughness: 0.82, metalness: 0.04 }),
    );
    this.outerGroundMesh.position.y = -0.05;
    this.outerGroundMesh.receiveShadow = true;
    this.lotGroup.add(this.outerGroundMesh);

    // 2. 6x6 Asphalt Parking Lot surface
    const lotGeo = new THREE.PlaneGeometry(6.0, 6.0);
    lotGeo.rotateX(-Math.PI / 2);
    this.asphaltMesh = new THREE.Mesh(
      lotGeo,
      new THREE.MeshStandardMaterial({
        map: this.asphaltTex,
        roughness: 0.78,
        metalness: 0.04,
      }),
    );
    this.asphaltMesh.position.y = 0.0;
    this.asphaltMesh.receiveShadow = true;
    this.lotGroup.add(this.asphaltMesh);

    // 3. Open EXIT roadway asphalt apron
    const apronGeo = new THREE.PlaneGeometry(4.4, 1.04);
    apronGeo.rotateX(-Math.PI / 2);
    this.exitApronMesh = new THREE.Mesh(
      apronGeo,
      new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 }),
    );
    this.exitApronMesh.position.set(5.2, -0.004, -0.5);
    this.exitApronMesh.receiveShadow = true;
    this.lotGroup.add(this.exitApronMesh);

    // 4. Raised 3D Sidewalk Curbs
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, roughness: 0.58, metalness: 0.02 });
    const addCurb = (w: number, h: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), curbMat);
      m.position.set(x, h / 2 - 0.04, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.lotGroup.add(m);
      this.curbMeshes.push(m);
    };
    const cw = 0.46;
    const ch = 0.16;
    addCurb(6.0 + cw * 2, ch, cw, 0, -3 - cw / 2);
    addCurb(6.0 + cw * 2, ch, cw, 0, 3 + cw / 2);
    addCurb(cw, ch, 6.0, -3 - cw / 2, 0);
    addCurb(cw, ch, 1.98, 3 + cw / 2, -2.01);
    addCurb(cw, ch, 2.98, 3 + cw / 2, 1.51);

    this.applyTheme(initialTheme);
    void this.loadDioramaProps();
    this.startAnimLoop();
  }

  private async loadDioramaProps(): Promise<void> {
    try {
      const [
        treeScene,
        lampScene,
        gateScene,
        archScene,
        buildingScene,
        benchScene,
        boatScene,
        coneScene,
      ] = await Promise.all([
        loadGlbClone('models/parking-jam/prop_tree.glb?v=2'),
        loadGlbClone('models/parking-jam/prop_lamp.glb'),
        loadGlbClone('models/parking-jam/prop_gate.glb'),
        loadGlbClone('models/parking-jam/prop_exit_arch.glb'),
        loadGlbClone('models/parking-jam/prop_building.glb'),
        loadGlbClone('models/parking-jam/prop_bush_bench.glb'),
        loadGlbClone('models/parking-jam/prop_boat.glb'),
        loadGlbClone('models/parking-jam/prop_cone.glb'),
      ]);
      if (this.disposed) {
        disposeObject3D(treeScene, false);
        disposeObject3D(lampScene, false);
        disposeObject3D(gateScene, false);
        disposeObject3D(archScene, false);
        disposeObject3D(buildingScene, false);
        disposeObject3D(benchScene, false);
        disposeObject3D(boatScene, false);
        disposeObject3D(coneScene, false);
        return;
      }

      const treeCoords: [number, number, number][] = [
        [-3.32, -3.28, 1.05],
        [3.32, -3.28, 0.96],
        [-3.32, 3.25, 0.98],
        [3.32, 3.25, 1.02],
        [-1.35, -3.32, 0.88],
        [1.45, -3.32, 0.92],
      ];
      treeCoords.forEach(([x, z, s], idx) => {
        const t = idx === 0 ? treeScene : treeScene.clone(true);
        t.position.set(x, 0.11, z);
        t.scale.setScalar(s);
        t.rotation.y = idx * 1.1;
        this.propsGroup.add(t);
        this.treeRoots.push({ obj: t, phase: idx * 1.15 });
      });

      const lampPlacements: [number, number, number][] = [
        [-3.22, -0.5, 0],
        [0.0, -3.22, -Math.PI / 2],
        [3.22, 1.65, Math.PI],
      ];
      lampPlacements.forEach(([x, z, rotY], idx) => {
        const lp = idx === 0 ? lampScene : lampScene.clone(true);
        lp.position.set(x, 0.11, z);
        lp.rotation.y = rotY;
        lp.scale.setScalar(0.95);
        lp.traverse((n) => {
          if ((n as THREE.Mesh).isMesh) {
            const mat = (n as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat && mat.name === 'LampBulb') {
              this.lampBulbs.push(mat);
            }
          }
        });
        this.propsGroup.add(lp);

        const pt = new THREE.PointLight(0xfde047, 0, 8.5, 1.4);
        pt.position.set(x + Math.cos(rotY) * 0.45, 1.55, z - Math.sin(rotY) * 0.45);
        this.propsGroup.add(pt);
        this.lampLights.push(pt);
      });

      gateScene.position.set(3.16, 0.11, -1.04);
      gateScene.traverse((n) => {
        if (n.name === 'GateArm') {
          this.gateArm = n;
        } else if (n.name === 'GateBeacon' && (n as THREE.Mesh).isMesh) {
          this.gateBeaconMat = (n as THREE.Mesh).material as THREE.MeshStandardMaterial;
        }
      });
      this.propsGroup.add(gateScene);

      archScene.position.set(3.48, 0.02, -0.5);
      this.propsGroup.add(archScene);

      const signPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.24),
        new THREE.MeshBasicMaterial({ map: this.exitSignTex }),
      );
      signPlate.position.set(3.37, 1.15, -0.5);
      signPlate.rotation.y = -Math.PI / 2;
      this.propsGroup.add(signPlate);

      // Traffic cones accenting EXIT curb & lot corners
      const coneCoords: [number, number][] = [
        [3.26, 0.14],
        [3.26, -1.24],
        [-3.26, 2.35],
      ];
      coneCoords.forEach(([x, z], idx) => {
        const cn = idx === 0 ? coneScene : coneScene.clone(true);
        cn.position.set(x, 0.11, z);
        this.propsGroup.add(cn);
      });

      // OUTER NEIGHBORHOOD BUILDINGS (Toy City & Night Drive themes)
      const buildingSpecs: { x: number; z: number; rotY: number; scale: number; wall: number; awning: number }[] = [
        { x: -2.45, z: -4.75, rotY: 0, scale: 1.05, wall: 0xfb7185, awning: 0xe11d48 }, // Coral Café
        { x: 0.2, z: -4.85, rotY: 0, scale: 1.12, wall: 0xfbbf24, awning: 0x0284c7 },   // Sunny Bakery
        { x: 2.65, z: -4.72, rotY: 0, scale: 1.0, wall: 0x38bdf8, awning: 0x16a34a },   // Sky Shop
        { x: -4.85, z: -1.65, rotY: Math.PI / 2, scale: 1.02, wall: 0xa78bfa, awning: 0xec4899 }, // Lavender Boutique
        { x: -4.85, z: 1.45, rotY: Math.PI / 2, scale: 0.98, wall: 0x34d399, awning: 0xf97316 },  // Mint Florist
      ];
      buildingSpecs.forEach((bs, idx) => {
        const b = idx === 0 ? buildingScene : buildingScene.clone(true);
        b.position.set(bs.x, -0.04, bs.z);
        b.rotation.y = bs.rotY;
        b.scale.setScalar(bs.scale);
        b.traverse((n) => {
          if ((n as THREE.Mesh).isMesh) {
            const mesh = n as THREE.Mesh;
            const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
            mesh.material = mat;
            if (mat.name === 'BuildingWall') {
              mat.color.set(bs.wall);
            } else if (mat.name === 'AwningPrimary') {
              mat.color.set(bs.awning);
            } else if (mat.name === 'BuildingWindow') {
              this.buildingWindows.push(mat);
            }
          }
        });
        this.cityPropsGroup.add(b);
      });

      // PARK BENCH & FLOWER BUSH VIGNETTES framing the south & west park borders
      const benchSpecs: [number, number, number][] = [
        [-1.4, 4.18, Math.PI],
        [1.4, 4.18, Math.PI],
        [-4.15, 3.2, Math.PI / 2],
      ];
      benchSpecs.forEach(([x, z, rotY], idx) => {
        const bn = idx === 0 ? benchScene : benchScene.clone(true);
        bn.position.set(x, -0.03, z);
        bn.rotation.y = rotY;
        bn.scale.setScalar(0.95);
        this.cityPropsGroup.add(bn);
      });

      // HARBOR SAILBOATS gently bobbing on the water border (Harbor Marina theme!)
      const boatSpecs: [number, number, number, number][] = [
        [-5.1, -2.1, 0.45, 1.08],
        [-4.95, 2.5, -0.35, 0.96],
        [1.1, -5.0, 0.15, 1.05],
        [-1.8, 5.05, 2.85, 1.0],
      ];
      boatSpecs.forEach(([x, z, rotY, sc], idx) => {
        const bt = idx === 0 ? boatScene : boatScene.clone(true);
        bt.position.set(x, -0.04, z);
        bt.rotation.y = rotY;
        bt.scale.setScalar(sc);
        this.harborPropsGroup.add(bt);
        this.boatRoots.push({ obj: bt, baseY: -0.04, phase: idx * 1.7 });
      });

      this.syncThemeProps(this.currentTheme);
      this.renderer.shadowMap.needsUpdate = true;
    } catch (err) {
      console.warn('[ParkingJam3D] Diorama prop load warning:', err);
    }
  }

  private syncThemeProps(theme: ParkingThemeId): void {
    const isNight = theme === 'night-drive';
    const isHarbor = theme === 'harbor';
    this.cityPropsGroup.visible = !isHarbor;
    this.harborPropsGroup.visible = isHarbor;

    for (const mat of this.lampBulbs) {
      mat.emissiveIntensity = isNight ? 4.2 : 0.25;
    }
    for (const pt of this.lampLights) {
      pt.intensity = isNight ? 6.5 : 0.0;
    }
    for (const wmat of this.buildingWindows) {
      wmat.emissive?.set(isNight ? 0xfbbf24 : 0x38bdf8);
      wmat.emissiveIntensity = isNight ? 2.4 : 0.05;
      wmat.color.set(isNight ? 0xfef08a : 0x38bdf8);
    }
  }

  private applyTheme(theme: ParkingThemeId): void {
    this.currentTheme = theme;
    const isNight = theme === 'night-drive';
    const isHarbor = theme === 'harbor';

    if (this.texturesTheme !== theme) {
      this.asphaltTex.dispose();
      this.asphaltTex = createAsphaltTexture(theme);
      const aMat = this.asphaltMesh.material as THREE.MeshStandardMaterial;
      aMat.map = this.asphaltTex;
      aMat.needsUpdate = true;

      this.outerWorldTex.dispose();
      this.outerWorldTex = createOuterWorldTexture(theme);
      this.texturesTheme = theme;
    }
    const gMat = this.outerGroundMesh.material as THREE.MeshStandardMaterial;
    gMat.map = this.outerWorldTex;
    gMat.color.set(0xffffff);
    gMat.roughness = isHarbor ? 0.28 : isNight ? 0.78 : 0.85;
    gMat.metalness = isHarbor ? 0.14 : isNight ? 0.08 : 0.02;
    gMat.needsUpdate = true;
    this.renderer.shadowMap.needsUpdate = true;

    (this.exitApronMesh.material as THREE.MeshStandardMaterial).color.set(
      isNight ? 0x0b1120 : isHarbor ? 0x132840 : 0x243040,
    );

    const curbColor = isHarbor ? 0xd97706 : isNight ? 0x1e293b : 0xdbe4ee;
    for (const cm of this.curbMeshes) {
      (cm.material as THREE.MeshStandardMaterial).color.set(curbColor);
    }

    const bgCol = isNight ? 0x070c18 : isHarbor ? 0x0369a1 : 0x16a34a;
    this.scene.background = new THREE.Color(bgCol);

    if (isNight) {
      this.scene.environmentIntensity = 0.1;
      this.hemiLight.color.set(0x312e81);
      this.hemiLight.groundColor.set(0x030712);
      this.hemiLight.intensity = 0.35;
      this.sunLight.color.set(0x60a5fa);
      this.sunLight.intensity = 0.52;
      this.rimLight.color.set(0x06b6d4);
      this.rimLight.intensity = 0.65;
      this.renderer.toneMappingExposure = 1.05;
    } else if (isHarbor) {
      this.scene.environmentIntensity = 0.2;
      this.hemiLight.color.set(0xe0f2fe);
      this.hemiLight.groundColor.set(0x075985);
      this.hemiLight.intensity = 0.56;
      this.sunLight.color.set(0xfff7ed);
      this.sunLight.intensity = 1.9;
      this.rimLight.color.set(0x38bdf8);
      this.rimLight.intensity = 0.48;
      this.renderer.toneMappingExposure = 0.96;
    } else {
      this.scene.environmentIntensity = 0.18;
      this.hemiLight.color.set(0xf0f9ff);
      this.hemiLight.groundColor.set(0x166534);
      this.hemiLight.intensity = 0.56;
      this.sunLight.color.set(0xfffbeb);
      this.sunLight.intensity = 1.92;
      this.rimLight.color.set(0x60a5fa);
      this.rimLight.intensity = 0.42;
      this.renderer.toneMappingExposure = 0.96;
    }

    this.syncThemeProps(theme);
  }

  private getModelKey(info: ParkingCarRenderInfo): string {
    if (info.car.len >= 3) return 'bus';
    if (info.car.hero || info.paint.kind === 'sports') return 'sports';
    if (info.paint.kind === 'taxi') return 'taxi';
    if (info.paint.kind === 'suv') return 'suv';
    return 'sedan';
  }

  private async ensureVehicle(info: ParkingCarRenderInfo): Promise<void> {
    const id = info.car.id;
    const modelKey = this.getModelKey(info);
    if (this.vehicles.has(id) || this.loadingIds.has(id)) return;
    this.loadingIds.add(id);

    try {
      const glb = await loadGlbClone(MODEL_PATHS[modelKey]);
      this.loadingIds.delete(id);
      if (this.disposed) {
        disposeObject3D(glb, false);
        return;
      }
      if (this.lastSnapshot && !this.lastSnapshot.cars.some((c) => c.car.id === id)) {
        disposeObject3D(glb, false);
        return;
      }

      const root = new THREE.Group();
      root.userData.carId = id;
      const bodyGroup = new THREE.Group();
      glb.scale.set(0.95, 0.98, 0.96);
      bodyGroup.add(glb);
      root.add(bodyGroup);

      const wheels: THREE.Object3D[] = [];
      const taillightMats: THREE.MeshStandardMaterial[] = [];
      const headlightMats: THREE.MeshStandardMaterial[] = [];

      // Rich vibrant toy-lacquer pigment (deepened slightly so highlights never wash it out)
      const paintCol = new THREE.Color(info.paint.base);
      glb.traverse((n) => {
        n.userData.carId = id;
        if (n.name.startsWith('Wheel_')) {
          wheels.push(n);
        }
        if ((n as THREE.Mesh).isMesh) {
          const mesh = n as THREE.Mesh;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const replaced = mats.map((m) => {
            const std = m as THREE.MeshStandardMaterial;
            if (std.name === 'CarBodyPaint') {
              std.dispose();
              return new THREE.MeshPhysicalMaterial({
                name: 'CarBodyPaint',
                color: paintCol,
                roughness: 0.24,
                metalness: 0.08,
                clearcoat: 0.58,
                clearcoatRoughness: 0.16,
              });
            }
            if (std.name === 'Taillight') {
              taillightMats.push(std);
            } else if (std.name === 'Headlight') {
              headlightMats.push(std);
            }
            return std;
          });
          mesh.material = Array.isArray(mesh.material) ? replaced : replaced[0];
        }
      });

      const beamMat = new THREE.MeshBasicMaterial({
        map: this.beamTex,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const beamMesh = new THREE.Mesh(this.beamGeom, beamMat);
      beamMesh.position.set(info.car.len * 0.5 + 0.48, 0.028, 0);
      beamMesh.visible = Boolean(info.car.hero) || this.currentTheme === 'night-drive';
      root.add(beamMesh);

      const ringGeo = new THREE.RingGeometry(0.42, 0.5, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: info.car.hero ? 0xfde047 : 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const selectRing = new THREE.Mesh(ringGeo, ringMat);
      selectRing.scale.set(info.car.len * 1.02, 1, 0.96);
      selectRing.position.set(0, 0.025, 0);
      selectRing.visible = false;
      root.add(selectRing);

      const { cx, cz } = this.carWorldPos(info);
      root.position.set(cx, 0, cz);
      root.rotation.y = info.car.dir === 'h' ? 0 : -Math.PI / 2;
      this.carsGroup.add(root);

      this.vehicles.set(id, {
        id,
        modelKey,
        root,
        bodyGroup,
        wheels,
        taillightMats,
        headlightMats,
        beamMesh,
        selectRing,
        lastCoord: info.car.dir === 'h' ? info.drawC : info.drawR,
        wheelAngle: 0,
        pitchTilt: 0,
        liftY: 0,
        bounceT: 0.35, // playful pop-in settle when level starts!
        wasSelected: false,
      });
      this.renderer.shadowMap.needsUpdate = true;
    } catch (err) {
      this.loadingIds.delete(id);
      console.warn('[ParkingJam3D] Vehicle GLB error:', modelKey, err);
    }
  }

  private carWorldPos(info: ParkingCarRenderInfo): { cx: number; cz: number } {
    const bump = info.bumpOffset * 0.085;
    if (info.car.dir === 'h') {
      return {
        cx: info.drawC + info.car.len * 0.5 - 3 + bump,
        cz: info.drawR + 0.5 - 3,
      };
    }
    return {
      cx: info.drawC + 0.5 - 3,
      cz: info.drawR + info.car.len * 0.5 - 3 + bump,
    };
  }

  public spawnExhaustPuff(col: number, row: number): void {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.9,
      transparent: true,
      opacity: 0.7,
    });
    const m = new THREE.Mesh(this.puffGeom, mat);
    m.position.set(col - 3, 0.16, row - 3);
    m.scale.setScalar(0.55 + Math.random() * 0.45);
    this.fxGroup.add(m);
    this.particles.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.45, 0.5 + Math.random() * 0.35, (Math.random() - 0.5) * 0.45),
      rotVel: new THREE.Vector3(0, 0, 0),
      life: 0,
      maxLife: 0.48,
      gravity: -0.4,
      growScale: 1.25,
      baseOpacity: 0.62,
    });
    if (this.particles.length > 56) this.trimOldestParticle();
  }

  /**
   * Comic golden-orange bump sparks when a car jolts into a blocker or curb!
   */
  public spawnBumpSparks(col: number, row: number): void {
    const cols = [0xfde047, 0xf97316, 0xffffff, 0xef4444];
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 1.4;
      const c = cols[i % cols.length];
      const mat = new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 1.2,
        roughness: 0.2,
        transparent: true,
        opacity: 1,
      });
      const m = new THREE.Mesh(this.sparkGeom, mat);
      m.position.set(col - 3, 0.32, row - 3);
      m.scale.setScalar(0.6 + Math.random() * 0.5);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 1.5 + Math.random() * 1.2, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(10, 12, 8),
        life: 0,
        maxLife: 0.36,
        gravity: 6.2,
        growScale: -0.35,
        baseOpacity: 1.0,
      });
    }
    while (this.particles.length > 56) this.trimOldestParticle();
  }

  /**
   * Celebratory 3D confetti fountain bursting out of the EXIT gantry when Hero escapes!
   */
  public spawnExitCelebration(): void {
    const cols = [0xfde047, 0xf43f5e, 0x06b6d4, 0x22c55e, 0xa855f7, 0xffffff];
    for (let i = 0; i < 36; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.4;
      const c = cols[i % cols.length];
      const mat = new THREE.MeshStandardMaterial({
        color: c,
        emissive: c,
        emissiveIntensity: 0.85,
        roughness: 0.22,
        metalness: 0.3,
        transparent: true,
        opacity: 1,
      });
      const m = new THREE.Mesh(this.sparkGeom, mat);
      m.position.set(3.25 + (Math.random() - 0.5) * 0.5, 0.95, -0.5 + (Math.random() - 0.5) * 0.7);
      m.scale.setScalar(0.85 + Math.random() * 0.95);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(a) * spd, 2.2 + Math.random() * 2.2, Math.sin(a) * spd),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
        ),
        life: 0,
        maxLife: 1.05 + Math.random() * 0.35,
        gravity: 4.8,
        growScale: 0,
        baseOpacity: 1.0,
      });
    }
  }

  private trimOldestParticle(): void {
    const old = this.particles.shift();
    if (!old) return;
    this.fxGroup.remove(old.mesh);
    (old.mesh.material as THREE.Material).dispose();
  }

  public clearVehicles(): void {
    for (const v of this.vehicles.values()) {
      this.carsGroup.remove(v.root);
      disposeObject3D(v.root, false);
      (v.beamMesh.material as THREE.Material).dispose();
      v.selectRing.geometry.dispose();
      (v.selectRing.material as THREE.Material).dispose();
    }
    this.vehicles.clear();
    this.loadingIds.clear();
  }

  public syncState(snap: ParkingRenderSnapshot): void {
    this.lastSnapshot = snap;

    if (snap.theme !== this.currentTheme) {
      this.applyTheme(snap.theme);
    }

    const activeIds = new Set<number>();
    for (const info of snap.cars) {
      activeIds.add(info.car.id);
      const existing = this.vehicles.get(info.car.id);
      const expectedKey = this.getModelKey(info);
      if (existing && existing.modelKey !== expectedKey) {
        this.carsGroup.remove(existing.root);
        disposeObject3D(existing.root, false);
        (existing.beamMesh.material as THREE.Material).dispose();
        existing.selectRing.geometry.dispose();
        (existing.selectRing.material as THREE.Material).dispose();
        this.vehicles.delete(info.car.id);
      }
      if (!this.vehicles.has(info.car.id)) {
        void this.ensureVehicle(info);
      }
    }
    for (const [id, v] of this.vehicles.entries()) {
      if (!activeIds.has(id)) {
        this.carsGroup.remove(v.root);
        disposeObject3D(v.root, false);
        (v.beamMesh.material as THREE.Material).dispose();
        v.selectRing.geometry.dispose();
        (v.selectRing.material as THREE.Material).dispose();
        this.vehicles.delete(id);
      }
    }
  }

  private setPointerNdc(clientX: number, clientY: number): boolean {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return true;
  }

  public setRenderPaused(paused: boolean): void {
    this.renderPaused = paused;
  }

  public pickCarAtClientPoint(clientX: number, clientY: number): number | null {
    // O(cars) analytical plane intersection instead of recursive GLB mesh triangle raycast!
    const pt = this.clientToBoardCoords(clientX, clientY);
    if (!pt || !this.lastSnapshot) return null;
    for (const info of this.lastSnapshot.cars) {
      const cMin = info.drawC - 0.12;
      const cMax = info.drawC + (info.car.dir === 'h' ? info.car.len : 1) + 0.12;
      const rMin = info.drawR - 0.12;
      const rMax = info.drawR + (info.car.dir === 'v' ? info.car.len : 1) + 0.12;
      if (pt.col >= cMin && pt.col <= cMax && pt.row >= rMin && pt.row <= rMax) {
        return info.car.id;
      }
    }
    return null;
  }

  public clientToBoardCoords(clientX: number, clientY: number): { col: number; row: number } | null {
    if (!this.setPointerNdc(clientX, clientY)) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const out = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.dragPlane, out)) return null;
    return { col: out.x + 3, row: out.z + 3 };
  }

  public resize(width: number, height: number): void {
    const w = Math.max(220, Math.floor(width));
    const h = Math.max(220, Math.floor(height));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;

    // Fit the 6x6 lot + curbs + EXIT gate cleanly edge-to-edge on BOTH narrow phones & wide desktops
    const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const neededDistForWidth = 3.85 / (tanHalfFov * Math.max(0.42, this.camera.aspect));
    const neededDistForHeight = 4.35 / tanHalfFov;
    const dist = Math.min(25.5, Math.max(neededDistForHeight, neededDistForWidth));

    // Normalized isometric-leaning angle (~62 deg elevation) centered slightly right for EXIT gantry
    const targetX = 0.24;
    const targetZ = this.camera.aspect < 0.85 ? -0.1 : 0.05;
    this.camera.position.set(targetX + dist * 0.03, dist * 0.885, targetZ + dist * 0.465);
    this.camera.lookAt(targetX, 0.0, targetZ);
    this.camera.updateProjectionMatrix();
  }

  private startAnimLoop(): void {
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.elapsed += dt;
      this.stepAndRender(dt);
      this.animRaf = window.requestAnimationFrame(tick);
    };
    this.animRaf = window.requestAnimationFrame(tick);
  }

  private stepAndRender(dt: number): void {
    if (this.renderPaused) return;
    const snap = this.lastSnapshot;
    const isNight = this.currentTheme === 'night-drive';
    let anyCarMoved = false;

    // Gentle living breeze swaying trees + bobbing harbor sailboats!
    for (const tr of this.treeRoots) {
      tr.obj.rotation.z = Math.sin(this.elapsed * 1.9 + tr.phase) * 0.032;
      tr.obj.rotation.x = Math.cos(this.elapsed * 1.5 + tr.phase) * 0.022;
    }
    if (this.harborPropsGroup.visible) {
      for (const bt of this.boatRoots) {
        bt.obj.position.y = bt.baseY + Math.sin(this.elapsed * 1.8 + bt.phase) * 0.045;
        bt.obj.rotation.z = Math.sin(this.elapsed * 1.35 + bt.phase) * 0.06;
        bt.obj.rotation.x = Math.cos(this.elapsed * 1.1 + bt.phase) * 0.04;
      }
    }

    if (snap) {
      for (const info of snap.cars) {
        const v = this.vehicles.get(info.car.id);
        if (!v) continue;

        const { cx, cz } = this.carWorldPos(info);
        const curCoord = info.car.dir === 'h' ? info.drawC : info.drawR;
        const deltaCoord = curCoord - v.lastCoord;
        v.lastCoord = curCoord;

        // Trigger snappy landing squash-bounce when released!
        if (v.wasSelected && !info.selected) {
          v.bounceT = 0.28;
        }
        v.wasSelected = info.selected;

        const lerpRate = Math.min(1, dt * 26);
        const dx = (cx - v.root.position.x) * lerpRate;
        const dz = (cz - v.root.position.z) * lerpRate;
        v.root.position.x += dx;
        v.root.position.z += dz;
        if (Math.abs(dx) > 0.002 || Math.abs(dz) > 0.002 || info.selected) {
          anyCarMoved = true;
        }

        // Pickup rev-lift & playful engine purr vibration when dragged
        const targetLift = info.selected ? 0.055 : 0;
        v.liftY += (targetLift - v.liftY) * Math.min(1, dt * 18);
        const rumble = info.selected ? Math.sin(this.elapsed * 52) * 0.006 : 0;
        v.bodyGroup.position.y = v.liftY + rumble;

        // Elastic squash-bounce on drop/level spawn
        if (v.bounceT > 0) {
          v.bounceT = Math.max(0, v.bounceT - dt);
          const p = 1 - v.bounceT / 0.28;
          const s = Math.sin(p * Math.PI * 2) * (1 - p) * 0.12;
          v.bodyGroup.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
        } else {
          v.bodyGroup.scale.set(1, 1, 1);
        }

        // Realistic wheel spinning + juicy acceleration pitch tilt
        if (Math.abs(deltaCoord) > 0.0005) {
          v.wheelAngle -= deltaCoord / 0.145;
          for (const w of v.wheels) {
            w.rotation.z = v.wheelAngle;
          }
          v.pitchTilt = Math.max(-0.06, Math.min(0.06, -deltaCoord * 0.35));
        } else {
          v.pitchTilt *= Math.exp(-14 * dt);
        }
        v.bodyGroup.rotation.z = v.pitchTilt;

        // Dynamic brake lights & night headlights
        const brakeIntensity = info.braking ? 4.4 : isNight ? 1.6 : 0.65;
        for (const tm of v.taillightMats) {
          tm.emissiveIntensity = brakeIntensity;
        }
        const headIntensity = info.car.hero || isNight ? 3.2 : 0.9;
        for (const hm of v.headlightMats) {
          hm.emissiveIntensity = headIntensity;
        }
        v.beamMesh.visible = Boolean(info.car.hero) || isNight;

        // Pulsing selection footprint ring
        v.selectRing.visible = info.selected;
        if (info.selected) {
          const pulse = 1 + Math.sin(this.elapsed * 10) * 0.04;
          v.selectRing.scale.set(info.car.len * 1.04 * pulse, 1, 0.98 * pulse);
        }
      }

      // Smooth lifting boom barrier gate + status beacon turning bright green when clear!
      const targetGate = snap.exitZoom > 0 ? Math.min(1, snap.exitZoom * 2.5) : snap.heroClearFrac;
      this.gateOpenCurrent += (targetGate - this.gateOpenCurrent) * (1 - Math.exp(-10 * dt));
      if (this.gateArm) {
        this.gateArm.rotation.x = -this.gateOpenCurrent * (Math.PI * 0.44);
      }
      if (this.gateBeaconMat) {
        const isGreen = targetGate > 0.25;
        this.gateBeaconMat.color.set(isGreen ? 0x22c55e : 0xef4444);
        this.gateBeaconMat.emissive?.set(isGreen ? 0x22c55e : 0xef4444);
        this.gateBeaconMat.emissiveIntensity = 1.4 + Math.sin(this.elapsed * (isGreen ? 12 : 4)) * 0.7;
      }
    }

    // Update 3D puffs, bump sparks, and exit confetti
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fxGroup.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      if (p.growScale !== 0) {
        const curS = Math.max(0.15, 0.65 + t * p.growScale);
        p.mesh.scale.setScalar(curS);
      }
      (p.mesh.material as THREE.MeshStandardMaterial).opacity = Math.max(0, (1 - t) * p.baseOpacity);
    }

    if (anyCarMoved) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.animRaf !== null) {
      window.cancelAnimationFrame(this.animRaf);
      this.animRaf = null;
    }
    this.clearVehicles();
    for (const p of this.particles) {
      this.fxGroup.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
    this.particles = [];
    this.treeRoots = [];
    this.puffGeom.dispose();
    this.sparkGeom.dispose();
    this.beamGeom.dispose();
    this.asphaltTex.dispose();
    this.outerWorldTex.dispose();
    this.exitSignTex.dispose();
    this.beamTex.dispose();
    disposeObject3D(this.lotGroup, true);
    disposeObject3D(this.propsGroup, false);
    disposeObject3D(this.cityPropsGroup, false);
    disposeObject3D(this.harborPropsGroup, false);
    this.boatRoots = [];
    this.buildingWindows = [];
    this.envRT.dispose();
    this.renderer.dispose();
  }
}
