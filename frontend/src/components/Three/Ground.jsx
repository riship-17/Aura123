import React from 'react';

export default function Ground({ buildingLength, buildingWidth }) {
    // Make the ground plane large enough to comfortably encompass the building and a wide margin
    const size = Math.max(buildingLength, buildingWidth) * 3 + 20;

    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[size, size]} />
            <meshStandardMaterial
                color="#080c14" // Deep dark engineering theme
                opacity={0.8}
                transparent
            />
            {/* Optional: Add a subtle grid helper here if desired, 
          but often Drei's <Grid /> in the main scene is cleaner */}
        </mesh>
    );
}
