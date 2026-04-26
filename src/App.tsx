import { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { MOUSE, Vector3 } from 'three';
import { StormClouds } from './components/StormClouds';
import backgroundImage from './background-image.jpg';
import './App.css';

type PaletteColor = readonly [number, number, number];

const fallbackPalette: PaletteColor[] = [
  [0.05, 0.05, 0.05],
  [0.12, 0.12, 0.12],
  [0.18, 0.18, 0.18],
  [0.24, 0.24, 0.24],
  [0.30, 0.30, 0.30],
  [0.36, 0.36, 0.36],
  [0.42, 0.42, 0.42],
  [0.48, 0.48, 0.48],
];

function colorDistance(a: PaletteColor, b: PaletteColor) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function useImagePalette(imageUrl: string) {
  const [palette, setPalette] = useState<PaletteColor[]>(fallbackPalette);

  useEffect(() => {
    let isMounted = true;
    const image = new Image();

    image.onload = () => {
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });

      if (!context) return;

      canvas.width = 96;
      canvas.height = 54;
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      const imageData = context.getImageData(0, 0, canvas.width, canvas.height).data;
      const buckets = new Map<string, { count: number; r: number; g: number; b: number }>();

      for (let i = 0; i < imageData.length; i += 4) {
        const r = imageData[i];
        const g = imageData[i + 1];
        const b = imageData[i + 2];
        const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
        const bucket = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };

        bucket.count += 1;
        bucket.r += r;
        bucket.g += g;
        bucket.b += b;
        buckets.set(key, bucket);
      }

      const candidates = [...buckets.values()]
        .map((bucket) => [
          bucket.r / bucket.count / 255,
          bucket.g / bucket.count / 255,
          bucket.b / bucket.count / 255,
          bucket.count,
        ] as const)
        .sort((a, b) => b[3] - a[3]);

      const nextPalette: PaletteColor[] = [];

      for (const candidate of candidates) {
        const color: PaletteColor = [candidate[0], candidate[1], candidate[2]];
        const isDistinct = nextPalette.every((selected) => colorDistance(color, selected) > 0.08);

        if (isDistinct) {
          nextPalette.push(color);
        }

        if (nextPalette.length === 32) break;
      }

      for (const candidate of candidates) {
        if (nextPalette.length === 32) break;
        nextPalette.push([candidate[0], candidate[1], candidate[2]]);
      }

      if (isMounted && nextPalette.length > 0) {
        setPalette(nextPalette);
      }
    };

    image.src = imageUrl;

    return () => {
      isMounted = false;
    };
  }, [imageUrl]);

  return palette;
}

function RightClickCameraDolly() {
  const { camera, gl } = useThree();
  const isRightDragging = useRef(false);
  const lastY = useRef(0);
  const cameraDirection = useRef(new Vector3());
  const orbitTarget = useRef(new Vector3(0, 0, 0));

  useEffect(() => {
    const canvas = gl.domElement;
    const minDistance = 30;
    const maxDistance = 250;
    const dollySpeed = 0.35;

    const moveCamera = (deltaY: number) => {
      camera.getWorldDirection(cameraDirection.current);

      const nextPosition = camera.position
        .clone()
        .addScaledVector(cameraDirection.current, -deltaY * dollySpeed);
      const nextDistance = nextPosition.distanceTo(orbitTarget.current);

      if (nextDistance < minDistance || nextDistance > maxDistance) {
        return;
      }

      camera.position.copy(nextPosition);
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 2) return;

      isRightDragging.current = true;
      lastY.current = event.clientY;
      event.preventDefault();
      event.stopPropagation();
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!isRightDragging.current || (event.buttons & 2) === 0) return;

      moveCamera(event.clientY - lastY.current);
      lastY.current = event.clientY;
      event.preventDefault();
      event.stopPropagation();
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.button !== 2) return;

      isRightDragging.current = false;
      event.preventDefault();
      event.stopPropagation();
    };

    canvas.addEventListener('pointerdown', handlePointerDown, true);
    canvas.addEventListener('pointermove', handlePointerMove, true);
    window.addEventListener('pointerup', handlePointerUp, true);

    return () => {
      canvas.removeEventListener('pointerdown', handlePointerDown, true);
      canvas.removeEventListener('pointermove', handlePointerMove, true);
      window.removeEventListener('pointerup', handlePointerUp, true);
    };
  }, [camera, gl]);

  return null;
}

function App() {
  const cloudPalette = useImagePalette(backgroundImage);

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        backgroundColor: '#0b0c0e',
        backgroundImage: `linear-gradient(rgba(5, 6, 8, 0.28), rgba(5, 6, 8, 0.48)), url(${backgroundImage})`,
        backgroundPosition: 'center',
        backgroundSize: 'cover',
      }}
    >
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          stencil: false,
          depth: true,
        }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        onContextMenu={(event) => event.preventDefault()}
      >
        <PerspectiveCamera 
          makeDefault 
          position={[0, 75, 115]} 
          fov={50}
          near={0.1}
          far={500}
        />
        
        {/* Diffuse ambient light for overall atmospheric illumination */}
        <ambientLight intensity={0.28} color={0x747982} />
        
        {/* Main directional light from a high distant angle - subtle and diffuse */}
        <directionalLight 
          position={[100, 120, 80]} 
          intensity={0.42} 
          color={0xb0b4bb}
          castShadow
        />
        
        {/* Secondary directional light from below for rim lighting on cloud edges */}
        <directionalLight
          position={[-80, -40, -60]}
          intensity={0.18}
          color={0x7b828c}
        />

        {/* Subtle light from the side for edge highlighting */}
        <directionalLight
          position={[150, 50, 0]}
          intensity={0.12}
          color={0x90959c}
        />
        
        <Suspense fallback={null}>
          <StormClouds colorPalette={cloudPalette} />
        </Suspense>
        <RightClickCameraDolly />
        
        {/* Subtle camera movement to enhance the vortex effect */}
        <OrbitControls 
          autoRotate 
          autoRotateSpeed={0.15}
          enableZoom={true}
          enablePan={false}
          mouseButtons={{
            LEFT: MOUSE.ROTATE,
            MIDDLE: MOUSE.DOLLY,
            RIGHT: MOUSE.PAN,
          }}
          maxDistance={250}
          minDistance={30}
        />
      </Canvas>
    </div>
  );
}

export default App;
