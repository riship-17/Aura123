import React, { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import { io } from "socket.io-client";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Cell, ResponsiveContainer } from "recharts";
import "./ExecutionDashboard.css";

// ── Light-theme colour tokens (mirrors CSS vars) ──────────────────────────
const C = {
    pageBg: '#f0f4f8',
    card: '#ffffff',
    cardAlt: '#f8fafc',
    inset: '#f1f5f9',
    border: '#e2e8f0',
    borderStrong: '#cbd5e1',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#94a3b8',
    blue: '#2563eb',
    sky: '#0ea5e9',
    green: '#059669',
    amber: '#d97706',
    red: '#dc2626',
    violet: '#7c3aed',
    // Tinted backgrounds
    blueBg: '#eff6ff',
    greenBg: '#ecfdf5',
    amberBg: '#fffbeb',
    redBg: '#fef2f2',
    violetBg: '#f5f3ff',
};

const SHADOW = '0 1px 4px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.05)';
const SHADOW_MD = '0 4px 14px rgba(0,0,0,0.10), 0 1px 4px rgba(0,0,0,0.06)';
const RADIUS = { sm: 8, md: 12, lg: 16 };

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
            extraHeaders: {
                "Bypass-Tunnel-Reminder": "true",
                "ngrok-skip-browser-warning": "true"
            }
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
                <h1>Autonomous Execution &amp; Optimization</h1>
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
                    <div style={{
                        background: C.card, border: `1px solid ${C.border}`,
                        borderRadius: RADIUS.lg, padding: '20px 28px',
                        display: 'flex', alignItems: 'center', gap: 36, flexWrap: 'wrap',
                        boxShadow: SHADOW
                    }}>
                        {/* Internal Temp */}
                        <div>
                            <div style={{ color: C.textMuted, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 5, fontWeight: 600 }}>🌡️ Concrete Internal Temp</div>
                            <div style={{ fontSize: 30, fontWeight: 800, color: C.amber }}>{sensorState.curingTemp}°C</div>
                            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 3 }}>Ambient + hydration heat</div>
                        </div>
                        {/* Strength */}
                        <div>
                            <div style={{ color: C.textMuted, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 5, fontWeight: 600 }}>💪 Strength Gain</div>
                            <div style={{ fontSize: 30, fontWeight: 800, color: pourStarted ? C.green : C.borderStrong }}>
                                {pourStarted ? `${sensorState.strengthPercent}%` : '—'}
                            </div>
                            <div style={{ fontSize: 11, color: C.textMuted, marginTop: 3 }}>
                                {pourStarted ? `${sensorState.strengthMPa} MPa / ${sensorState.f28} MPa · Age: ${sensorState.pourAgeHours}h` : 'Pour not started'}
                            </div>
                        </div>
                        {/* Cement */}
                        <div>
                            <div style={{ color: C.textMuted, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 5, fontWeight: 600 }}>🧱 Cement / W-C Ratio</div>
                            <div style={{ fontSize: 18, fontWeight: 700, color: C.textPrimary }}>{cementType} / {waterCementRatio}</div>
                        </div>
                        {/* Button */}
                        <div style={{ marginLeft: 'auto' }}>
                            <button
                                onClick={handleStartPour}
                                disabled={pourStarted}
                                style={{
                                    padding: '12px 28px',
                                    background: pourStarted ? C.inset : `linear-gradient(135deg, ${C.amber}, ${C.red})`,
                                    color: pourStarted ? C.textMuted : '#fff',
                                    border: `1px solid ${pourStarted ? C.border : 'transparent'}`,
                                    borderRadius: RADIUS.sm,
                                    fontWeight: 700, fontSize: 13,
                                    cursor: pourStarted ? 'default' : 'pointer',
                                    textTransform: 'uppercase', letterSpacing: '0.06em',
                                    boxShadow: pourStarted ? 'none' : '0 2px 8px rgba(217,119,6,0.3)'
                                }}>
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
                                <div style={{ fontSize: 10, color: C.textMuted, marginTop: 6, lineHeight: 1.75 }}>
                                    <span>🌬 Sustained: {sensorState.sustainedWind} km/h</span><br />
                                    <span>⚡ Gust: {sensorState.gustWind} km/h</span><br />
                                    <span>📏 At {sensorState.craneHeight}m: {sensorState.windAtHeight} km/h</span><br />
                                    <span style={{ color: sensorState.safetyMargin < 0 ? C.red : C.green, fontWeight: 600 }}>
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
                                <div style={{ fontSize: 10, color: C.textMuted, marginTop: 6, lineHeight: 1.75 }}>
                                    <span>⚖️ Stress: {sensorState.appliedStress} kN/m²</span><br />
                                    <span>📊 Ratio: {sensorState.stressRatio} (σ/SBC)</span><br />
                                    <span>🔊 Amp: ×{sensorState.amplification}</span><br />
                                    <span style={{ color: parseFloat(sensorState.stressRatio) > 0.8 ? C.red : C.green, fontWeight: 600 }}>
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
                                <div style={{ fontSize: 10, color: C.textMuted, marginTop: 6 }}>Limit: {sensorState.craneLimit} km/h</div>
                            </div>
                        </div>
                    </div>

                    {/* ── AI SCHEDULE SECTION ───────────────────────────── */}
                    {sched && (
                        <>
                            {/* AI Decision Banner */}
                            <div style={{
                                background: `linear-gradient(135deg, ${C.blueBg}, #e0e7ff)`,
                                border: `1px solid #bfdbfe`,
                                borderRadius: RADIUS.md, padding: '16px 20px',
                                display: 'flex', alignItems: 'flex-start', gap: 14,
                                boxShadow: SHADOW
                            }}>
                                <span style={{ fontSize: 24 }}>🧠</span>
                                <div>
                                    <div style={{ color: C.blue, fontSize: 10, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 5 }}>AI Optimization Decision</div>
                                    <div style={{ color: C.textPrimary, fontSize: 13, lineHeight: 1.65 }}>{sched.insight}</div>
                                    <div style={{ color: C.amber, fontSize: 11, marginTop: 8, fontWeight: 600 }}>🔁 {sched.reallocation}</div>
                                </div>
                            </div>

                            {/* Environmental Risk Bars */}
                            <div style={{ display: 'flex', gap: 14 }}>
                                {[
                                    { label: 'Rain Risk', value: sched.rainRisk, color: C.sky, bg: '#e0f2fe' },
                                    { label: 'Wind Risk', value: sched.windRisk, color: C.violet, bg: C.violetBg },
                                    { label: 'Soil Risk', value: sched.soilRisk, color: C.amber, bg: C.amberBg },
                                ].map(r => (
                                    <div key={r.label} style={{
                                        flex: 1, background: r.bg, border: `1px solid ${r.color}44`,
                                        borderRadius: RADIUS.sm, padding: '12px 16px', boxShadow: SHADOW
                                    }}>
                                        <div style={{ color: C.textMuted, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8, fontWeight: 600 }}>{r.label}</div>
                                        <div style={{ height: 6, background: `${r.color}22`, borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
                                            <div style={{ height: '100%', width: `${r.value}%`, background: r.color, borderRadius: 4, transition: 'width 0.5s ease' }} />
                                        </div>
                                        <div style={{ color: r.color, fontSize: 15, fontWeight: 700 }}>{r.value}%</div>
                                    </div>
                                ))}
                            </div>

                            {/* Ranked Task List */}
                            <div style={{
                                background: C.card, border: `1px solid ${C.border}`,
                                borderRadius: RADIUS.lg, overflow: 'hidden', boxShadow: SHADOW
                            }}>
                                <div style={{ padding: '13px 18px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: C.cardAlt }}>
                                    <span style={{ color: C.blue, fontWeight: 700, fontSize: 13 }}>⚡ Adaptive Construction Schedule</span>
                                    <span style={{ color: C.textMuted, fontSize: 11 }}>Ranked by environmental risk ↑</span>
                                </div>
                                {sched.rankedTasks.map((task, i) => {
                                    const sc = statusColors[task.status] || statusColors['On Schedule'];
                                    return (
                                        <div key={task.id} style={{
                                            padding: '13px 18px',
                                            borderBottom: i < sched.rankedTasks.length - 1 ? `1px solid ${C.border}` : 'none',
                                            display: 'flex', alignItems: 'center', gap: 14,
                                            background: i === 0 ? '#f0fdf4' : 'transparent',
                                            transition: 'background 0.2s'
                                        }}>
                                            <div style={{
                                                width: 26, height: 26, borderRadius: '50%',
                                                background: i === 0 ? C.green : C.inset,
                                                border: `1px solid ${i === 0 ? C.green : C.border}`,
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 11, fontWeight: 700,
                                                color: i === 0 ? '#fff' : C.textMuted, flexShrink: 0
                                            }}>{i + 1}</div>
                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                <div style={{ color: C.textPrimary, fontSize: 13, fontWeight: i === 0 ? 700 : 500 }}>
                                                    {task.icon} {task.label}
                                                    {i === 0 && <span style={{ marginLeft: 8, fontSize: 10, color: C.green, fontWeight: 700, background: '#dcfce7', padding: '2px 7px', borderRadius: 10 }}>← EXECUTE NOW</span>}
                                                </div>
                                                <div style={{ height: 3, background: C.inset, borderRadius: 2, marginTop: 7, overflow: 'hidden' }}>
                                                    <div style={{ height: '100%', width: `${task.riskPercent}%`, background: sc.border, borderRadius: 2, transition: 'width 0.5s ease' }} />
                                                </div>
                                            </div>
                                            <div style={{ color: C.textMuted, fontSize: 11, textAlign: 'right', flexShrink: 0 }}>
                                                <div style={{ fontWeight: 600 }}>{task.riskPercent}% risk</div>
                                                <div style={{ color: C.borderStrong, fontSize: 10 }}>+{task.delayDays}d</div>
                                            </div>
                                            <div style={{
                                                padding: '3px 11px', borderRadius: 20,
                                                border: `1px solid ${sc.border}`, background: sc.bg,
                                                color: sc.text, fontSize: 10, fontWeight: 700,
                                                letterSpacing: '0.05em', flexShrink: 0
                                            }}>{task.status}</div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* ── ROI ANALYZER ───────────────────────────────── */}
                            <div className="savings-panel">
                                <h3>💰 Engineering ROI Analyzer</h3>

                                {/* 5 Metric Cards */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(148px, 1fr))', gap: 14, marginBottom: 22 }}>
                                    {[
                                        { label: 'Base Duration', value: `${sched.baseDuration} days`, color: C.textSecondary, bg: C.inset, border: C.border, icon: '📅', sub: 'No risk, no AI' },
                                        { label: 'Risk-Adjusted', value: `${sched.riskAdjustedDuration} days`, color: C.red, bg: '#fff5f5', border: '#fca5a5', icon: '⚠️', sub: `+${sched.totalDelayDays}d delay` },
                                        { label: 'AI Optimized', value: `${sched.aiOptimizedDuration} days`, color: C.green, bg: '#f0fdf4', border: '#86efac', icon: '🤖', sub: `${Math.round((sched.optimizationEfficiency || 0.4) * 100)}% absorbed` },
                                        { label: 'AI Days Saved', value: `${sched.totalAiSavedDays} days`, color: C.blue, bg: C.blueBg, border: '#93c5fd', icon: '⏱️', sub: 'vs unoptimized' },
                                        { label: 'Capital Saved', value: `$${(sched.capitalSaved || sensorState.costImpact?.moneySaved || 0).toLocaleString()}`, color: C.amber, bg: C.amberBg, border: '#fcd34d', icon: '💵', sub: `@$${((sched.dailyCost || 50000) / 1000).toFixed(0)}k/day` },
                                    ].map(m => (
                                        <div key={m.label} style={{
                                            background: m.bg, border: `1px solid ${m.border}`,
                                            borderRadius: RADIUS.md, padding: '14px 16px',
                                            boxShadow: SHADOW
                                        }}>
                                            <div style={{ fontSize: 18, marginBottom: 5 }}>{m.icon}</div>
                                            <div style={{ color: C.textMuted, fontSize: 9, textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 5, fontWeight: 700 }}>{m.label}</div>
                                            <div style={{ color: m.color, fontSize: 19, fontWeight: 800 }}>{m.value}</div>
                                            <div style={{ color: C.textMuted, fontSize: 10, marginTop: 4 }}>{m.sub}</div>
                                        </div>
                                    ))}
                                </div>

                                {/* Bar Chart */}
                                <div className="chart-container" style={{ marginBottom: 22 }}>
                                    <ResponsiveContainer width="100%" height={200}>
                                        <BarChart data={chartData} margin={{ top: 10, right: 24, left: -16, bottom: 0 }}>
                                            <XAxis dataKey="name" stroke={C.textMuted} fontSize={11} tickLine={false} axisLine={false} />
                                            <YAxis stroke={C.textMuted} fontSize={11} tickLine={false} axisLine={false} domain={[0, 'dataMax + 8']} unit=" d" />
                                            <Tooltip
                                                cursor={{ fill: 'rgba(37,99,235,0.06)' }}
                                                contentStyle={{ backgroundColor: C.card, border: `1px solid ${C.border}`, borderRadius: RADIUS.sm, color: C.textPrimary, fontSize: 12 }}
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
                                    <div style={{ border: `1px solid ${C.border}`, borderRadius: RADIUS.md, overflow: 'hidden' }}>
                                        <div style={{ padding: '11px 16px', borderBottom: `1px solid ${C.border}`, background: C.cardAlt, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ color: C.blue, fontWeight: 700, fontSize: 13 }}>🧮 Per-Task Risk Delay Calculation</span>
                                            <span style={{ color: C.textMuted, fontSize: 10 }}>RiskDelay = BaseDays × RiskFactor</span>
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 58px 78px 78px' }}>
                                            {['Task', 'Base', 'Risk %', 'Delay'].map(h => (
                                                <div key={h} style={{ padding: '7px 14px', color: C.textMuted, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 700, borderBottom: `1px solid ${C.border}`, background: C.inset }}>{h}</div>
                                            ))}
                                            {sched.perTaskROI.map((t, i) => {
                                                const riskColor = t.riskFactor < 0.3 ? C.green : t.riskFactor < 0.6 ? C.amber : C.red;
                                                const isLast = i === sched.perTaskROI.length - 1;
                                                const rowBorder = isLast ? 'none' : `1px solid ${C.border}`;
                                                return (
                                                    <React.Fragment key={t.id}>
                                                        <div style={{ padding: '9px 14px', color: C.textPrimary, fontSize: 12.5, borderBottom: rowBorder }}>{t.label}</div>
                                                        <div style={{ padding: '9px 14px', color: C.textSecondary, fontSize: 12.5, borderBottom: rowBorder }}>{t.baseDays}d</div>
                                                        <div style={{ padding: '9px 14px', color: riskColor, fontSize: 12.5, fontWeight: 700, borderBottom: rowBorder }}>{(t.riskFactor * 100).toFixed(1)}%</div>
                                                        <div style={{ padding: '9px 14px', color: C.amber, fontSize: 12.5, fontWeight: 700, borderBottom: rowBorder }}>+{t.riskDelay}d</div>
                                                    </React.Fragment>
                                                );
                                            })}
                                            {/* Totals */}
                                            <div style={{ padding: '9px 14px', color: C.blue, fontSize: 13, fontWeight: 700, borderTop: `2px solid ${C.border}`, background: C.blueBg }}>Total</div>
                                            <div style={{ padding: '9px 14px', color: C.blue, fontSize: 13, fontWeight: 700, borderTop: `2px solid ${C.border}`, background: C.blueBg }}>{sched.baseDuration}d</div>
                                            <div style={{ padding: '9px 14px', color: C.blue, fontSize: 13, fontWeight: 700, borderTop: `2px solid ${C.border}`, background: C.blueBg }}>—</div>
                                            <div style={{ padding: '9px 14px', color: C.red, fontSize: 13, fontWeight: 800, borderTop: `2px solid ${C.border}`, background: C.blueBg }}>+{sched.totalDelayDays}d</div>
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
