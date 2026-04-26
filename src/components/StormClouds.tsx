import { useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { IcosahedronGeometry, MeshPhongMaterial, Mesh, Group } from 'three';
import * as THREE from 'three';

// Improved Perlin noise for cloud generation
function perlin(x: number, y: number, z: number): number {
  const p = new Uint8Array([
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
    140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148,
    247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32,
    57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175,
    74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122,
    60, 211, 133, 230, 206, 39, 142, 47, 153, 176, 51, 46, 167, 153
  ]);

  const xi = Math.floor(x) & 255;
  const yi = Math.floor(y) & 255;
  const zi = Math.floor(z) & 255;

  const xf = x - Math.floor(x);
  const yf = y - Math.floor(y);
  const zf = z - Math.floor(z);

  const u = fade(xf);
  const v = fade(yf);
  const w = fade(zf);

  const perm = (i: number) => p[i & 255];

  const gi000 = perm(xi + perm(yi + perm(zi))) % 16;
  const gi100 = perm(xi + 1 + perm(yi + perm(zi))) % 16;
  const gi010 = perm(xi + perm(yi + 1 + perm(zi))) % 16;
  const gi110 = perm(xi + 1 + perm(yi + 1 + perm(zi))) % 16;

  const n000 = dot(grad(gi000), xf, yf, zf);
  const n100 = dot(grad(gi100), xf - 1, yf, zf);
  const n010 = dot(grad(gi010), xf, yf - 1, zf);
  const n110 = dot(grad(gi110), xf - 1, yf - 1, zf);

  const nx00 = lerp(n000, n100, u);
  const nx10 = lerp(n010, n110, u);
  return lerp(nx00, nx10, v);
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function grad(hash: number): [number, number, number] {
  const gradients: [number, number, number][] = [
    [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
    [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
    [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
    [1, 1, 0], [0, -1, 1], [-1, 1, 0], [0, -1, -1]
  ];
  return gradients[hash & 15];
}

function dot(g: [number, number, number], x: number, y: number, z: number): number {
  return g[0] * x + g[1] * y + g[2] * z;
}

interface CloudLayer {
  mesh: Mesh | null;
  offset: { x: number; y: number; z: number };
  speed: { x: number; y: number; z: number };
}

export function StormClouds() {
  const groupRef = useRef<THREE.Group>(null);
  const cloudLayersRef = useRef<CloudLayer[]>([]);
  const timeRef = useRef(0);

  useEffect(() => {
    if (!groupRef.current) return;

    // Create multiple cloud layers
    const layers = 5;
    const cloudsPerLayer = 3;

    for (let layer = 0; layer < layers; layer++) {
      const layerGroup = new THREE.Group();
      const z = -50 + layer * 25;

      for (let i = 0; i < cloudsPerLayer; i++) {
        const geometry = new IcosahedronGeometry(8 + Math.random() * 6, 4);
        
        // Create material with cloud-like appearance
        const material = new MeshPhongMaterial({
          color: 0xcccccc,
          emissive: 0x333333,
          shininess: 5,
          transparent: true,
          opacity: 0.6 + Math.random() * 0.3,
          side: 2 // THREE.DoubleSide
        });

        const mesh = new Mesh(geometry, material);
        mesh.position.set(
          (Math.random() - 0.5) * 150,
          10 + Math.random() * 30,
          z + (Math.random() - 0.5) * 20
        );
        mesh.scale.set(1 + Math.random() * 0.5, 0.5 + Math.random() * 0.3, 1 + Math.random() * 0.5);

        layerGroup.add(mesh);

        cloudLayersRef.current.push({
          mesh,
          offset: { x: Math.random() - 0.5, y: Math.random() * 0.2 - 0.1, z: 0 },
          speed: { x: 0.01 + Math.random() * 0.02, y: 0.002 + Math.random() * 0.002, z: 0 }
        });
      }

      groupRef.current.add(layerGroup);
    }
  }, []);

  useFrame(() => {
    timeRef.current += 0.016; // Approximately 60 FPS

    cloudLayersRef.current.forEach((layer) => {
      if (!layer.mesh) return;

      // Animate position
      layer.mesh.position.x += layer.speed.x;
      layer.mesh.position.y += layer.speed.y * Math.sin(timeRef.current * 0.5);

      // Wrap around
      if (layer.mesh.position.x > 100) layer.mesh.position.x = -100;
      if (layer.mesh.position.x < -100) layer.mesh.position.x = 100;

      // Update opacity based on Perlin noise for dynamic light/dark patches
      const noiseVal = perlin(
        layer.mesh.position.x * 0.02,
        layer.mesh.position.y * 0.02 + timeRef.current * 0.1,
        layer.mesh.position.z * 0.02
      );
      
      if (layer.mesh.material instanceof MeshPhongMaterial) {
        layer.mesh.material.opacity = Math.max(0.3, Math.min(1, (noiseVal + 1) * 0.4));
        layer.mesh.material.emissive.setScalar(Math.max(0, (noiseVal + 0.5) * 0.3));
      }

      // Gentle rotation
      layer.mesh.rotation.x += 0.0001;
      layer.mesh.rotation.z += 0.00015;
    });
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Clouds added via useEffect */}
    </group>
  );
}
