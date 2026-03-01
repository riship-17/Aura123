// backend/utils/soilEngineeringMapper.js

/**
 * Maps ISRIC Soil API composition data to structural engineering properties
 *
 * @param {Object} soilComposition - { clayPercent, sandPercent, siltPercent }
 * @returns {Object} { soilEs: number, soilSBC: number, dampingRatio: number } 
 *    - Es: Modulus of Elasticity (MPa)
 *    - SBC: Safe Bearing Capacity (kN/m2)
 *    - dampingRatio: dimensionless ratio for vibration absorption
 */
function mapSoilProperties(soilComposition) {
    const clay = soilComposition?.clayPercent || 30;
    const sand = soilComposition?.sandPercent || 40;
    // const silt = soilComposition?.siltPercent || 30;

    let soilEs = 30; // Default medium (MPa)
    let soilSBC = 150; // Default SBC (kN/m2)
    let dampingRatio = 0.05; // Default

    // Logic: Clay-dominant soil — soft, high water retention, moderate bearing
    if (clay > 40) {
        soilEs = 15;
        soilSBC = 200;  // kN/m² — soft clay/stiff clay range (IS 6403)
        dampingRatio = 0.08;
    }
    // Logic: Sand-dominant soil — stiff, drains well, high bearing capacity
    else if (sand > 50) {
        soilEs = 60;
        soilSBC = 450;  // kN/m² — dense sand / gravel (BS 8004 reference)
        dampingRatio = 0.03;
    }
    // Logic: Balanced loam / silt-clay mix — medium stiffness
    else {
        soilEs = 35;
        soilSBC = 300;  // kN/m² — firm/stiff loam (standard mid-range)
        dampingRatio = 0.05;
    }

    return { soilEs, soilSBC, dampingRatio };
}

module.exports = { mapSoilProperties };
