// backend/utils/scheduleOptimizer.js
// Adaptive Construction Schedule — Risk-Scored, Ranked, Workforce-Aware
//
// Replaces binary threshold rules with continuous risk scoring per task.
// Tasks are ranked by environmental suitability and executed in optimal order.

// ── TASK SENSITIVITY MATRIX ───────────────────────────────────────────────────
// Each coefficient (0–1): how much that environmental factor affects the task.
const TASKS = [
    {
        id: 'foundation_pour',
        label: 'Foundation Pour',
        icon: '🏗️',
        rainSensitivity: 0.8,  // high — rain weakens fresh concrete
        windSensitivity: 0.2,  // low — not crane-dependent
        soilSensitivity: 0.9,  // very high — soil must be stable
        baseDays: 10
    },
    {
        id: 'crane_lift',
        label: 'Tower Crane Lift',
        icon: '🏙️',
        rainSensitivity: 0.2,  // low — crane operates fine in light rain
        windSensitivity: 1.0,  // critical — crane is wind-dominated
        soilSensitivity: 0.1,  // low — crane uses its own foundation
        baseDays: 7
    },
    {
        id: 'steel_tying',
        label: 'Steel Reinforcement Tying',
        icon: '🔩',
        rainSensitivity: 0.2,
        windSensitivity: 0.1,
        soilSensitivity: 0.1,  // nearly weather-independent
        baseDays: 6
    },
    {
        id: 'concrete_curing',
        label: 'Concrete Curing',
        icon: '🌡️',
        rainSensitivity: 0.9,  // high — rain dilutes and cools concrete
        windSensitivity: 0.3,  // moderate — strong wind dries too fast
        soilSensitivity: 0.4,
        baseDays: 14
    },
    {
        id: 'formwork_erection',
        label: 'Formwork Erection',
        icon: '🧱',
        rainSensitivity: 0.4,
        windSensitivity: 0.5,  // high surfaces catch wind
        soilSensitivity: 0.2,
        baseDays: 5
    },
    {
        id: 'backfilling',
        label: 'Backfilling & Compaction',
        icon: '🪨',
        rainSensitivity: 0.7,  // waterlogged soil can't be compacted
        windSensitivity: 0.05,
        soilSensitivity: 0.8,
        baseDays: 4
    }
];

// ── WIND RISK SCALING ─────────────────────────────────────────────────────────
// Convert effective wind (km/h) to a 0–1 normalized risk coefficient.
// 0 km/h = 0.0 risk, 60+ km/h = 1.0 risk
function normalizeWind(effectiveWindKmh) {
    return Math.min(effectiveWindKmh / 60, 1.0);
}

// ── RAIN RISK SCALING ─────────────────────────────────────────────────────────
// rainProbability is 0–100 → normalize to 0–1
function normalizeRain(rainProbability) {
    return Math.min(rainProbability / 100, 1.0);
}

// ── PRIORITY BOOST ────────────────────────────────────────────────────────────
// If a condition is excellent, apply a bonus multiplier to advance this task.
function computePriorityBoost(task, windNorm, rainNorm, stressRatio) {
    let boost = 0;
    // Wind is very low and task is wind-sensitive → advance it now
    if (windNorm < 0.30 && task.windSensitivity > 0.7) boost += 2;
    // Rain probability low and task is rain-sensitive → good window
    if (rainNorm < 0.20 && task.rainSensitivity > 0.6) boost -= 1; // lower risk = better
    return boost;
}

/**
 * Main Optimizer — called every telemetry tick.
 *
 * @param {Object} conditions
 *   - rainProbability:  0–100 (%)
 *   - effectiveWind:    km/h
 *   - stressRatio:      0–1 (from vibration model)
 *   - craneStatus:      'Operational'|'Suspended'
 * @returns {Object} { rankedTasks, activeTask, delayedTask, reallocation, insight }
 */
function optimizeSchedule({ rainProbability, effectiveWind, stressRatio, craneStatus }) {
    const windNorm = normalizeWind(parseFloat(effectiveWind) || 0);
    const rainNorm = normalizeRain(parseFloat(rainProbability) || 0);
    const soilNorm = Math.min(parseFloat(stressRatio) || 0, 1.0);

    // ── Step 1: Compute continuous risk score for each task ─────────────────
    const scored = TASKS.map(task => {
        const baseRisk =
            (rainNorm * task.rainSensitivity) +
            (windNorm * task.windSensitivity) +
            (soilNorm * task.soilSensitivity);

        const boost = computePriorityBoost(task, windNorm, rainNorm, soilNorm);

        // Force crane lift to max risk if crane is suspended
        const finalRisk = task.id === 'crane_lift' && craneStatus === 'Suspended'
            ? 1.0
            : Math.min(Math.max(baseRisk + (boost * 0.1), 0), 1.0);

        // Translate risk to % delay impact
        const delayDays = parseFloat((task.baseDays * finalRisk * 0.5).toFixed(1));
        const aiSavedDays = parseFloat((delayDays * 0.30).toFixed(1)); // AI removes 30% of delay
        const adjustedDays = parseFloat((task.baseDays + delayDays - aiSavedDays).toFixed(1));

        return {
            ...task,
            risk: parseFloat(finalRisk.toFixed(3)),
            riskPercent: Math.round(finalRisk * 100),
            status: finalRisk < 0.3 ? 'Advance' : finalRisk < 0.6 ? 'On Schedule' : finalRisk < 0.85 ? 'Caution' : 'Suspend',
            delayDays,
            aiSavedDays,
            adjustedDays
        };
    });

    // ── Step 2: Sort by risk ascending (safest task first) ──────────────────
    const ranked = [...scored].sort((a, b) => a.risk - b.risk);

    const activeTask = ranked[0];  // Best task to execute now
    const delayedTask = ranked[ranked.length - 1]; // Highest risk → delay

    // ── Step 3: Workforce reallocation logic ────────────────────────────────
    const reallocation = delayedTask.risk > 0.6
        ? `Workforce from "${delayedTask.label}" → reallocated to "${activeTask.label}"`
        : 'No reallocation required — all tasks within safe limits';

    // ── Step 4: Human-readable AI Insight ───────────────────────────────────
    let insight = '';
    if (activeTask.id === 'crane_lift' && windNorm < 0.30) {
        insight = `Wind ${effectiveWind} km/h — optimal for crane lifts. Advancing 2 crane lift tasks to reduce projected ${delayedTask.delayDays}-day delay risk.`;
    } else if (delayedTask.risk > 0.7) {
        insight = `"${delayedTask.label}" risk too high (${delayedTask.riskPercent}%). AI suspending it and advancing "${activeTask.label}" to recover ${activeTask.aiSavedDays + delayedTask.aiSavedDays} days.`;
    } else {
        insight = `Conditions stable. "${activeTask.label}" prioritized (risk: ${activeTask.riskPercent}%). All tasks within executable window.`;
    }

    // ── Step 5: Total project impact ────────────────────────────────────────
    const totalDelayDays = parseFloat(scored.reduce((s, t) => s + t.delayDays, 0).toFixed(1));
    const totalAiSavedDays = parseFloat(scored.reduce((s, t) => s + t.aiSavedDays, 0).toFixed(1));

    return {
        rankedTasks: ranked,
        allTasks: scored,
        activeTask,
        delayedTask,
        reallocation,
        insight,
        totalDelayDays,
        totalAiSavedDays,
        windRisk: Math.round(windNorm * 100),
        rainRisk: Math.round(rainNorm * 100),
        soilRisk: Math.round(soilNorm * 100)
    };
}

module.exports = { optimizeSchedule, TASKS };
