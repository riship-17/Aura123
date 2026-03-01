// backend/utils/costEngine.js

/**
 * Dynamic ROI & Cost Engine
 * DailyCost = Labor + Equipment + Overhead + IdlePenalty
 */

const BASE_DAILY_LABOR = 30000;
const BASE_DAILY_EQUIPMENT = 15000;
const BASE_DAILY_OVERHEAD = 5000;

/**
 * @param {string} craneStatus - "Operational" or "Suspended"
 * @param {Object} scheduleImpact - Return object from scheduleRiskModel
 * @returns {Object} { financialImpact, moneySaved, dailyBurnRate }
 */
function calculateDynamicCost(craneStatus, scheduleImpact) {

    // If crane is suspended, idle equipment penalty shoots up (rent is still paid, labor is idle)
    let idlePenalty = 0;
    if (craneStatus === "Suspended") {
        idlePenalty = 10000; // Extra $10k burn per day for idle large equip
    }

    const currentDailyBurnRate = BASE_DAILY_LABOR + BASE_DAILY_EQUIPMENT + BASE_DAILY_OVERHEAD + idlePenalty;

    // Standard financial loss without AI
    const delayDays = parseFloat(scheduleImpact.scheduleDelayDays) || 0;
    const financialImpact = delayDays * currentDailyBurnRate;

    // Money saved = aiTimeSaved * daily burn
    const aiDaysSaved = parseFloat(scheduleImpact.aiTimeSaved) || 0;
    const moneySaved = aiDaysSaved * currentDailyBurnRate;

    return {
        dailyBurnRate: currentDailyBurnRate,
        financialImpact: parseFloat(financialImpact.toFixed(2)),
        moneySaved: parseFloat(moneySaved.toFixed(2))
    };
}

module.exports = { calculateDynamicCost };
