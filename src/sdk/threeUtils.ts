import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const loader = new GLTFLoader();
const modelCache = new Map<string, Promise<THREE.Group>>();

/**
 * Resolves a path under `public/` respecting Vite's BASE_URL.
 */
export function publicAssetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const cleanBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  return `${cleanBase}${cleanRel}`;
}

/**
 * Loads a `.glb` asset once and returns a fresh cloned Group for each caller.
 * Materials are cloned per instance so callers can safely tint or animate emissives.
 */
export async function loadGlbClone(relativePath: string): Promise<THREE.Group> {
  let pending = modelCache.get(relativePath);
  if (!pending) {
    const url = publicAssetUrl(relativePath);
    pending = new Promise<THREE.Group>((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          gltf.scene.traverse((node) => {
            if ((node as THREE.Mesh).isMesh) {
              const mesh = node as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          resolve(gltf.scene);
        },
        undefined,
        (err) => {
          modelCache.delete(relativePath);
          reject(err);
        },
      );
    });
    modelCache.set(relativePath, pending);
  }
  const template = await pending;
  const clone = template.clone(true);
  clone.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => m.clone());
      } else if (mesh.material) {
        mesh.material = mesh.material.clone();
      }
    }
  });
  return clone;
}

/**
 * Generates an instant procedural studio reflection map (IBL) via RoomEnvironment.
 * Caller must dispose the returned RenderTarget on cleanup.
 */
export function createStudioEnv(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const rt = pmrem.fromScene(envScene, 0.04);
  envScene.dispose();
  pmrem.dispose();
  return rt;
}

/**
 * Disposes all geometries, materials, and textures owned by an Object3D subtree.
 * Pass `disposeGeometries = false` when geometries are shared across cached GLB clones.
 */
export function disposeObject3D(root: THREE.Object3D, disposeGeometries = true): void {
  const disposeMat = (mat: THREE.Material) => {
    const record = mat as unknown as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      const val = record[key];
      if (val instanceof THREE.Texture) {
        val.dispose();
      }
    }
    mat.dispose();
  };

  root.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      if (disposeGeometries && mesh.geometry) {
        mesh.geometry.dispose();
      }
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach(disposeMat);
      } else if (mesh.material) {
        disposeMat(mesh.material);
      }
    }
  });
}
