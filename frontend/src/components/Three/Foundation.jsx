import React, { useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

export default function Foundation({
    buildingLength,
    buildingWidth,
    foundationDepth,
    numColumnsX,
    numColumnsZ,
    gridSpacing,
    isOptimized,
    stressColor,
    isHighStress,
    clipPlanes
}) {
    const raftRef = useRef();
    const footingsRef = useRef();

    const currentDepth = useRef(foundationDepth);

    const margin = 2; // Extra width/length for the foundation block around the building footprint
    const fLength = buildingLength + margin;
    const fWidth = buildingWidth + margin;

    const count = numColumnsX * numColumnsZ;

    const updateMatrices = (depth) => {
        // 1. Update Raft foundation
        if (raftRef.current) {
            raftRef.current.scale.y = depth;
            raftRef.current.position.y = -(depth / 2);
        }

        // 2. Update column footings (pad foundations)
        if (footingsRef.current) {
            const tempObject = new THREE.Object3D();
            let i = 0;

            const offsetX = (numColumnsX * gridSpacing) / 2 - (gridSpacing / 2);
            const offsetZ = (numColumnsZ * gridSpacing) / 2 - (gridSpacing / 2);

            const footingThickness = 0.5;
            const footingSize = gridSpacing * 0.4;

            for (let x = 0; x < numColumnsX; x++) {
                for (let z = 0; z < numColumnsZ; z++) {
                    const posX = (x * gridSpacing) - offsetX;
                    const posZ = (z * gridSpacing) - offsetZ;

                    const posY = -(footingThickness / 2);

                    tempObject.position.set(posX, posY, posZ);
                    tempObject.scale.set(footingSize, footingThickness, footingSize);
                    tempObject.updateMatrix();

                    footingsRef.current.setMatrixAt(i++, tempObject.matrix);
                }
            }
            footingsRef.current.instanceMatrix.needsUpdate = true;
        }
    };

    useLayoutEffect(() => {
        updateMatrices(currentDepth.current);
    }, [numColumnsX, numColumnsZ, gridSpacing]);

    useFrame((state, delta) => {
        let needsUpdate = false;
        if (Math.abs(currentDepth.current - foundationDepth) > 0.001) {
            currentDepth.current = THREE.MathUtils.damp(currentDepth.current, foundationDepth, 4, delta);
            needsUpdate = true;
        }

        if (needsUpdate) {
            updateMatrices(currentDepth.current);
        }

        // High stress vibration
        if (isHighStress && raftRef.current && footingsRef.current && !isOptimized) {
            const time = state.clock.elapsedTime;
            const shake = Math.sin(time * 25) * 0.01;
            raftRef.current.position.x = shake;
            footingsRef.current.position.x = shake;
        } else if (raftRef.current && footingsRef.current) {
            raftRef.current.position.x = 0;
            footingsRef.current.position.x = 0;
        }
    });

    return (
        <group>
            {/* Main Raft Base */}
            <mesh ref={raftRef} castShadow receiveShadow>
                <boxGeometry args={[fWidth, 1, fLength]} />
                <meshStandardMaterial
                    color={stressColor}
                    emissive={stressColor}
                    emissiveIntensity={isOptimized ? 0.3 : (isHighStress ? 0.4 : 0.1)}
                    roughness={0.7}
                    clippingPlanes={clipPlanes}
                    side={THREE.DoubleSide}
                />
            </mesh>

            {/* Individual Column Footing Pads */}
            <instancedMesh
                ref={footingsRef}
                args={[null, null, count]}
                castShadow
                receiveShadow
            >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial
                    color="#1e293b"
                    roughness={0.8}
                    clippingPlanes={clipPlanes}
                    side={THREE.DoubleSide}
                />
            </instancedMesh>

            {/* Foundation Depth Indicator HTML Label */}
            <Html
                position={[fWidth / 2 + 1, -(foundationDepth / 2), 0]}
                center
                distanceFactor={60}
            >
                <div style={{
                    color: '#38bdf8',
                    background: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid currentColor',
                    padding: '4px 8px',
                    borderRadius: '4px',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                }}>
                    <span style={{ fontSize: '10px', opacity: 0.7 }}>DEPTH START</span>
                    <strong>{currentDepth.current.toFixed(2)}m</strong>
                </div>
            </Html>
        </group>
    );
}
