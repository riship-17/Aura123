// backend/utils/scheduleRiskModel.js

/**
 * Probabilistic Schedule Risk Model
 * AdjustedDuration = BaseDuration * (1 + WeatherRiskFactor)
 */

// A coefficient describing how much 1% of rain probability affects standard construction
const RAIN_SENSITIVITY_COEFFICIENT = 0.005;
// Wind sensitivity coefficient 
const WIND_SENSITIVITY_COEFFICIENT = 0.003;

/**
 * @param {number} baseDuration - Baseline task duration in days
 * @param {number} rainProbability - From OpenWeather (0 to 100)
 * @param {number} windSpeed - From OpenWeather (km/h)
 * @returns {number} Adjusted continuous duration in days
 */
function calculateProbabilisticDuration(baseDuration = 10, rainProbability = 0, windSpeed = 0) {
    // WeatherRiskFactor = RainProbability * SensitivityCoefficient
    let weatherRiskFactor = (rainProbability * RAIN_SENSITIVITY_COEFFICIENT);

    // If wind is high, it adds compound risk
    if (windSpeed > 30) {
        weatherRiskFactor += (windSpeed * WIND_SENSITIVITY_COEFFICIENT);
    }

    // AdjustedDuration = BaseDuration * (1 + WeatherRiskFactor)
    const adjustedDuration = baseDuration * (1 + weatherRiskFactor);

    // AI Optimization: The AI can reduce this risk factor by re-allocating resources internally
    // Let's assume AI can claw back 30% of standard weather delays
    const aiRiskReduction = weatherRiskFactor * 0.30;
    const aiOptimizedDuration = baseDuration * (1 + (weatherRiskFactor - aiRiskReduction));

    return {
        baseDuration,
        standardAdjustedDuration: adjustedDuration.toFixed(2),
        aiOptimizedDuration: aiOptimizedDuration.toFixed(2),
        scheduleDelayDays: (adjustedDuration - baseDuration).toFixed(2),
        aiTimeSaved: (adjustedDuration - aiOptimizedDuration).toFixed(2)
    };
}

module.exports = { calculateProbabilisticDuration };
