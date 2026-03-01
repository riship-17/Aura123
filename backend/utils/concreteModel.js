// backend/utils/concreteModel.js
// ASTM C1074 Maturity Method — Full Physics Implementation

const DATUM_TEMP = -10; // °C — industry standard

/**
 * Step 1: Hydration Heat Mapping
 * Maps cement type to the heat gain above ambient temperature (°C).
 */
function getHydrationHeat(cementType) {
    const type = (cementType || '').toUpperCase().replace(/\s/g, '');
    if (type.includes('OPC53')) return 5;
    if (type.includes('OPC43')) return 4;
    if (type.includes('PPC')) return 3;
    return 3; // safe default
}

/**
 * Step 2: Strength Rate Constant k
 * k depends on w/c ratio — higher w/c = slower early strength gain.
 * Based on the formula: k = 0.0004 / w/c
 */
function getK(waterCementRatio) {
    const wcr = parseFloat(waterCementRatio) || 0.45;
    return 0.0004 / wcr;
}

/**
 * Step 3: 28-Day Design Strength from Cement Type
 */
function getF28(cementType) {
    const type = (cementType || '').toUpperCase().replace(/\s/g, '');
    if (type.includes('OPC53')) return 53;
    if (type.includes('OPC43')) return 43;
    if (type.includes('PPC')) return 38;
    return 40; // default
}

/**
 * Step 4: Maturity Index Update
 * M(t) += (Tc - T0) × Δt
 *
 * @param {number} previousMaturity - accumulated maturity index (°C·hr)
 * @param {number} concreteTemp - internal concrete temperature (°C)
 * @param {number} deltaHours - time elapsed since last update (hours)
 */
function updateMaturity(previousMaturity, concreteTemp, deltaHours) {
    if (concreteTemp <= DATUM_TEMP) return previousMaturity; // no gain below datum
    return previousMaturity + (concreteTemp - DATUM_TEMP) * deltaHours;
}

/**
 * Step 5: Strength from Maturity
 * fc(t) = f28 × (1 - e^(-k × M))
 */
function calculateStrength(f28, maturity, k) {
    const strength = f28 * (1 - Math.exp(-k * maturity));
    return Math.min(Math.max(strength, 0), f28);
}

/**
 * Main export — called every telemetry tick
 *
 * @param {Object} params
 *   - ambientTemp: from weather API (°C)
 *   - cementType: user input ("OPC 43", "OPC 53", "PPC")
 *   - waterCementRatio: user input (e.g. 0.45)
 *   - foundationStartTime: Date.now() when pour started (ms), null if not started
 *   - previousMaturity: accumulated maturity from socket state
 */
function calculateConcreteMaturity({
    ambientTemp = 25,
    cementType = 'OPC 43',
    waterCementRatio = 0.45,
    foundationStartTime = null,
    previousMaturity = 0
}) {
    // 1. Concrete internal temp = ambient + hydration heat
    const hydrationHeat = getHydrationHeat(cementType);
    const concreteTemp = ambientTemp + hydrationHeat;

    // 2. Compute elapsed hours since pour was started
    let deltaHours = 0;
    let elapsedHours = 0;
    if (foundationStartTime) {
        elapsedHours = (Date.now() - foundationStartTime) / 3_600_000;
        // ── SIMULATION ACCELERATION ──────────────────────────────────────────
        // Real concrete cures over hours/days. For demo purposes:
        // Each 3-second tick = 15 simulated minutes of curing time.
        // This means ~24hrs of curing is visible in ~6 minutes of real time.
        // Adjust SIM_SPEED_MINUTES to change the rate.
        const SIM_SPEED_MINUTES = 15; // minutes of curing per real tick
        deltaHours = SIM_SPEED_MINUTES / 60;
    }

    // 3. Update maturity (only accumulates after pour started)
    const currentMaturity = foundationStartTime
        ? updateMaturity(previousMaturity, concreteTemp, deltaHours)
        : 0;

    // 4. Strength calculation
    const f28 = getF28(cementType);
    const k = getK(waterCementRatio);
    const strengthMPa = calculateStrength(f28, currentMaturity, k);
    const strengthPercent = (strengthMPa / f28) * 100;

    // 5. Pour status — show simulated age (not real wall-clock hours)
    const pourActive = !!foundationStartTime;
    // Simulated age = accumulated maturity / (avgTemp - datum)
    const avgEffectiveTemp = concreteTemp - DATUM_TEMP;
    const simulatedAge = avgEffectiveTemp > 0 ? currentMaturity / avgEffectiveTemp : 0;
    const pourAgeHours = simulatedAge.toFixed(1);

    return {
        concreteTemp: concreteTemp.toFixed(2),
        hydrationHeat,
        currentMaturity: currentMaturity.toFixed(1),
        strengthMPa: strengthMPa.toFixed(2),
        strengthPercent: strengthPercent.toFixed(1),
        f28,
        pourActive,
        pourAgeHours
    };
}

module.exports = {
    calculateConcreteMaturity,
    getHydrationHeat,
    getF28,
    getK
};
