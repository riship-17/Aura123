import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "./Home";
import Simulator from "./Simulator";
import ExecutionDashboard from "./ExecutionDashboard";
import Threads from "./Threads";
import StaggeredMenu from "./StaggeredMenu";
import "./App.css";

export default function App() {
  const menuItems = [
    { label: 'Home', ariaLabel: 'Go to home page', link: '/' },
    { label: 'Simulator', ariaLabel: 'Launch Simulator', link: '/simulator' },
    { label: 'Execution Twin', ariaLabel: 'Site Execution Dashboard', link: '/execution' },
    { label: 'Architecture', ariaLabel: 'View Architecture', link: '#' },
    { label: 'GitHub', ariaLabel: 'View Repository', link: '#' }
  ];

  const socialItems = [
    { label: 'Twitter', link: 'https://twitter.com' },
    { label: 'GitHub', link: 'https://github.com' },
    { label: 'LinkedIn', link: 'https://linkedin.com' }
  ];

  return (
    <Router>
      <div style={{
        position: "relative",
        width: "100vw",
        height: "100vh",
        backgroundColor: "#0f172a",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        overflow: "hidden"
      }}>
        {/* Global WebGL Background Animation */}
        <Threads amplitude={1} distance={0} enableMouseInteraction color={[0.145, 0.388, 0.922]} />

        {/* Routers - Sits on top of WebGL background */}
        <div style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 10,
          overflowY: "auto"
        }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/execution" element={<ExecutionDashboard />} />
          </Routes>
        </div>

        {/* Global Navigation Menu */}
        <StaggeredMenu
          position="right"
          items={menuItems}
          socialItems={socialItems}
          displaySocials={true}
          displayItemNumbering={true}
          menuButtonColor="#ffffff"
          openMenuButtonColor="#ffffff"
          changeMenuColorOnOpen={true}
          colors={['#1e293b', '#0f172a']} /* Slate colors to match the app theme */
          logoUrl=""
          accentColor="#3b82f6" /* Blue accent to match the Threads background */
        />
      </div>
    </Router>
  );
}
