// backend/utils/generateTelemetry.js
const { mapSoilProperties } = require('./soilEngineeringMapper');
const { calculateConcreteMaturity } = require('./concreteModel');
const { calculateVibration } = require('./vibrationModel');
const { calculateDynamicCost } = require('./costEngine');
const { calculateEffectiveWind, evaluateCraneSafety, msToKmh } = require('./windModel');
const { optimizeSchedule, TASKS } = require('./scheduleOptimizer');
const { computeROI } = require('./roiEngine');

/**
 * Main Environment-Aware Physics Generator
 * `site` is the activeSiteContext object stored per socket.
 * It is mutated in-place to accumulate maturity over time.
 */
function generateTelemetry(site) {
    const {
        weatherData = {},
        soilData = {},
        buildingData = {},
        constructionPhase = 'foundation',
        cementType = 'OPC 43',
        waterCementRatio = 0.45,
        foundationStartTime = null,
        state = {}
    } = site;

    // ── 1. WEATHER ─────────────────────────────────────────────────────────────
    const ambientTemp = typeof weatherData.temperature === 'number' ? weatherData.temperature : 25;
    const rainProbability = typeof weatherData.rainfall === 'number' ? (weatherData.rainfall > 0 ? 80 : 10) : 10;

    // OpenWeather gives wind.speed in m/s — convert to km/h
    const rawWindMs = typeof weatherData.windSpeed === 'number' ? weatherData.windSpeed : 5;
    const rawGustMs = typeof weatherData.windGust === 'number' ? weatherData.windGust : 0;
    const sustainedKmh = msToKmh(rawWindMs);
    const gustKmh = rawGustMs > 0 ? msToKmh(rawGustMs) : 0;

    // ── 2. BUILDING PARAMS ─────────────────────────────────────────────────────
    const floors = parseInt(buildingData.floors) || 10;
    const foundationArea = parseInt(buildingData.foundationArea) || 500;
    const craneHeight = parseInt(buildingData.craneHeight) || (floors * 3);
    const terrain = buildingData.terrain || 'suburban';
    const craneType = buildingData.craneCapacity > 40 ? 'heavy' : buildingData.craneCapacity > 15 ? 'medium' : 'light';

    // ── A. WIND MODEL ──────────────────────────────────────────────────────────
    const windData = calculateEffectiveWind(sustainedKmh, gustKmh, craneHeight, terrain);
    const craneSafety = evaluateCraneSafety(windData.effectiveWind, craneType);

    // ── B. SOIL ────────────────────────────────────────────────────────────────
    const soilProps = mapSoilProperties(soilData);

    // ── C. VIBRATION (Load → Stress → Amplification → %) ──────────────────────
    const builtUpArea = parseInt(buildingData.area) || 500;
    const vibrationData = calculateVibration({
        floors,
        builtUpArea,
        foundationArea,
        soilBearingCapacity: soilProps.soilSBC,
        dynamicFactor: 1.0
    });
    const { vibration, appliedStress, stressRatio, amplification } = vibrationData;

    // ── D. CONCRETE MATURITY (ASTM C1074) ─────────────────────────────────────
    const concreteData = calculateConcreteMaturity({
        ambientTemp,
        cementType,
        waterCementRatio,
        foundationStartTime,
        previousMaturity: state.maturity || 0
    });

    if (!site.state) site.state = {};
    site.state.maturity = parseFloat(concreteData.currentMaturity);

    // ── E. ADAPTIVE SCHEDULE OPTIMIZER ────────────────────────────────────────
    // Replaces the old binary threshold schedule logic entirely.
    const scheduleOpt = optimizeSchedule({
        rainProbability,
        effectiveWind: windData.effectiveWind,
        stressRatio,
        craneStatus: craneSafety.craneStatus
    });

    // ── F. ROI ENGINE — Mathematically Consistent ─────────────────────────────
    // Normalized environmental inputs (0–1)
    const rainNorm = Math.min(rainProbability / 100, 1.0);
    const windNorm = Math.min(parseFloat(windData.effectiveWind) / 60, 1.0);
    const soilNorm = Math.min(parseFloat(stressRatio) || 0, 1.0);

    // computeROI uses: RiskDelay = baseDays × ( rain×sens + wind×sens + soil×sens )
    // then AI absorbs 40% of total delay → DaysSaved × DailyCost = CapitalSaved
    const roi = computeROI(TASKS, {
        rainNorm,
        windNorm,
        soilNorm,
        craneStatus: craneSafety.craneStatus
    });

    // ── G. COST ENGINE (legacy compatibility) ─────────────────────────────────
    // Use optimizer's totalAiSavedDays to drive cost savings
    const costImpact = calculateDynamicCost(craneSafety.craneStatus, {
        aiTimeSaved: roi.aiDaysSaved,
        scheduleDelayDays: roi.totalDelayRisk,
        aiOptimizedDuration: roi.aiOptimizedDuration,
        standardAdjustedDuration: roi.riskAdjustedDuration,
        baseDuration: roi.baseDuration
    });

    return {
        // Concrete curing
        curingTemp: concreteData.concreteTemp,
        strengthMPa: concreteData.strengthMPa,
        strengthPercent: concreteData.strengthPercent,
        pourActive: concreteData.pourActive,
        pourAgeHours: concreteData.pourAgeHours,
        f28: concreteData.f28,
        // Wind
        sustainedWind: windData.sustainedWind,
        gustWind: windData.gustWind,
        windAtHeight: windData.windAtHeight,
        effectiveWind: windData.effectiveWind,
        craneHeight,
        craneStatus: craneSafety.craneStatus,
        craneLimit: craneSafety.craneLimit,
        safetyMargin: craneSafety.safetyMargin,
        // Vibration
        vibration,
        appliedStress,
        stressRatio,
        amplification,
        // Schedule (ranked tasks + ROI-driven durations)
        schedule: {
            ...scheduleOpt,
            // ── ROI-computed fields (override old ad-hoc values) ──────────
            baseDuration: roi.baseDuration,
            totalDelayDays: roi.totalDelayRisk,
            riskAdjustedDuration: roi.riskAdjustedDuration,
            aiOptimizedDuration: roi.aiOptimizedDuration,
            totalAiSavedDays: roi.aiDaysSaved,
            capitalSaved: roi.capitalSaved,
            dailyCost: roi.dailyCost,
            perTaskROI: roi.perTaskROI,
            optimizationEfficiency: roi.optimizationEfficiency
        },
        // Cost (ROI-consistent)
        costImpact: {
            ...costImpact,
            moneySaved: roi.capitalSaved
        },
        timestamp: new Date()
    };
}

module.exports = { generateTelemetry };
