import React from 'react';
import { Link } from 'react-router-dom';

// Light theme tokens
const C = {
    pageBg: '#f0f4f8',
    card: '#ffffff',
    cardMuted: '#f8fafc',
    border: '#e2e8f0',
    borderAccent: '#bfdbfe',
    textPrimary: '#0f172a',
    textSecondary: '#475569',
    textMuted: '#64748b',
    blue: '#2563eb',
    indigo: '#4f46e5',
    shadow: '0 4px 20px rgba(0,0,0,0.08)',
    shadowHero: '0 12px 40px rgba(37,99,235,0.10)',
};

export default function Home() {
    return (
        <div style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "80px 20px 60px 20px",
            background: C.pageBg,
            color: C.textPrimary,
            overflowY: "auto",
            fontFamily: "'Inter', system-ui, sans-serif"
        }}>

            {/* ── HERO ─────────────────────────────────────────────────── */}
            <div style={{
                maxWidth: "1000px",
                width: "100%",
                backgroundColor: C.card,
                border: `1px solid ${C.border}`,
                borderRadius: "24px",
                padding: "60px",
                boxShadow: C.shadowHero,
                textAlign: "center",
                marginBottom: "32px"
            }}>
                <h1 style={{
                    fontSize: "52px",
                    fontWeight: "900",
                    margin: "0 0 14px 0",
                    lineHeight: "1.1",
                    background: "linear-gradient(135deg, #1e40af 0%, #7c3aed 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text"
                }}>
                    CreaTech Dynamic Engineering System
                </h1>

                <h2 style={{ fontSize: "22px", fontWeight: "600", color: C.blue, margin: "0 0 28px 0", letterSpacing: "0.3px" }}>
                    AI‑Driven Generative Design &amp; Autonomous Construction Intelligence
                </h2>

                <p style={{ fontSize: "18px", lineHeight: "1.65", color: C.textSecondary, maxWidth: "800px", margin: "0 auto 20px auto", fontWeight: "500" }}>
                    Bridging static architectural assumptions with real‑time environmental intelligence using Machine Learning, geospatial APIs, and predictive structural modeling.
                </p>

                <p style={{ fontSize: "15px", lineHeight: "1.8", color: C.textMuted, maxWidth: "800px", margin: "0 auto", fontWeight: "400" }}>
                    Traditional structural design relies on fixed assumptions about soil stability, environmental loads, and construction conditions.
                    CreaTech transforms this paradigm by integrating live weather intelligence, geotechnical soil data, and AI‑based predictive modeling
                    to dynamically recalibrate structural parameters before construction begins.<br /><br />
                    Our system proactively predicts structural risk, optimizes foundation depth, and adjusts column specifications — ensuring resilience, efficiency, and engineering precision.
                </p>
            </div>

            {/* ── FEATURE GRID ──────────────────────────────────────────── */}
            <div style={{
                maxWidth: "1000px",
                width: "100%",
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "20px",
                marginBottom: "32px"
            }}>
                {/* Card 1 */}
                <div style={{
                    backgroundColor: C.card,
                    border: `1px solid ${C.border}`,
                    borderRadius: "20px",
                    padding: "36px",
                    boxShadow: C.shadow,
                    transition: "box-shadow 0.25s"
                }}
                    onMouseOver={e => e.currentTarget.style.boxShadow = '0 8px 32px rgba(37,99,235,0.13)'}
                    onMouseOut={e => e.currentTarget.style.boxShadow = C.shadow}
                >
                    <h3 style={{ fontSize: "20px", color: C.textPrimary, margin: "0 0 14px 0", display: "flex", alignItems: "center", gap: "10px", fontWeight: 700 }}>
                        <span>🧠</span> Predictive Structural Intelligence
                    </h3>
                    <p style={{ fontSize: "14.5px", color: C.textSecondary, lineHeight: "1.65", marginBottom: "14px" }}>
                        Our machine learning engine is trained on structured civil engineering logic and multi-factor environmental variables.
                    </p>
                    <p style={{ fontSize: "14px", color: C.textMuted, marginBottom: "8px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em" }}>By analyzing:</p>
                    <ul style={{ color: C.textSecondary, fontSize: "14px", lineHeight: "1.85", margin: "0 0 14px 0", paddingLeft: "20px" }}>
                        <li>Real-time weather conditions</li>
                        <li>Soil composition and geotechnical properties</li>
                        <li>Structural configuration parameters</li>
                        <li>Load distribution metrics</li>
                    </ul>
                    <p style={{ fontSize: "14.5px", color: C.textMuted, lineHeight: "1.65", margin: 0 }}>
                        The system simulates potential failure thresholds and predicts structural vulnerability before execution.
                    </p>
                </div>

                {/* Card 2 */}
                <div style={{
                    backgroundColor: C.card,
                    border: `1px solid ${C.border}`,
                    borderRadius: "20px",
                    padding: "36px",
                    boxShadow: C.shadow,
                    transition: "box-shadow 0.25s"
                }}
                    onMouseOver={e => e.currentTarget.style.boxShadow = '0 8px 32px rgba(124,58,237,0.13)'}
                    onMouseOut={e => e.currentTarget.style.boxShadow = C.shadow}
                >
                    <h3 style={{ fontSize: "20px", color: C.textPrimary, margin: "0 0 14px 0", display: "flex", alignItems: "center", gap: "10px", fontWeight: 700 }}>
                        <span>🔄</span> Adaptive Generative Structural Optimization
                    </h3>
                    <p style={{ fontSize: "14px", color: C.textMuted, marginBottom: "8px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em" }}>CreaTech automatically recalibrates:</p>
                    <ul style={{ color: C.textSecondary, fontSize: "14px", lineHeight: "1.85", margin: "0 0 14px 0", paddingLeft: "20px" }}>
                        <li>Foundation depth</li>
                        <li>Column thickness</li>
                        <li>Load-bearing recommendations</li>
                        <li>Risk score estimation</li>
                    </ul>
                    <p style={{ fontSize: "14px", color: C.textMuted, marginBottom: "8px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em" }}>Using live data streams from:</p>
                    <ul style={{ color: C.textSecondary, fontSize: "14px", lineHeight: "1.85", margin: "0 0 14px 0", paddingLeft: "20px" }}>
                        <li>OpenWeather API</li>
                        <li>Soil geospatial datasets</li>
                        <li>AI-optimized regression models</li>
                    </ul>
                    <p style={{ fontSize: "14.5px", color: C.blue, lineHeight: "1.65", margin: 0, fontWeight: "600" }}>
                        The system transforms static blueprints into dynamic, adaptive structural strategies.
                    </p>
                </div>
            </div>

            {/* ── ARCHITECTURE STRIP ────────────────────────────────────── */}
            <div style={{
                maxWidth: "1000px",
                width: "100%",
                backgroundColor: C.card,
                border: `1px solid ${C.border}`,
                borderRadius: "20px",
                padding: "36px",
                marginBottom: "36px",
                textAlign: "center",
                boxShadow: C.shadow
            }}>
                <h3 style={{ fontSize: "19px", color: C.textPrimary, margin: "0 0 8px 0", fontWeight: 700 }}>⚙️ System Architecture</h3>
                <p style={{ fontSize: "14px", color: C.textMuted, marginBottom: "18px" }}>CreaTech seamlessly integrates:</p>
                <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px" }}>
                    {["Geospatial Mapping Interface", "Real-time Environmental APIs", "Soil Intelligence Datasets", "Multi-model Machine Learning", "MongoDB Analytics Storage", "AI Structural Recommendation Engine"].map((tech, i) => (
                        <span key={i} style={{
                            padding: "7px 15px",
                            backgroundColor: "#eff6ff",
                            border: `1px solid ${C.borderAccent}`,
                            borderRadius: "99px",
                            fontSize: "13px",
                            color: C.blue,
                            fontWeight: 600
                        }}>
                            {tech}
                        </span>
                    ))}
                </div>
            </div>

            {/* ── CTA BUTTON ────────────────────────────────────────────── */}
            <div style={{ maxWidth: "800px", width: "100%", textAlign: "center", padding: "20px" }}>
                <p style={{ fontSize: "16px", color: C.textSecondary, marginBottom: "24px", lineHeight: "1.65" }}>
                    Run real-time simulations using your site's GPS location and construction parameters to generate optimized structural recommendations powered by AI.
                </p>
                <Link to="/simulator" style={{ textDecoration: "none" }}>
                    <button style={{
                        padding: "18px 48px",
                        fontSize: "18px",
                        fontWeight: "700",
                        color: "#ffffff",
                        background: "linear-gradient(135deg, #3b82f6 0%, #7c3aed 100%)",
                        border: "none",
                        borderRadius: "16px",
                        cursor: "pointer",
                        boxShadow: "0 8px 24px rgba(37, 99, 235, 0.35)",
                        transition: "all 0.25s ease",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "10px"
                    }}
                        onMouseOver={e => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.boxShadow = "0 14px 32px rgba(37, 99, 235, 0.45)"; }}
                        onMouseOut={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 8px 24px rgba(37, 99, 235, 0.35)"; }}
                    >
                        🚀 Launch AI Simulator
                    </button>
                </Link>
            </div>

        </div>
    );
}
