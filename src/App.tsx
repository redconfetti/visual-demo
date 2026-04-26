import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { MOUSE, Vector3 } from 'three';
import { StormClouds } from './components/StormClouds';
import './App.css';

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
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0b0c0e' }}>
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          stencil: false,
          depth: true,
        }}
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
          <StormClouds />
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
