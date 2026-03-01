import React, { useState, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Environment, Html } from '@react-three/drei';
import * as THREE from 'three';

import Ground from './Ground';
import Foundation from './Foundation';
import Columns from './Columns';
import Beams from './Beams';
import Slabs from './Slabs';
import CoreShaft from './CoreShaft';
import SoilLayer from './SoilLayer';

export default function ThreeScene({ constructionData, weatherData, soilData, mlPredictions }) {
    const [isOptimized, setIsOptimized] = useState(false);
    const [isSectionView, setIsSectionView] = useState(false);
    const [isExplodedView, setIsExplodedView] = useState(false);

    // 1. ENGINE PARAMETERS
    const floors = constructionData?.building?.floors || 10;
    const area = constructionData?.building?.area || 5000;
    const currentFDepth = parseFloat(constructionData?.structure?.foundationDepth || 2.0);
    const currentColThick = parseFloat(constructionData?.structure?.columnThickness || 500) / 1000;

    const idealFDepth = mlPredictions?.idealFoundationDepth || currentFDepth;
    const idealColThick = (mlPredictions?.idealColumnThickness || (currentColThick * 1000)) / 1000;
    const riskScore = mlPredictions?.riskScore || 0;

    const activeFDepth = isOptimized ? idealFDepth : currentFDepth;
    const activeColThick = isOptimized ? idealColThick : currentColThick;

    // 2. DERIVED PARAMETERS
    const floorHeight = 3;
    const buildingHeight = floors * floorHeight;
    const buildingWidth = Math.sqrt(area);
    const buildingLength = Math.sqrt(area);
    const gridSpacing = 4;

    const numColumnsX = Math.max(2, Math.ceil(buildingWidth / gridSpacing));
    const numColumnsZ = Math.max(2, Math.ceil(buildingLength / gridSpacing));

    // 3. STRESS MATH
    const baseStress = isOptimized ? Math.max(0.1, riskScore - 0.4) : riskScore;
    const stressRatio = baseStress;
    const isHighStress = stressRatio > 0.8;

    let stressColor = '#10b981'; // Green
    if (stressRatio > 0.8) {
        stressColor = '#ef4444'; // Red
    } else if (stressRatio > 0.5) {
        stressColor = '#f59e0b'; // Yellow
    }

    const riskGlow = isHighStress ? '#ef4444' : '#0ea5e9';

    // 4. SECTION VIEW CLIPPING PLANE (cuts exactly down the middle on X axis if active)
    const clipPlanes = useMemo(() => {
        return isSectionView ? [new THREE.Plane(new THREE.Vector3(1, 0, 0), 0)] : [];
    }, [isSectionView]);

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            {/* Enable local clipping on the WebGL renderer explicitly */}
            <Canvas gl={{ localClippingEnabled: true }} shadows camera={{ position: [buildCameraDist(buildingWidth, buildingHeight), buildingHeight, buildCameraDist(buildingWidth, buildingHeight)], fov: 45 }}>

                {/* PBR Environment Lighting - removed Environment preset="city" due to network fetch failures */}
                <ambientLight intensity={0.6} />
                <directionalLight
                    castShadow
                    position={[50, 80, 50]}
                    intensity={1.5}
                    shadow-mapSize={[1024, 1024]}
                    shadow-camera-far={500}
                    shadow-camera-left={-100}
                    shadow-camera-right={100}
                    shadow-camera-top={100}
                    shadow-camera-bottom={-100}
                    shadow-bias={-0.0005}
                />

                <pointLight position={[0, buildingHeight / 2, 0]} intensity={isHighStress ? 3 : 0} color={riskGlow} distance={buildingWidth * 1.5} />
                <pointLight position={[-30, 30, -30]} intensity={0.5} color="#4338ca" />

                {/* Global Group */}
                <group position={[0, activeFDepth / 2, 0]}>
                    <SoilLayer
                        buildingLength={buildingLength}
                        buildingWidth={buildingWidth}
                        soilData={soilData}
                        clipPlanes={clipPlanes}
                    />

                    <Ground
                        buildingLength={buildingLength}
                        buildingWidth={buildingWidth}
                    />

                    <Foundation
                        buildingLength={buildingLength}
                        buildingWidth={buildingWidth}
                        foundationDepth={activeFDepth}
                        numColumnsX={numColumnsX}
                        numColumnsZ={numColumnsZ}
                        gridSpacing={gridSpacing}
                        isOptimized={isOptimized}
                        stressColor={stressColor}
                        isHighStress={isHighStress}
                        clipPlanes={clipPlanes}
                    />

                    <CoreShaft
                        buildingLength={buildingLength}
                        buildingWidth={buildingWidth}
                        floors={floors}
                        floorHeight={floorHeight}
                        stressColor={stressColor}
                        isHighStress={isHighStress}
                        clipPlanes={clipPlanes}
                    />

                    <Slabs
                        buildingLength={buildingLength}
                        buildingWidth={buildingWidth}
                        floors={floors}
                        floorHeight={floorHeight}
                        stressColor={stressColor}
                        isExplodedView={isExplodedView}
                        clipPlanes={clipPlanes}
                    />

                    <Beams
                        numColumnsX={numColumnsX}
                        numColumnsZ={numColumnsZ}
                        gridSpacing={gridSpacing}
                        columnThickness={activeColThick}
                        floors={floors}
                        floorHeight={floorHeight}
                        stressColor={stressColor}
                        isHighStress={isHighStress}
                        isExplodedView={isExplodedView}
                        clipPlanes={clipPlanes}
                    />

                    <Columns
                        numColumnsX={numColumnsX}
                        numColumnsZ={numColumnsZ}
                        gridSpacing={gridSpacing}
                        columnThickness={activeColThick}
                        buildingHeight={buildingHeight}
                        isOptimized={isOptimized}
                        stressColor={stressColor}
                        isHighStress={isHighStress}
                        clipPlanes={clipPlanes}
                    />
                </group>

                <OrbitControls
                    makeDefault
                    autoRotate={!isSectionView && !isExplodedView}
                    autoRotateSpeed={0.5}
                    minPolarAngle={0}
                    maxPolarAngle={Math.PI / 2 - 0.05}
                    minDistance={20}
                    maxDistance={400}
                />

                <fog attach="fog" args={['#0f172a', 50, 400]} />
            </Canvas>

            {/* BIM Unified Control Panel */}
            <div style={{
                position: 'absolute',
                bottom: '20px',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'rgba(15, 23, 42, 0.85)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(100, 116, 139, 0.4)',
                padding: '15px 25px',
                borderRadius: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '15px',
                boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                zIndex: 10,
                minWidth: '350px'
            }}>
                {/* Row 1: AI Override toggle */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: isOptimized ? '#64748b' : '#38bdf8' }}>Current Design</span>

                    <button
                        onClick={() => setIsOptimized(!isOptimized)}
                        style={{
                            width: '50px',
                            height: '26px',
                            borderRadius: '13px',
                            background: isOptimized ? '#3b82f6' : '#475569',
                            border: 'none',
                            position: 'relative',
                            cursor: 'pointer',
                            transition: 'background 0.3s'
                        }}
                    >
                        <div style={{
                            position: 'absolute',
                            top: '3px',
                            left: isOptimized ? '27px' : '3px',
                            width: '20px',
                            height: '20px',
                            background: '#fff',
                            borderRadius: '50%',
                            transition: 'left 0.3s',
                            boxShadow: '0 2px 5px rgba(0,0,0,0.2)'
                        }} />
                    </button>
                    <span style={{ fontSize: '14px', fontWeight: '600', color: isOptimized ? '#38bdf8' : '#64748b' }}>AI Optimized</span>
                </div>

                {/* Row 2: BIM Visual Toggles */}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <button
                        onClick={() => setIsSectionView(!isSectionView)}
                        style={{
                            flex: 1,
                            marginRight: '10px',
                            padding: '8px 0',
                            borderRadius: '8px',
                            background: isSectionView ? '#3b82f6' : 'rgba(255,255,255,0.05)',
                            border: isSectionView ? '1px solid #60a5fa' : '1px solid rgba(255,255,255,0.1)',
                            color: isSectionView ? '#fff' : '#94a3b8',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                    >
                        ✂️ Section View
                    </button>

                    <button
                        onClick={() => setIsExplodedView(!isExplodedView)}
                        style={{
                            flex: 1,
                            marginLeft: '10px',
                            padding: '8px 0',
                            borderRadius: '8px',
                            background: isExplodedView ? '#8b5cf6' : 'rgba(255,255,255,0.05)',
                            border: isExplodedView ? '1px solid #a78bfa' : '1px solid rgba(255,255,255,0.1)',
                            color: isExplodedView ? '#fff' : '#94a3b8',
                            fontSize: '13px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                        }}
                    >
                        💥 Exploded View
                    </button>
                </div>
            </div>
        </div>
    );
}

function buildCameraDist(width, height) {
    return Math.max(width, height) * 1.5 + 40;
}
