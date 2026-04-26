import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Points } from 'three';
import * as THREE from 'three';

const cloudXScale = 1.18;
const cloudZScale = 0.88;
const cloudRadius = 95;
const centerCollisionRadius = 2.5;

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function randomFromIndex(index: number, seed: number): number {
  return noise3D(index * 17.17, seed * 31.31, index * 0.73, seed);
}

function setParticleGrey(colors: Float32Array, index: number) {
  const grey = Math.pow(randomFromIndex(index, 30), 1.35) * 0.6;

  colors[index * 3] = grey;
  colors[index * 3 + 1] = grey;
  colors[index * 3 + 2] = grey;
}

function setParticleOnBlanket(
  positions: Float32Array,
  index: number,
  normalizedRadius: number,
  angle: number,
  layerSeed: number
) {
  const centerPull = 1 - normalizedRadius;
  const spiralTwist = angle + centerPull * centerPull * 4.5;
  const baseRadius = normalizedRadius * cloudRadius;

  const x = Math.cos(spiralTwist) * baseRadius * cloudXScale;
  const z = Math.sin(spiralTwist) * baseRadius * cloudZScale;
  const verticalDistortion = fbm(x * 0.018, normalizedRadius * 8, z * 0.018, 4);
  const centerVertex = Math.pow(centerPull, 2.6) * 18;
  const softLayering = (randomFromIndex(index, layerSeed) - 0.5) * 9;

  positions[index * 3] = x;
  positions[index * 3 + 1] = centerVertex + verticalDistortion * 10 + softLayering;
  positions[index * 3 + 2] = z;
}

function respawnParticleAtEdge(positions: Float32Array, index: number, time: number) {
  const seed = time * 200 + index * 0.01;
  const angle = randomFromIndex(index, 20 + seed) * Math.PI * 2;
  const normalizedRadius = 0.82 + randomFromIndex(index, 21 + seed) * 0.18;

  setParticleOnBlanket(positions, index, normalizedRadius, angle, 22 + seed);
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

function createStormCloudData() {
  const particleCount = 45000;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    const angle = randomFromIndex(i, 1) * Math.PI * 2;
    const radiusVariation = Math.sqrt(randomFromIndex(i, 2));
    const radialNoise = fbm(Math.cos(angle) * 1.4, radiusVariation * 2, Math.sin(angle) * 1.4, 3);
    const normalizedRadius = clamp01(radiusVariation + radialNoise * 0.08);

    setParticleOnBlanket(positions, i, normalizedRadius, angle, 7);
    setParticleGrey(colors, i);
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
    const posArray = positionAttribute.array as Float32Array;

    timeRef.current += 0.0005;

    for (let i = 0; i < particleCount; i++) {
      const centerX = posArray[i * 3];
      const centerZ = posArray[i * 3 + 2];
      const scaledX = centerX / cloudXScale;
      const scaledZ = centerZ / cloudZScale;
      const distFromCenter = Math.sqrt(scaledX * scaledX + scaledZ * scaledZ);
      
      if (distFromCenter < centerCollisionRadius) {
        respawnParticleAtEdge(posArray, i, timeRef.current);
      } else {
        const angle = Math.atan2(scaledZ, scaledX);
        const normalizedDistance = clamp01(distFromCenter / cloudRadius);
        const spiralInfluence = Math.sin(timeRef.current * 8 + i * 0.001) * 0.18;
        const tangent = angle + Math.PI * 0.5 + spiralInfluence;
        const inwardFlow = 0.018 + normalizedDistance * 0.024;
        const swirl = 0.065 + (1 - normalizedDistance) * 0.055 + randomFromIndex(i, 6) * 0.03;
        const targetY = Math.pow(1 - normalizedDistance, 2.6) * 18;

        posArray[i * 3] +=
          (Math.cos(tangent) * swirl - Math.cos(angle) * inwardFlow) * cloudXScale;
        posArray[i * 3 + 2] +=
          (Math.sin(tangent) * swirl - Math.sin(angle) * inwardFlow) * cloudZScale;
        posArray[i * 3 + 1] += (targetY - posArray[i * 3 + 1]) * 0.01;
      }

      posArray[i * 3 + 1] += Math.sin(timeRef.current * 10 + i * 0.013) * 0.0005;
    }

    positionAttribute.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={3}
        sizeAttenuation
        transparent
        opacity={0.4}
        vertexColors
        depthWrite={false}
      />
    </points>
  );
}
