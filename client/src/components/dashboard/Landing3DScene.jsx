import { useState, useEffect, useRef, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

function PlaneModel() {
  const planeRef = useRef();

  useFrame((state) => {
    if (planeRef.current) {
      // Subtle flight oscillation
      planeRef.current.position.y = Math.sin(state.clock.getElapsedTime() * 2) * 0.15;
    }
  });

  return (
    <group ref={planeRef} position={[2.2, 0, 0]} rotation={[0, Math.PI / 2, -Math.PI / 8]}>
      {/* Fuselage */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.03, 0.7, 8]} />
        <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={1.0} roughness={0.1} />
      </mesh>
      {/* Main Wings */}
      <mesh position={[0, 0, 0.15]}>
        <boxGeometry args={[0.7, 0.015, 0.18]} />
        <meshStandardMaterial color="#06b6d4" roughness={0.2} />
      </mesh>
      {/* Tail Wings */}
      <mesh position={[0, 0, -0.22]}>
        <boxGeometry args={[0.25, 0.012, 0.08]} />
        <meshStandardMaterial color="#06b6d4" roughness={0.2} />
      </mesh>
      {/* Fin */}
      <mesh position={[0, 0.06, -0.22]} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[0.012, 0.1, 0.08]} />
        <meshStandardMaterial color="#0891b2" roughness={0.2} />
      </mesh>
    </group>
  );
}

function StylizedScene() {
  const groupRef = useRef();

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = state.clock.getElapsedTime() * 0.15;
      groupRef.current.rotation.x = Math.sin(state.clock.getElapsedTime() * 0.05) * 0.1;
    }
  });

  return (
    <group ref={groupRef}>
      {/* Globe Wireframe */}
      <mesh>
        <sphereGeometry args={[1.3, 18, 18]} />
        <meshBasicMaterial color="#06b6d4" wireframe transparent opacity={0.1} />
      </mesh>
      {/* Dynamic Grid Floor */}
      <gridHelper args={[20, 20, '#0891b2', '#1e293b']} position={[0, -2, 0]} opacity={0.25} transparent />
      {/* Orbit Rings (Flight Paths) */}
      <mesh rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[2.2, 0.01, 8, 64]} />
        <meshBasicMaterial color="#0891b2" transparent opacity={0.25} />
      </mesh>
      <mesh rotation={[Math.PI / 4, Math.PI / 3, 0]}>
        <torusGeometry args={[2.6, 0.008, 8, 64]} />
        <meshBasicMaterial color="#06b6d4" transparent opacity={0.15} />
      </mesh>
      {/* Plane orbiting */}
      <PlaneModel />
    </group>
  );
}

export default function Landing3DScene() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const listener = (e) => setReducedMotion(e.matches);
    mediaQuery.addEventListener('change', listener);
    return () => mediaQuery.removeEventListener('change', listener);
  }, []);

  if (reducedMotion || hasError) {
    return (
      <div className="absolute inset-0 bg-navy-950 opacity-60">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `linear-gradient(rgba(6,182,212,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.15) 1px, transparent 1px)`,
            backgroundSize: '40px 40px',
          }}
        />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 w-full h-full bg-navy-950 overflow-hidden">
      {/* Grid Underlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: `linear-gradient(rgba(6,182,212,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.3) 1px, transparent 1px)`,
          backgroundSize: '80px 80px',
        }}
      />
      <Suspense fallback={null}>
        <Canvas
          camera={{ position: [0, 0, 5.5], fov: 60 }}
          gl={{ antialias: true, alpha: true }}
          onError={() => setHasError(true)}
          style={{ pointerEvents: 'none' }}
        >
          <ambientLight intensity={1.5} />
          <directionalLight position={[5, 5, 5]} intensity={1.5} />
          <pointLight position={[-5, -5, -5]} intensity={0.5} />
          <StylizedScene />
          <OrbitControls
            autoRotate
            autoRotateSpeed={0.5}
            enableZoom={false}
            enablePan={false}
            enableRotate={false}
          />
        </Canvas>
      </Suspense>
    </div>
  );
}
