import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, Points } from 'three';
import * as THREE from 'three';

const colorPalette = [
  new Color(0x1a1a2e),
  new Color(0x2d2d4a),
  new Color(0x3d3d5c),
  new Color(0x4a4a6a),
  new Color(0x5a6a8a),
  new Color(0x6a7a9a),
  new Color(0x4a6a8a),
];

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function getCloudBlendFactor(noiseSample: number, cloudDensity: number): number {
  const normalizedNoise = (noiseSample + 1) * 0.5;
  return Math.pow(clamp01(normalizedNoise) * clamp01(cloudDensity), 0.8);
}

function randomFromIndex(index: number, seed: number): number {
  return noise3D(index * 17.17, seed * 31.31, index * 0.73, seed);
}

// Simplex-like 3D noise function for better cloud formations
function noise3D(x: number, y: number, z: number, seed: number = 0): number {
  const n = Math.sin(x * 12.9898 + y * 78.233 + z * 45.164 + seed * 94.673) * 43758.5453;
  return n - Math.floor(n);
}

// Fractal Brownian Motion for more complex cloud patterns
function fbm(x: number, y: number, z: number, octaves: number = 4): number {
  let value = 0;
  let amplitude = 1;
  let frequency = 1;
  let maxValue = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * (noise3D(x * frequency, y * frequency, z * frequency, i) * 2 - 1);
    maxValue += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }

  return value / maxValue;
}

// Voronoi-like pattern for cellular texture
function cellular3D(x: number, y: number, z: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const zi = Math.floor(z);

  const xf = x - xi;
  const yf = y - yi;
  const zf = z - zi;

  let minDist = 3;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (let k = -1; k <= 1; k++) {
        const px = i + noise3D(xi + i, yi + j, zi + k, 0) * 0.5;
        const py = j + noise3D(xi + i + 100, yi + j + 100, zi + k, 1) * 0.5;
        const pz = k + noise3D(xi + i + 200, yi + j + 200, zi + k, 2) * 0.5;

        const dist = Math.sqrt(
          (xf - px) ** 2 + (yf - py) ** 2 + (zf - pz) ** 2
        );
        if (dist < minDist) minDist = dist;
      }
    }
  }

  return 1 - minDist;
}

function createStormCloudData() {
  const particleCount = 45000;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    const angle = randomFromIndex(i, 1) * Math.PI * 2;
    const radiusVariation = randomFromIndex(i, 2);

    const baseRadius = 40 + radiusVariation * 40;
    const spiralTwist = angle + radiusVariation * 8 * Math.sin(radiusVariation * Math.PI);

    const x = Math.cos(spiralTwist) * baseRadius;
    const z = Math.sin(spiralTwist) * baseRadius;

    const verticalDistortion = fbm(x * 0.02, radiusVariation * 10, z * 0.02, 3);
    const y = 20 + radiusVariation * 60 - verticalDistortion * 30;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const noiseSample = fbm(x * 0.015, y * 0.01, z * 0.015, 3);
    const cloudDensity = cellular3D(x * 0.1, y * 0.1, z * 0.1);
    const blendFactor = getCloudBlendFactor(noiseSample, cloudDensity);

    const colorIdx = Math.floor(blendFactor * (colorPalette.length - 1));
    const nextColorIdx = Math.min(colorIdx + 1, colorPalette.length - 1);
    const blend = blendFactor * (colorPalette.length - 1) - colorIdx;

    const color = new Color().lerpColors(
      colorPalette[colorIdx],
      colorPalette[nextColorIdx],
      blend
    );

    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  return { geometry, particleCount };
}

const stormCloudData = createStormCloudData();

export function StormClouds() {
  const pointsRef = useRef<Points>(null);
  const timeRef = useRef(0);
  const { geometry, particleCount } = stormCloudData;

  useFrame(() => {
    if (!pointsRef.current) return;

    const positionAttribute = geometry.getAttribute('position');
    const colorAttribute = geometry.getAttribute('color');
    const posArray = positionAttribute.array as Float32Array;
    const colorArray = colorAttribute.array as Float32Array;

    timeRef.current += 0.0005;

    for (let i = 0; i < particleCount; i++) {
      const spiralInfluence = Math.sin(timeRef.current + i * 0.001) * 0.02;
      const centerX = posArray[i * 3];
      const centerZ = posArray[i * 3 + 2];
      const distFromCenter = Math.sqrt(centerX * centerX + centerZ * centerZ);
      
      if (distFromCenter > 0.1) {
        const angle = Math.atan2(centerZ, centerX);
        const drift = 0.003 + randomFromIndex(i, 6) * 0.006;
        posArray[i * 3] += Math.cos(angle + spiralInfluence) * drift;
        posArray[i * 3 + 2] += Math.sin(angle + spiralInfluence) * drift;
      }

      posArray[i * 3 + 1] += Math.sin(timeRef.current * 10 + i * 0.013) * 0.0005;

      if (posArray[i * 3] > 100) posArray[i * 3] = -100;
      if (posArray[i * 3] < -100) posArray[i * 3] = 100;
      if (posArray[i * 3 + 2] > 100) posArray[i * 3 + 2] = -100;
      if (posArray[i * 3 + 2] < -100) posArray[i * 3 + 2] = 100;

      const noiseSample = fbm(
        posArray[i * 3] * 0.015,
        posArray[i * 3 + 1] * 0.01 + timeRef.current * 0.5,
        posArray[i * 3 + 2] * 0.015,
        3
      );

      const cloudDensity = cellular3D(
        posArray[i * 3] * 0.1,
        posArray[i * 3 + 1] * 0.1,
        posArray[i * 3 + 2] * 0.1
      );

      const blendFactor = getCloudBlendFactor(noiseSample, cloudDensity);
      const colorIdx = Math.floor(blendFactor * (colorPalette.length - 1));
      const nextColorIdx = Math.min(colorIdx + 1, colorPalette.length - 1);
      const blend = blendFactor * (colorPalette.length - 1) - colorIdx;

      const color = new Color().lerpColors(
        colorPalette[colorIdx],
        colorPalette[nextColorIdx],
        blend
      );

      colorArray[i * 3] = color.r;
      colorArray[i * 3 + 1] = color.g;
      colorArray[i * 3 + 2] = color.b;
    }

    positionAttribute.needsUpdate = true;
    colorAttribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={3}
        sizeAttenuation
        transparent
        opacity={0.8}
        vertexColors
        depthWrite={false}
      />
    </points>
  );
}
