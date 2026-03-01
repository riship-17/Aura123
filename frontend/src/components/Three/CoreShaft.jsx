import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CoreShaft({ buildingWidth, buildingLength, floors, floorHeight, stressColor, isHighStress, clipPlanes }) {
    const meshRef = useRef();

    const coreWidth = buildingWidth * 0.15;
    const coreLength = buildingLength * 0.15;
    const coreHeight = floors * floorHeight;

    const yPos = coreHeight / 2;

    useFrame((state) => {
        if (isHighStress && meshRef.current) {
            const time = state.clock.elapsedTime;
            meshRef.current.position.x = Math.sin(time * 20) * 0.02;
        } else if (meshRef.current) {
            meshRef.current.position.x = 0;
        }
    });

    return (
        <mesh ref={meshRef} position={[0, yPos, 0]} castShadow receiveShadow>
            <boxGeometry args={[Math.max(coreWidth, 2), coreHeight, Math.max(coreLength, 2)]} />
            <meshStandardMaterial
                color={stressColor}
                emissive={stressColor}
                emissiveIntensity={isHighStress ? 0.4 : 0.05}
                roughness={0.8}
                metalness={0.2}
                clippingPlanes={clipPlanes}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}
