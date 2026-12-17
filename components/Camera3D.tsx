
"use client";

import { useRef } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";

function CameraModel() {
  const cameraRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    if (cameraRef.current) {
      cameraRef.current.rotation.y += delta * 0.35;
      cameraRef.current.rotation.x =
        Math.sin(state.clock.elapsedTime * 0.6) * 0.08;
    }
  });

  const metal = new THREE.MeshStandardMaterial({
    color: "#202b42",
    metalness: 0.85,
    roughness: 0.25,
  });

  const dark = new THREE.MeshStandardMaterial({
    color: "#080d18",
    metalness: 0.45,
    roughness: 0.35,
  });

  const cyan = new THREE.MeshStandardMaterial({
    color: "#00d9ff",
    metalness: 0.7,
    roughness: 0.15,
    emissive: "#003344",
  });

  return (
    <group ref={cameraRef} rotation={[0.08, -0.35, 0]}>
      {/* Main camera body */}
      <mesh material={metal} castShadow receiveShadow>
        <boxGeometry args={[3.5, 2.1, 1.15]} />
      </mesh>

      {/* Camera grip */}
      <mesh position={[1.55, -0.05, 0.12]} material={dark} castShadow>
        <boxGeometry args={[0.55, 1.85, 1.2]} />
      </mesh>

      {/* Top viewfinder */}
      <mesh position={[-0.15, 1.22, 0]} material={dark} castShadow>
        <boxGeometry args={[1.05, 0.45, 0.8]} />
      </mesh>

      {/* Top flash */}
      <mesh position={[0.8, 1.15, 0]} material={metal}>
        <boxGeometry args={[0.65, 0.22, 0.65]} />
      </mesh>

      {/* Shutter button */}
      <mesh position={[1.12, 1.28, 0.25]} rotation={[0, 0, 0]} material={cyan}>
        <cylinderGeometry args={[0.16, 0.16, 0.12, 32]} />
      </mesh>

      {/* Lens barrel */}
      <mesh
        position={[-0.25, 0, 0.9]}
        rotation={[Math.PI / 2, 0, 0]}
        material={dark}
        castShadow
      >
        <cylinderGeometry args={[0.85, 0.95, 1.1, 64]} />
      </mesh>

      {/* Lens outer ring */}
      <mesh position={[-0.25, 0, 1.48]} material={metal}>
        <torusGeometry args={[0.78, 0.12, 16, 80]} />
      </mesh>

      {/* Lens inner ring */}
      <mesh position={[-0.25, 0, 1.55]} material={cyan}>
        <torusGeometry args={[0.58, 0.045, 16, 80]} />
      </mesh>

      {/* Lens glass */}
      <mesh position={[-0.25, 0, 1.49]}>
        <cylinderGeometry args={[0.56, 0.56, 0.08, 64]} />
        <meshPhysicalMaterial
          color="#063b65"
          metalness={0.8}
          roughness={0.08}
          clearcoat={1}
          clearcoatRoughness={0.05}
        />
      </mesh>

      {/* Lens reflection */}
      <mesh position={[-0.43, 0.2, 1.54]}>
        <circleGeometry args={[0.13, 32]} />
        <meshBasicMaterial color="#b5f5ff" transparent opacity={0.7} />
      </mesh>

      {/* Side detail */}
      <mesh position={[-1.78, 0, 0]} material={cyan}>
        <boxGeometry args={[0.08, 0.65, 0.5]} />
      </mesh>
    </group>
  );
}

export default function Camera3D() {
  return (
    <div className="relative h-[380px] w-full md:h-[500px]">
      <div className="absolute inset-10 rounded-full bg-cyan-500/20 blur-[80px]" />

      <Canvas
        camera={{ position: [0, 0, 8], fov: 38 }}
        gl={{ alpha: true, antialias: true }}
        dpr={[1, 2]}
      >
        <ambientLight intensity={1.3} />

        <directionalLight
          position={[5, 6, 7]}
          intensity={3}
          color="#ffffff"
        />

        <pointLight position={[-4, 2, 4]} intensity={35} color="#00d9ff" />
        <pointLight position={[4, -2, -3]} intensity={25} color="#8b5cf6" />

        <CameraModel />
      </Canvas>
    </div>
  );
}
