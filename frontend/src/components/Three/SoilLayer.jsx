import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function SoilLayer({ buildingWidth, buildingLength, soilData, clipPlanes }) {
    const meshRef = useRef();

    const soilSize = Math.max(buildingLength, buildingWidth) * 1.5;
    const soilDepth = 20;

    const yPos = -(soilDepth / 2) - 0.1;

    const texture = soilData?.texture?.toLowerCase() || 'clay';
    const strength = soilData?.soilStrengthCategory?.toLowerCase() || 'medium';

    let color = '#5b3e31';

    if (texture.includes('sand')) {
        color = '#c2b280';
    } else if (texture.includes('silt')) {
        color = '#8b7355';
    } else if (texture.includes('clay')) {
        color = '#4a3018';
    }

    if (strength.includes('low')) {
        color = '#8b5a2b';
    }

    const isWeak = strength.includes('low');

    useFrame((state) => {
        if (isWeak && meshRef.current) {
            meshRef.current.position.y = yPos + Math.sin(state.clock.elapsedTime * 2) * 0.05;
        }
    });

    return (
        <mesh ref={meshRef} position={[0, yPos, 0]} receiveShadow>
            <boxGeometry args={[soilSize, soilDepth, soilSize]} />
            <meshStandardMaterial
                color={color}
                roughness={1}
                metalness={0}
                clippingPlanes={clipPlanes}
                side={THREE.DoubleSide}
            />
        </mesh>
    );
}
