import React from 'react';

export default function BuildingModel({
    buildingLength,
    buildingWidth,
    buildingHeight,
    riskScore
}) {
    // Center it above the foundation, starting at y=0, taking up space to y=buildingHeight
    const yPos = buildingHeight / 2;

    // Determine standard building appearance based on risk
    let color = '#1e293b'; // Slate blue/grey default
    let emissive = '#000000';
    let emissiveIntensity = 0;

    if (riskScore > 0.6) {
        // High Risk: Gloomy red theme
        color = '#450a0a';
        emissive = '#7f1d1d';
        emissiveIntensity = 0.4;
    } else if (riskScore > 0.3) {
        // Medium Risk: Warning yellow theme
        color = '#422006';
        emissive = '#b45309';
        emissiveIntensity = 0.3;
    } else {
        // Low Risk: Safe green/blue theme
        color = '#022c22';
        emissive = '#047857';
        emissiveIntensity = 0.2;
    }

    return (
        <mesh position={[0, yPos, 0]} castShadow receiveShadow>
            {/* Box to represent the core building mass */}
            <boxGeometry args={[buildingWidth, buildingHeight, buildingLength]} />

            {/* Glass/metal building aesthetic */}
            <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={emissiveIntensity}
                roughness={0.2}
                metalness={0.8}
                transparent={true}
                opacity={0.85} // Make slightly translucent to see partial structural columns inside
            />
        </mesh>
    );
}
