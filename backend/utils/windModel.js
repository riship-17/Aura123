// backend/utils/windModel.js
// Height-Corrected, Gust-Aware Crane Wind Engineering Model
// Reference: Wind Power Law Profile (ASCE 7 / AS 1170.2)

// Standard terrain exponents (alpha)
const TERRAIN_ALPHA = {
    coastal: 0.14,
    open: 0.14,
    suburban: 0.18,
    urban: 0.22
};

// Crane safety limits (km/h)
const CRANE_LIMITS = {
    light: 45,  // Small tower crane / mobile crane
    medium: 50,  // Standard construction tower crane
    heavy: 60   // Large luffing jib crane
};

/**
 * Step 1: Convert m/s to km/h (OpenWeather gives m/s)
 */
function msToKmh(ms) {
    return ms * 3.6;
}

/**
 * Step 2: Height Correction using Wind Power Law
 * Vh = V10 × (H / 10)^α
 *
 * @param {number} baseWindKmh - Wind speed at 10m from weather API (km/h)
 * @param {number} craneHeightM - Height of crane hook (meters)
 * @param {string} terrain - 'coastal'|'open'|'suburban'|'urban'
 * @returns {number} Height-corrected wind speed (km/h)
 */
function adjustForHeight(baseWindKmh, craneHeightM, terrain = 'suburban') {
    const alpha = TERRAIN_ALPHA[terrain] || 0.20;
    const height = Math.max(craneHeightM, 10); // minimum 10m (API measurement height)
    return baseWindKmh * Math.pow(height / 10, alpha);
}

/**
 * Step 3: Effective Wind Speed including Gust Factor
 * V_effective = V_height + 0.3 × V_gust
 *
 * @param {number} baseWindKmh - Sustained wind from API at 10m (km/h)
 * @param {number} gustWindKmh - Gust wind from API (km/h); if 0, estimated as baseWind × 1.3
 * @param {number} craneHeightM - Crane hook height in meters
 * @param {string} terrain - Terrain category
 * @returns {Object} Full wind parameters
 */
function calculateEffectiveWind(baseWindKmh, gustWindKmh, craneHeightM, terrain = 'suburban') {
    // Estimate gust if API doesn't provide it
    const effectiveGust = gustWindKmh > 0 ? gustWindKmh : baseWindKmh * 1.3;

    // Height-corrected sustained wind
    const windAtHeight = adjustForHeight(baseWindKmh, craneHeightM, terrain);

    // Effective wind = height-corrected sustained + gust fraction
    const effectiveWind = windAtHeight + (0.3 * effectiveGust);

    return {
        sustainedWind: parseFloat(baseWindKmh.toFixed(2)),
        gustWind: parseFloat(effectiveGust.toFixed(2)),
        windAtHeight: parseFloat(windAtHeight.toFixed(2)),
        effectiveWind: parseFloat(effectiveWind.toFixed(2)),
        craneHeight: craneHeightM,
        terrain
    };
}

/**
 * Step 4: Crane Safety Evaluation
 * @param {number} effectiveWind - km/h
 * @param {string} craneType - 'light'|'medium'|'heavy'
 * @returns {{ craneStatus, craneLimit, safetyMargin }}
 */
function evaluateCraneSafety(effectiveWind, craneType = 'medium') {
    const craneLimit = CRANE_LIMITS[craneType] || CRANE_LIMITS.medium;
    const safetyMargin = craneLimit - effectiveWind;
    const craneStatus = effectiveWind > craneLimit ? 'Suspended' : 'Operational';

    return {
        craneStatus,
        craneLimit,
        safetyMargin: parseFloat(safetyMargin.toFixed(2))
    };
}

module.exports = {
    msToKmh,
    adjustForHeight,
    calculateEffectiveWind,
    evaluateCraneSafety,
    CRANE_LIMITS,
    TERRAIN_ALPHA
};
