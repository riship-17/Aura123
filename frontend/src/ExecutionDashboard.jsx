import React, { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { io } from "socket.io-client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import './ExecutionDashboard.css';

const BAR_COLORS = ['#64748b', '#dc2626', '#059669'];

const statusColors = {
    'Advance': { bg: '#dcfce7', border: '#059669', text: '#059669' },
    'On Schedule': { bg: '#dbeafe', border: '#2563eb', text: '#2563eb' },
    'Caution': { bg: '#fef3c7', border: '#d97706', text: '#d97706' },
    'Suspend': { bg: '#fee2e2', border: '#dc2626', text: '#dc2626' },
};

export default function ExecutionDashboard() {
    const location = useLocation();
    const { weatherData, soilData, mlPredictions } = location.state || {};

    const [sensorState, setSensorState] = useState(null);
    const [pourStarted, setPourStarted] = useState(false);
    const socketRef = useRef(null);

    const engineering = location.state?.constructionData?.engineering || {};
    const cementType = engineering.cementType || 'OPC 43';
    const waterCementRatio = engineering.waterCementRatio || 0.45;

    useEffect(() => {
        const backendUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:5050";
        const socket = io(backendUrl, {
            transports: ['websocket', 'polling'],
            upgrade: true,
            secure: true
        });
        socketRef.current = socket;

        socket.on("connect", () => {
            if (weatherData || mlPredictions) {
                const mergedBuildingData = {
                    ...(location.state?.constructionData?.building || {}),
                    ...(location.state?.constructionData?.engineering || {})
                };
                socket.emit("initializeSite", {
                    latitude: location.state?.latitude || 0,
                    longitude: location.state?.longitude || 0,
                    weatherData,
                    soilData,
                    buildingData: mergedBuildingData,
                    constructionPhase: "foundation"
                });
            }
        });

        socket.on("sensorData", (data) => setSensorState(data));
        return () => { socket.disconnect(); };
    }, [weatherData, soilData, mlPredictions, location.state]);

    const handleStartPour = () => {
        if (!socketRef.current) return;
        socketRef.current.emit("startPour", { cementType, waterCementRatio, startTime: Date.now() });
        setPourStarted(true);
    };

    const sched = sensorState?.schedule;
    const chartData = sched ? [
        { name: "Base Plan", days: sched.baseDuration || 0 },
        { name: "Risk-Adjusted", days: sched.riskAdjustedDuration || 0 },
        { name: "AI Optimized", days: sched.aiOptimizedDuration || 0 },
    ] : [];

    return (
        <div className="execution-dashboard-container">

            {/* ── HEADER ─────────────────────────────────────────────────── */}
            <div className="dashboard-header">
                <h1>Autonomous Execution & Optimization</h1>
                <p>Live Construction Twin • Risk-Ranked Scheduling • Adaptive Execution</p>
                {weatherData && (
                    <div className="context-badge">📡 Live Context Sync Active</div>
                )}
            </div>

            {/* ── LOADING ─────────────────────────────────────────────────── */}
            {!sensorState && (
                <div className="loading-state">
                    <div className="spinner"></div>
                    <p>Connecting to Live Site Sensors via WebSockets…</p>
                </div>
            )}

            {sensorState && (
                <div className="dashboard-content">

                    {/* ── CONCRETE CURING PANEL ─────────────────────────── */}
                    <div className="curing-panel">
                        {/* Internal Temp */}
                        <div className="curing-stat">
                            <div className="stat-label">🌡️ Concrete Internal Temp</div>
                            <div className="stat-value amber">{sensorState.curingTemp}°C</div>
                            <div className="stat-sub">Ambient + hydration heat</div>
                        </div>
                        {/* Strength */}
                        <div className="curing-stat">
                            <div className="stat-label">💪 Strength Gain</div>
                            <div className={`stat-value ${pourStarted ? 'green' : 'muted'}`}>
                                {pourStarted ? `${sensorState.strengthPercent}%` : '—'}
                            </div>
                            <div className="stat-sub">
                                {pourStarted ? `${sensorState.strengthMPa} MPa / ${sensorState.f28} MPa · Age: ${sensorState.pourAgeHours}h` : 'Pour not started'}
                            </div>
                        </div>
                        {/* Cement */}
                        <div className="curing-stat">
                            <div className="stat-label">🧱 Cement / W-C Ratio</div>
                            <div className="stat-value primary">{cementType} / {waterCementRatio}</div>
                        </div>
                        {/* Button */}
                        <div className="curing-action">
                            <button
                                onClick={handleStartPour}
                                disabled={pourStarted}
                                className={`btn-pour ${pourStarted ? 'started' : 'ready'}`}>
                                {pourStarted ? '✅ Pour In Progress' : '🚀 Start Foundation Pour'}
                            </button>
                        </div>
                    </div>

                    {/* ── SENSORS GRID ──────────────────────────────────── */}
                    <div className="sensors-grid">
                        {/* Wind */}
                        <div className={`sensor-card ${parseFloat(sensorState.effectiveWind) > sensorState.craneLimit ? 'danger' : ''}`}>
                            <div className="sensor-icon">💨</div>
                            <div className="sensor-info">
                                <h4>Crane Wind</h4>
                                <div className="sensor-value">{sensorState.effectiveWind} <span className="unit">km/h</span></div>
                                <div className="sensor-details">
                                    <span>🌬 Sustained: {sensorState.sustainedWind} km/h</span><br />
                                    <span>⚡ Gust: {sensorState.gustWind} km/h</span><br />
                                    <span>📏 At {sensorState.craneHeight}m: {sensorState.windAtHeight} km/h</span><br />
                                    <span className={sensorState.safetyMargin < 0 ? 'text-danger' : 'text-success'}>
                                        {sensorState.safetyMargin >= 0 ? `✅ Margin: +${sensorState.safetyMargin}` : `🚨 Over by ${Math.abs(sensorState.safetyMargin)}`} km/h
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Vibration */}
                        <div className={`sensor-card ${parseFloat(sensorState.vibration) > 70 ? 'danger' : parseFloat(sensorState.vibration) > 45 ? 'warning' : ''}`}>
                            <div className="sensor-icon">📳</div>
                            <div className="sensor-info">
                                <h4>Foundation Vibration</h4>
                                <div className="sensor-value">{sensorState.vibration} <span className="unit">%</span></div>
                                <div className="sensor-details">
                                    <span>⚖️ Stress: {sensorState.appliedStress} kN/m²</span><br />
                                    <span>📊 Ratio: {sensorState.stressRatio} (σ/SBC)</span><br />
                                    <span>🔊 Amp: ×{sensorState.amplification}</span><br />
                                    <span className={parseFloat(sensorState.stressRatio) > 0.8 ? 'text-danger' : 'text-success'}>
                                        {parseFloat(sensorState.stressRatio) > 0.8 ? '🚨 High stress' : '✅ Safe limits'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Crane */}
                        <div className="sensor-card">
                            <div className="sensor-icon">⚙️</div>
                            <div className="sensor-info">
                                <h4>Tower Crane</h4>
                                <div className={`sensor-value ${sensorState.craneStatus === 'Suspended' ? 'danger-text' : 'safe-text'}`}>
                                    {sensorState.craneStatus}
                                </div>
                                <div className="sensor-details" style={{ marginTop: 6 }}>Limit: {sensorState.craneLimit} km/h</div>
                            </div>
                        </div>
                    </div>

                    {/* ── AI SCHEDULE SECTION ───────────────────────────── */}
                    {sched && (
                        <>
                            {/* AI Decision Banner */}
                            <div className="ai-decision-banner">
                                <span className="banner-icon">🧠</span>
                                <div>
                                    <div className="banner-label">AI Optimization Decision</div>
                                    <div className="banner-text">{sched.insight}</div>
                                    <div className="banner-subtext">🔁 {sched.reallocation}</div>
                                </div>
                            </div>

                            {/* Environmental Risk Bars */}
                            <div className="risk-bars-container">
                                {[
                                    { label: 'Rain Risk', value: sched.rainRisk, colorClass: 'sky' },
                                    { label: 'Wind Risk', value: sched.windRisk, colorClass: 'violet' },
                                    { label: 'Soil Risk', value: sched.soilRisk, colorClass: 'amber' },
                                ].map(r => (
                                    <div key={r.label} className={`risk-bar-card ${r.colorClass}`}>
                                        <div className="risk-bar-label">{r.label}</div>
                                        <div className="risk-bar-track">
                                            <div className="risk-bar-fill" style={{ width: `${r.value}%` }} />
                                        </div>
                                        <div className="risk-bar-value">{r.value}%</div>
                                    </div>
                                ))}
                            </div>

                            {/* Ranked Task List */}
                            <div className="ranked-tasks-panel">
                                <div className="panel-header">
                                    <span className="panel-title">⚡ Adaptive Construction Schedule</span>
                                    <span className="panel-subtitle">Ranked by environmental risk ↑</span>
                                </div>
                                {sched.rankedTasks.map((task, i) => {
                                    const sc = statusColors[task.status] || statusColors['On Schedule'];
                                    return (
                                        <div key={task.id} className={`task-row ${i === 0 ? 'execute-now' : ''}`}>
                                            <div className="task-rank">{i + 1}</div>
                                            <div className="task-details">
                                                <div className="task-name">
                                                    {task.icon} {task.label}
                                                    {i === 0 && <span className="execute-badge">← EXECUTE NOW</span>}
                                                </div>
                                                <div className="task-risk-track">
                                                    <div className="task-risk-fill" style={{ width: `${task.riskPercent}%`, background: sc.border }} />
                                                </div>
                                            </div>
                                            <div className="task-metrics">
                                                <div className="task-risk-val">{task.riskPercent}% risk</div>
                                                <div className="task-delay-val">+{task.delayDays}d</div>
                                            </div>
                                            <div className="task-status" style={{ border: `1px solid ${sc.border}`, background: sc.bg, color: sc.text }}>
                                                {task.status}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* ── ROI ANALYZER ───────────────────────────────── */}
                            <div className="roi-panel">
                                <h3>💰 Engineering ROI Analyzer</h3>

                                {/* Metric Cards */}
                                <div className="roi-metrics-grid">
                                    {[
                                        { label: 'Base Duration', value: `${sched.baseDuration} days`, colorClass: 'muted', icon: '📅', sub: 'No risk, no AI' },
                                        { label: 'Risk-Adjusted', value: `${sched.riskAdjustedDuration} days`, colorClass: 'red', icon: '⚠️', sub: `+${sched.totalDelayDays}d delay` },
                                        { label: 'AI Optimized', value: `${sched.aiOptimizedDuration} days`, colorClass: 'green', icon: '🤖', sub: `${Math.round((sched.optimizationEfficiency || 0.4) * 100)}% absorbed` },
                                        { label: 'AI Days Saved', value: `${sched.totalAiSavedDays} days`, colorClass: 'blue', icon: '⏱️', sub: 'vs unoptimized' },
                                        { label: 'Capital Saved', value: `$${(sched.capitalSaved || sensorState.costImpact?.moneySaved || 0).toLocaleString()}`, colorClass: 'amber', icon: '💵', sub: `@$${((sched.dailyCost || 50000) / 1000).toFixed(0)}k/day` },
                                    ].map(m => (
                                        <div key={m.label} className={`roi-metric-card ${m.colorClass}`}>
                                            <div className="metric-icon">{m.icon}</div>
                                            <div className="metric-label">{m.label}</div>
                                            <div className="metric-value">{m.value}</div>
                                            <div className="metric-sub">{m.sub}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Bar Chart */}
                                <div className="chart-container">
                                    <ResponsiveContainer width="100%" height={200}>
                                        <BarChart data={chartData} margin={{ top: 10, right: 24, left: -16, bottom: 0 }}>
                                            <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                                            <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} domain={[0, 'dataMax + 8']} unit=" d" />
                                            <Tooltip
                                                cursor={{ fill: 'rgba(37,99,235,0.06)' }}
                                                contentStyle={{ backgroundColor: '#ffffff', border: `1px solid #e2e8f0`, borderRadius: 8, color: '#0f172a', fontSize: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                                                formatter={(v) => [`${v} days`]}
                                            />
                                            <Bar dataKey="days" radius={[5, 5, 0, 0]}>
                                                {chartData.map((_, index) => (
                                                    <Cell key={`cell-${index}`} fill={BAR_COLORS[index]} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>

                                {/* Per-Task Risk Breakdown Table */}
                                {sched.perTaskROI && (
                                    <div className="roi-table-container">
                                        <div className="roi-table-header">
                                            <span className="roi-table-title">🧮 Per-Task Risk Delay Calculation</span>
                                            <span className="roi-table-subtitle">RiskDelay = BaseDays × RiskFactor</span>
                                        </div>
                                        <div className="roi-table-grid">
                                            {['Task', 'Base', 'Risk %', 'Delay'].map(h => (
                                                <div key={h} className="roi-th">{h}</div>
                                            ))}
                                            {sched.perTaskROI.map((t, i) => {
                                                const riskClass = t.riskFactor < 0.3 ? 'text-green' : t.riskFactor < 0.6 ? 'text-amber' : 'text-red';
                                                return (
                                                    <React.Fragment key={t.id}>
                                                        <div className="roi-td title">{t.label}</div>
                                                        <div className="roi-td muted">{t.baseDays}d</div>
                                                        <div className={`roi-td bold ${riskClass}`}>{(t.riskFactor * 100).toFixed(1)}%</div>
                                                        <div className="roi-td bold text-amber">+{t.riskDelay}d</div>
                                                    </React.Fragment>
                                                );
                                            })}
                                            {/* Totals */}
                                            <div className="roi-td footer title">Total</div>
                                            <div className="roi-td footer">{sched.baseDuration}d</div>
                                            <div className="roi-td footer">—</div>
                                            <div className="roi-td footer text-red bold">+{sched.totalDelayDays}d</div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            )}
        </div>
    );
}
