import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { StormClouds } from './components/StormClouds';
import './App.css';

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#0a0a0f' }}>
      <Canvas
        gl={{
          antialias: true,
          alpha: true,
          stencil: false,
          depth: true,
        }}
      >
        <PerspectiveCamera 
          makeDefault 
          position={[0, 40, 80]} 
          fov={55}
          near={0.1}
          far={500}
        />
        
        {/* Diffuse ambient light for overall atmospheric illumination */}
        <ambientLight intensity={0.25} color={0x5a6a8a} />
        
        {/* Main directional light from a high distant angle - subtle and diffuse */}
        <directionalLight 
          position={[100, 120, 80]} 
          intensity={0.45} 
          color={0x8a9aaa}
          castShadow
        />
        
        {/* Secondary directional light from below for rim lighting on cloud edges */}
        <directionalLight
          position={[-80, -40, -60]}
          intensity={0.25}
          color={0x6a7a9a}
        />

        {/* Subtle light from the side for edge highlighting */}
        <directionalLight
          position={[150, 50, 0]}
          intensity={0.15}
          color={0x7a8aaa}
        />
        
        <Suspense fallback={null}>
          <StormClouds />
        </Suspense>
        
        {/* Subtle camera movement to enhance the vortex effect */}
        <OrbitControls 
          autoRotate 
          autoRotateSpeed={0.15}
          enableZoom={true}
          enablePan={false}
          maxDistance={250}
          minDistance={30}
        />
      </Canvas>
    </div>
  );
}

export default App;
