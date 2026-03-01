import React, { useRef, useLayoutEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

export default function Columns({
    numColumnsX,
    numColumnsZ,
    gridSpacing,
    columnThickness,
    buildingHeight,
    isOptimized,
    stressColor,
    isHighStress,
    clipPlanes
}) {
    const count = numColumnsX * numColumnsZ;
    const meshRef = useRef();

    // Track thickness for animation
    const currentThickness = useRef(columnThickness);

    // Generate grid positions and labels once
    const gridPositions = useMemo(() => {
        const list = [];
        const offsetX = (numColumnsX * gridSpacing) / 2 - (gridSpacing / 2);
        const offsetZ = (numColumnsZ * gridSpacing) / 2 - (gridSpacing / 2);

        // Letters for X axis (A, B, C...) and Numbers for Z axis (1, 2, 3...)
        const getLabel = (x, z) => {
            const letter = String.fromCharCode(65 + x); // 65 is 'A'
            return `${letter}${z + 1}`;
        };

        for (let x = 0; x < numColumnsX; x++) {
            for (let z = 0; z < numColumnsZ; z++) {
                const posX = (x * gridSpacing) - offsetX;
                const posZ = (z * gridSpacing) - offsetZ;
                list.push({ posX, posZ, label: getLabel(x, z) });
            }
        }
        return list;
    }, [numColumnsX, numColumnsZ, gridSpacing]);


    const updateMatrices = (thickness) => {
        if (!meshRef.current) return;

        const tempObject = new THREE.Object3D();

        for (let i = 0; i < gridPositions.length; i++) {
            const { posX, posZ } = gridPositions[i];
            const posY = buildingHeight / 2;

            tempObject.position.set(posX, posY, posZ);
            tempObject.scale.set(thickness, buildingHeight, thickness);
            tempObject.updateMatrix();

            meshRef.current.setMatrixAt(i, tempObject.matrix);
        }
        meshRef.current.instanceMatrix.needsUpdate = true;
    };

    useLayoutEffect(() => {
        updateMatrices(currentThickness.current);
    }, [gridPositions, buildingHeight]);

    useFrame((state, delta) => {
        // Morph thickness
        if (Math.abs(currentThickness.current - columnThickness) > 0.001) {
            currentThickness.current = THREE.MathUtils.damp(currentThickness.current, columnThickness, 4, delta);
            updateMatrices(currentThickness.current);
        }

        // High stress vibration!
        if (isHighStress && meshRef.current && !isOptimized) {
            const time = state.clock.elapsedTime;
            meshRef.current.position.x = Math.sin(time * 30) * 0.02;
        } else if (meshRef.current) {
            meshRef.current.position.x = 0;
        }
    });

    return (
        <group>
            <instancedMesh
                ref={meshRef}
                args={[null, null, count]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color={stressColor}
                    emissive={stressColor}
                    emissiveIntensity={isOptimized ? 0.3 : (isHighStress ? 0.6 : 0.1)}
                    roughness={0.4}
                    metalness={0.8}
                    clippingPlanes={clipPlanes}
                    side={THREE.DoubleSide}
                />
            </instancedMesh>

            {/* HTML Labels mapping over top of columns */}
            {gridPositions.map((col, idx) => (
                <Html
                    key={idx}
                    position={[col.posX, buildingHeight + 0.5, col.posZ]}
                    center
                    distanceFactor={50} // Scales html text size relative to camera distance
                    zIndexRange={[100, 0]}
                >
                    <div style={{
                        color: '#cbd5e1',
                        background: 'rgba(15, 23, 42, 0.8)',
                        border: '1px solid rgba(148, 163, 184, 0.4)',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '12px',
                        fontFamily: 'monospace',
                        userSelect: 'none',
                        pointerEvents: 'none'
                    }}>
                        {col.label}
                    </div>
                </Html>
            ))}
        </group>
    );
}
