// backend/utils/vibrationModel.js
// Physics-Informed Foundation Vibration Model
//
// Vibration % = normalized structural response index (0–100%)
// It represents: Applied Load vs Soil Resistance → Amplification → %
//
// Formula chain:
//   P     = floors × builtUpArea × (deadLoad + liveLoad)   [kN]
//   σ     = P / foundationArea                              [kN/m²]
//   R     = σ / SBC                                         [dimensionless stress ratio]
//   Amp   = 1 / (1 - R)                                     [amplification factor]
//   Vib % = baseVibration × Amp × dynamicFactor            [clamped 0–100]

const DEAD_LOAD = 4;  // kN/m² (standard structural dead load)
const LIVE_LOAD = 2;  // kN/m² (standard construction live load)
const BASE_VIBRATION = 20; // % — baseline from heavy construction equipment

/**
 * Calculate physics-informed foundation vibration index.
 *
 * @param {Object} params
 *   - floors:              number of floors
 *   - builtUpArea:         total gross floor area (m²)
 *   - foundationArea:      footprint of the foundation (m²)
 *   - soilBearingCapacity: SBC from soilEngineeringMapper (kN/m²)
 *   - dynamicFactor:       equipment dynamic multiplier (default 1.2)
 * @returns {Object} { totalLoad, appliedStress, stressRatio, amplification, vibration }
 */
function calculateVibration({
    floors,
    builtUpArea,
    foundationArea,
    soilBearingCapacity,
    dynamicFactor = 1.2
}) {
    const f = Math.max(parseInt(floors) || 10, 1);
    const A = Math.max(parseFloat(builtUpArea) || 500, 1);
    const Af = Math.max(parseFloat(foundationArea) || 300, 1);
    const SBC = Math.max(parseFloat(soilBearingCapacity) || 150, 1);

    // Step 1: Total structural load (kN)
    const totalLoad = f * A * (DEAD_LOAD + LIVE_LOAD) * dynamicFactor;

    // Step 2: Applied stress on foundation (kN/m²)
    const appliedStress = totalLoad / Af;

    // Step 3: Stress ratio (how loaded is the soil?)
    const stressRatio = appliedStress / SBC;

    // Step 4: Amplification factor — nonlinear rise as stress → capacity
    const cappedRatio = Math.min(stressRatio, 0.95); // avoid singularity
    const amplification = 1 / (1 - cappedRatio);

    // Step 5: Vibration % — clamped 0–100
    let vibration = BASE_VIBRATION * amplification;
    vibration = Math.min(Math.max(vibration, 0), 100);

    return {
        totalLoad: parseFloat(totalLoad.toFixed(1)),
        appliedStress: parseFloat(appliedStress.toFixed(2)),
        stressRatio: parseFloat(stressRatio.toFixed(3)),
        amplification: parseFloat(amplification.toFixed(3)),
        vibration: parseFloat(vibration.toFixed(2))
    };
}

module.exports = { calculateVibration };
