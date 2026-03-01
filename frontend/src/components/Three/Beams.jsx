import React, { useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function Beams({
    numColumnsX,
    numColumnsZ,
    gridSpacing,
    floors,
    floorHeight,
    columnThickness,
    stressColor,
    isHighStress,
    isExplodedView,
    clipPlanes
}) {
    const numXBeamsPerFloor = numColumnsZ;
    const numZBeamsPerFloor = numColumnsX;

    const totalXBeams = numXBeamsPerFloor * floors;
    const totalZBeams = numZBeamsPerFloor * floors;

    const lengthX = (numColumnsX - 1) * gridSpacing;
    const lengthZ = (numColumnsZ - 1) * gridSpacing;

    const meshXRef = useRef();
    const meshZRef = useRef();
    const groupRef = useRef();

    const currentThickness = useRef(columnThickness);
    const explodeFactor = useRef(0);

    const updateMatrices = (thickness, explode) => {
        const tempObj = new THREE.Object3D();
        const depth = 0.4; // Fixed beam depth
        const width = thickness;

        const offsetX = (numColumnsX * gridSpacing) / 2 - (gridSpacing / 2);
        const offsetZ = (numColumnsZ * gridSpacing) / 2 - (gridSpacing / 2);

        // We attach beams to the slab, so they elevate identically
        const explodeGap = 4.0;

        // X-Beams
        if (meshXRef.current) {
            let i = 0;
            for (let floor = 1; floor <= floors; floor++) {
                const basePos = floor * floorHeight;
                const explodedOffset = floor * explodeGap * explode;
                const yPos = basePos + explodedOffset;

                for (let z = 0; z < numColumnsZ; z++) {
                    const posZ = (z * gridSpacing) - offsetZ;
                    tempObj.position.set(0, yPos - (depth / 2), posZ);
                    tempObj.scale.set(lengthX + width, depth, width);
                    tempObj.updateMatrix();
                    meshXRef.current.setMatrixAt(i++, tempObj.matrix);
                }
            }
            meshXRef.current.instanceMatrix.needsUpdate = true;
        }

        // Z-Beams
        if (meshZRef.current) {
            let j = 0;
            for (let floor = 1; floor <= floors; floor++) {
                const basePos = floor * floorHeight;
                const explodedOffset = floor * explodeGap * explode;
                const yPos = basePos + explodedOffset;

                for (let x = 0; x < numColumnsX; x++) {
                    const posX = (x * gridSpacing) - offsetX;
                    tempObj.position.set(posX, yPos - (depth / 2), 0);
                    tempObj.scale.set(width, depth, lengthZ + width);
                    tempObj.updateMatrix();
                    meshZRef.current.setMatrixAt(j++, tempObj.matrix);
                }
            }
            meshZRef.current.instanceMatrix.needsUpdate = true;
        }
    };

    useLayoutEffect(() => {
        updateMatrices(currentThickness.current, explodeFactor.current);
    }, [numColumnsX, numColumnsZ, gridSpacing, floors, floorHeight]);

    useFrame((state, delta) => {
        let needsUpdate = false;

        if (Math.abs(currentThickness.current - columnThickness) > 0.001) {
            currentThickness.current = THREE.MathUtils.damp(currentThickness.current, columnThickness, 4, delta);
            needsUpdate = true;
        }

        const targetOffset = isExplodedView ? 1 : 0;
        if (Math.abs(explodeFactor.current - targetOffset) > 0.001) {
            explodeFactor.current = THREE.MathUtils.damp(explodeFactor.current, targetOffset, 5, delta);
            needsUpdate = true;
        }

        if (needsUpdate) {
            updateMatrices(currentThickness.current, explodeFactor.current);
        }

        // High stress vibration
        if (isHighStress && groupRef.current) {
            const time = state.clock.elapsedTime;
            groupRef.current.position.z = Math.sin(time * 35) * 0.01;
        } else if (groupRef.current) {
            groupRef.current.position.z = 0;
        }
    });

    return (
        <group ref={groupRef}>
            <instancedMesh
                ref={meshXRef}
                args={[null, null, totalXBeams]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color={stressColor}
                    emissive={stressColor}
                    emissiveIntensity={isHighStress ? 0.3 : 0}
                    roughness={0.6}
                    metalness={0.4}
                    clippingPlanes={clipPlanes}
                    side={THREE.DoubleSide}
                />
            </instancedMesh>

            <instancedMesh
                ref={meshZRef}
                args={[null, null, totalZBeams]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color={stressColor}
                    emissive={stressColor}
                    emissiveIntensity={isHighStress ? 0.3 : 0}
                    roughness={0.6}
                    metalness={0.4}
                    clippingPlanes={clipPlanes}
                    side={THREE.DoubleSide}
                />
            </instancedMesh>
        </group>
    );
}
