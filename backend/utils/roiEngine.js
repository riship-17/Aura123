// backend/utils/roiEngine.js
//
// 💰 Engineering ROI Analyzer — Mathematically Consistent Engine
//
// Formulas (per user specification):
//   RiskFactor_i  = (RainProbability × RainSensitivity) + (WindFactor × WindSensitivity) + (StressRatio × SoilSensitivity)
//   RiskDelay_i   = BaseDuration_i × RiskFactor_i
//   TotalDelayRisk = Σ RiskDelay_i
//
//   AI Optimization Efficiency (configurable): absorbs a fraction of delay
//   AIDelay       = TotalDelayRisk × (1 - optimizationEfficiency)
//   DaysSaved     = TotalDelayRisk - AIDelay
//
//   CapitalSaved  = DaysSaved × DailyCost
//   DailyCost     = Labor + Equipment + Overhead + IdlePenalty

// ── COST PARAMETERS ────────────────────────────────────────────────────────────
const DAILY_LABOR = 30000;   // $30,000 / day
const DAILY_EQUIPMENT = 15000;  // $15,000 / day
const DAILY_OVERHEAD = 5000;   // $5,000 / day
const CRANE_IDLE_PENALTY = 10000; // +$10k if crane is suspended (idle burn)

// AI recovers 40% of the risk delay through adaptive scheduling
const OPTIMIZATION_EFFICIENCY = 0.40;

/**
 * Compute the full ROI for the Engineering Dashboard.
 *
 * @param {Array<Object>} tasks  — array of task descriptors (from scheduleOptimizer TASKS)
 *   each task must have: baseDays, rainSensitivity, windSensitivity, soilSensitivity
 *
 * @param {Object} conditions
 *   - rainNorm   : 0–1  (rain probability normalized)
 *   - windNorm   : 0–1  (effective wind normalized)
 *   - soilNorm   : 0–1  (stress ratio, clamped 0–1)
 *   - craneStatus: 'Operational' | 'Suspended'
 *
 * @returns {Object}
 *   {
 *     baseDuration,            // Σ baseDays  (no risk, no AI)
 *     totalDelayRisk,          // Σ (baseDays × riskFactor)
 *     riskAdjustedDuration,    // baseDuration + totalDelayRisk
 *     aiOptimizedDuration,     // baseDuration + aiRemainingDelay
 *     aiDaysSaved,             // totalDelayRisk - aiRemainingDelay
 *     capitalSaved,            // aiDaysSaved × dailyCost
 *     dailyCost,               // actual burn rate today
 *     perTaskROI               // per-task breakdown for transparency
 *   }
 */
function computeROI(tasks, conditions) {
    const {
        rainNorm = 0,
        windNorm = 0,
        soilNorm = 0,
        craneStatus = 'Operational'
    } = conditions;

    // ── 1. Daily cost (dynamic — crane penalty if suspended) ──────────────────
    const idlePenalty = craneStatus === 'Suspended' ? CRANE_IDLE_PENALTY : 0;
    const dailyCost = DAILY_LABOR + DAILY_EQUIPMENT + DAILY_OVERHEAD + idlePenalty;

    // ── 2. Per-task risk delay (the user's exact formula) ─────────────────────
    const perTaskROI = tasks.map(task => {
        const riskFactor = parseFloat(
            (
                (rainNorm * task.rainSensitivity) +
                (windNorm * task.windSensitivity) +
                (soilNorm * task.soilSensitivity)
            ).toFixed(4)
        );

        // Clamp to [0, 1]
        const clampedRiskFactor = Math.min(Math.max(riskFactor, 0), 1);
        const riskDelay = parseFloat((task.baseDays * clampedRiskFactor).toFixed(2));

        return {
            id: task.id,
            label: task.label,
            baseDays: task.baseDays,
            riskFactor: clampedRiskFactor,
            riskDelay,
        };
    });

    // ── 3. Project-level aggregates ───────────────────────────────────────────
    const baseDuration = perTaskROI.reduce((s, t) => s + t.baseDays, 0);
    const totalDelayRisk = parseFloat(perTaskROI.reduce((s, t) => s + t.riskDelay, 0).toFixed(2));
    const riskAdjustedDuration = parseFloat((baseDuration + totalDelayRisk).toFixed(2));

    // ── 4. AI optimization ────────────────────────────────────────────────────
    // AI absorbs OPTIMIZATION_EFFICIENCY fraction of the risk delay
    const aiRemainingDelay = parseFloat((totalDelayRisk * (1 - OPTIMIZATION_EFFICIENCY)).toFixed(2));
    const aiDaysSaved = parseFloat((totalDelayRisk - aiRemainingDelay).toFixed(2));
    const aiOptimizedDuration = parseFloat((baseDuration + aiRemainingDelay).toFixed(2));

    // ── 5. Capital saved ──────────────────────────────────────────────────────
    const capitalSaved = parseFloat((aiDaysSaved * dailyCost).toFixed(2));

    return {
        baseDuration,
        totalDelayRisk,
        riskAdjustedDuration,
        aiOptimizedDuration,
        aiDaysSaved,
        capitalSaved,
        dailyCost,
        optimizationEfficiency: OPTIMIZATION_EFFICIENCY,
        perTaskROI
    };
}

module.exports = { computeROI, OPTIMIZATION_EFFICIENCY, DAILY_LABOR, DAILY_EQUIPMENT, DAILY_OVERHEAD };
