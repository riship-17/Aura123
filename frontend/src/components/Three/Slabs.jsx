import React, { useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Slabs({ buildingWidth, buildingLength, floors, floorHeight, stressColor, isExplodedView, clipPlanes }) {
    const slabThickness = 0.3; // 30cm thickness for RCC slab
    const meshRef = useRef();

    const explodeFactor = useRef(0);

    const updateMatrices = (explode) => {
        if (!meshRef.current) return;
        const tempObject = new THREE.Object3D();

        // Each floor separates an additional 'explode' distance
        const explodeGap = 4.0; // 4 meters of separation per vertical floor when exploded

        for (let i = 0; i < floors; i++) {
            const baseOffset = i * floorHeight;
            const explodedOffset = i * explodeGap * explode;
            const yPos = baseOffset + explodedOffset;

            tempObject.position.set(0, yPos, 0);
            tempObject.scale.set(buildingWidth, slabThickness, buildingLength);
            tempObject.updateMatrix();

            meshRef.current.setMatrixAt(i, tempObject.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    };

    useLayoutEffect(() => {
        updateMatrices(explodeFactor.current);
    }, [buildingWidth, buildingLength, floors, floorHeight]);

    useFrame((state, delta) => {
        const targetOffset = isExplodedView ? 1 : 0;
        if (Math.abs(explodeFactor.current - targetOffset) > 0.001) {
            explodeFactor.current = THREE.MathUtils.damp(explodeFactor.current, targetOffset, 5, delta);
            updateMatrices(explodeFactor.current);
        }
    });

    return (
        <instancedMesh
            ref={meshRef}
            args={[null, null, floors]}
            castShadow
            receiveShadow
        >
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
                color={stressColor}
                roughness={0.9}
                metalness={0.1}
                clippingPlanes={clipPlanes}
                side={THREE.DoubleSide}
            />
        </instancedMesh>
    );
}
