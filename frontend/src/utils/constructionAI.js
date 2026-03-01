import { baseSchedule, recalculateSchedule } from './scheduleModel';

// Rule-Based Construction AI Engine

export function evaluateConstructionState(sensorData) {
    const {
        windSpeed,
        rainProbability,
        vibration,
        curingTemp
    } = sensorData;

    let craneStatus = "Operational";
    let foundationStatus = "On Schedule";
    let steelWorkStatus = "On Schedule";
    let alerts = [];

    // Crane Wind Safety Rule
    if (windSpeed > 45) {
        craneStatus = "Suspended";
        alerts.push("High wind speed. Crane operations paused.");
    }

    // Rain Impact Rule
    if (rainProbability > 60) {
        foundationStatus = "Rescheduled";
        steelWorkStatus = "Advanced";
        alerts.push("Heavy rain predicted. Foundation pour rescheduled.");
    }

    // Vibration Safety Rule
    if (vibration > 85) {
        alerts.push("High foundation vibration detected.");
    }

    // Concrete Curing Rule
    if (curingTemp < 10) {
        foundationStatus = "Delayed - Low Temp";
        alerts.push("Low curing temperature slowing strength gain.");
    }

    return {
        craneStatus,
        foundationStatus,
        steelWorkStatus,
        alerts
    };
}

// Cost & Time Savings Engine
export function calculateSavings(sensorData) {
    const baselineDuration = baseSchedule.reduce(
        (sum, task) => sum + task.duration,
        0
    );

    const { totalDuration: adjustedTotal, updatedSchedule } = recalculateSchedule(sensorData, baseSchedule);

    // Determine standard delay impact if we just let tasks sit
    let standardDelayImpact = adjustedTotal - baselineDuration;

    // AI Productivity Mode: If AI detects a delay in Foundation, it advances Steel
    let aiCorrectedDuration = adjustedTotal;
    let aiSavedDays = 0;

    if (sensorData.rainProbability > 60) {
        // If rain delays the foundation, AI swaps the steel team to an indoor/prep sub-task, grabbing back 2 days of critical path time
        aiSavedDays = 2;
        aiCorrectedDuration -= aiSavedDays;
    }

    // Cost Engineering formulas (Daily burn rate)
    const dailyLabor = 30000;
    const dailyEquipment = 15000;
    const dailyOverhead = 5000;
    const totalDailyCost = dailyLabor + dailyEquipment + dailyOverhead;

    const financialImpact = standardDelayImpact * totalDailyCost;
    const moneySaved = aiSavedDays * totalDailyCost;

    return {
        baselineDuration,
        standardAdjustedDuration: adjustedTotal,
        aiOptimizedDuration: aiCorrectedDuration,
        standardDelayImpact,
        timeSaved: aiSavedDays,
        financialImpact,
        moneySaved,
        schedule: updatedSchedule
    };
}
