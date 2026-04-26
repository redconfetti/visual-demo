import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerspectiveCamera, OrbitControls } from '@react-three/drei';
import { StormClouds } from './components/StormClouds';
import './App.css';

function App() {
  return (
    <div style={{ width: '100vw', height: '100vh', background: '#1a1a2e' }}>
      <Canvas>
        <PerspectiveCamera 
          makeDefault 
          position={[0, 5, 50]} 
          fov={60}
        />
        
        {/* Ambient light for overall illumination */}
        <ambientLight intensity={0.6} color={0x8899ff} />
        
        {/* Directional light to create shadows and depth */}
        <directionalLight 
          position={[50, 80, 50]} 
          intensity={1} 
          color={0xffffff}
          castShadow
        />
        
        {/* Additional light from below for dramatic effect */}
        <directionalLight
          position={[-30, -20, -30]}
          intensity={0.4}
          color={0xff9900}
        />
        
        <Suspense fallback={null}>
          <StormClouds />
        </Suspense>
        
        {/* Optional: Add subtle interactive control */}
        <OrbitControls 
          autoRotate 
          autoRotateSpeed={0.5}
          enableZoom={false}
          enablePan={false}
        />
      </Canvas>
    </div>
  );
}

export default App;
