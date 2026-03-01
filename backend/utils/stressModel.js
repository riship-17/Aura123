// backend/utils/stressModel.js

/**
 * Classical Mechanics Stress Model
 * σ = TotalLoad / FoundationArea
 */

// Standard approximate loads (kN/m2)
const DEAD_LOAD_PER_FLOOR = 4.0;
const LIVE_LOAD_PER_FLOOR = 2.0;

/**
 * @param {number} floors - Number of floors in the structure
 * @param {number} foundationArea - Total footprint area in m2
 * @param {number} safeBearingCapacity - SBC from the soil mapper (kN/m2)
 * @returns {Object} { totalLoadkN, appliedStress, stressRatio }
 */
function calculateStructuralStress(floors, foundationArea, safeBearingCapacity) {
    const validFloors = floors > 0 ? floors : 10;
    const validArea = foundationArea > 0 ? foundationArea : 500; // default 500 sqm if not provided
    const validSBC = safeBearingCapacity > 0 ? safeBearingCapacity : 150; // default medium soil

    const loadPerSqm = validFloors * (DEAD_LOAD_PER_FLOOR + LIVE_LOAD_PER_FLOOR);
    const totalLoadkN = loadPerSqm * validArea;

    // Applied Stress (kPa or kN/m2)
    const appliedStress = totalLoadkN / validArea;

    // Stress Ratio against soil capacity
    const stressRatio = appliedStress / validSBC;

    return {
        totalLoadkN,
        appliedStress: appliedStress.toFixed(2),
        stressRatio: stressRatio.toFixed(3)
    };
}

module.exports = { calculateStructuralStress };
