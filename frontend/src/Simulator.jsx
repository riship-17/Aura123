import "leaflet/dist/leaflet.css";
import React, { useState, useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import MapComponent from "./MapComponent";
import ConstructionForm from "./ConstructionForm";
import ThreeScene from "./components/Three/ThreeScene";
import "./Simulator.css";

const BACKEND = import.meta.env.VITE_BACKEND_URL || "http://localhost:5050";

export default function Simulator() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const [markerPosition, setMarkerPosition] = useState(null);
  const [mapCenter, setMapCenter] = useState(null);
  const [confirmedLocation, setConfirmedLocation] = useState(null);

  const [weatherData, setWeatherData] = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState(null);

  const [soilData, setSoilData] = useState(null);
  const [isLoadingSoil, setIsLoadingSoil] = useState(false);
  const [soilError, setSoilError] = useState(null);

  const [constructionData, setConstructionData] = useState(null);
  const [isSubmittingFinal, setIsSubmittingFinal] = useState(false);
  const [finalMessage, setFinalMessage] = useState(null);
  const [mlPredictions, setMlPredictions] = useState(null);
  const [hasFormChanged, setHasFormChanged] = useState(false);

  const debounceRef = useRef(null);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchEnvironmentData = async (lat, lng) => {
    setIsLoadingWeather(true);
    setWeatherError(null);
    setWeatherData(null);
    setIsLoadingSoil(true);
    setSoilError(null);
    setSoilData(null);

    try {
      const headers = {
        "Bypass-Tunnel-Reminder": "true",
        "ngrok-skip-browser-warning": "true"
      };
      const weatherPromise = fetch(`${BACKEND}/weather?lat=${lat}&lon=${lng}`, { headers });
      const soilPromise = fetch(`${BACKEND}/soil?lat=${lat}&lon=${lng}`, { headers });

      const [weatherRes, soilRes] = await Promise.all([weatherPromise, soilPromise]);

      const weatherJson = weatherRes.headers.get('content-type')?.includes('application/json') ? await weatherRes.json() : null;
      const soilJson = soilRes.headers.get('content-type')?.includes('application/json') ? await soilRes.json() : null;

      if (weatherRes.ok) setWeatherData(weatherJson);
      else setWeatherError(weatherJson?.error || "Failed to fetch weather data.");

      if (soilRes.ok) setSoilData(soilJson);
      else setSoilError(soilJson?.error || "Failed to fetch soil data.");

    } catch (error) {
      console.error("Error fetching environment data:", error);
      setWeatherError('Could not connect to the backend server.');
      setSoilError('Could not connect to the backend server.');
    } finally {
      setIsLoadingWeather(false);
      setIsLoadingSoil(false);
    }
  };

  const handleLocationSelect = (location) => {
    setMarkerPosition(location);
    setConfirmedLocation(null);
    setMlPredictions(null);
    fetchEnvironmentData(location.lat, location.lng);
  };

  const fetchSuggestions = async (query) => {
    if (!query.trim()) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
        { headers: { "User-Agent": "HackathonConstructionApp/1.0" } }
      );

      if (!response.ok) throw new Error("API Limit Reached");

      const data = await response.json();
      setSuggestions(data || []);
      setShowSuggestions(true);
    } catch (error) {
      console.error("Error fetching suggestions:", error);
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setSearchInput(value);

    if (debounceRef.current) clearTimeout(debounceRef.current);

    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 500);
  };

  const handleSelectSuggestion = (suggestion) => {
    setSearchInput(suggestion.display_name);
    setShowSuggestions(false);

    const newPos = { lat: parseFloat(suggestion.lat), lng: parseFloat(suggestion.lon) };
    setMapCenter(newPos);
    setMarkerPosition(newPos);
    setConfirmedLocation(null);
    fetchEnvironmentData(newPos.lat, newPos.lng);
  };

  const confirmLocation = () => {
    setConfirmedLocation(markerPosition);
    setMlPredictions(null);
  };

  const handleFinalSubmit = async () => {
    if (!confirmedLocation || !constructionData) return;

    setIsSubmittingFinal(true);
    setFinalMessage(null);
    setHasFormChanged(false);

    const payload = {
      location: confirmedLocation,
      weather: weatherData || {},
      soilProfile: soilData || {},
      building: constructionData.building,
      structure: constructionData.structure,
      site: constructionData.site
    };

    try {
      const response = await fetch(`${BACKEND}/construction-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Bypass-Tunnel-Reminder': 'true',
          'ngrok-skip-browser-warning': 'true'
        },
        body: JSON.stringify(payload)
      });
      const data = await response.json();
      if (response.ok) {
        setFinalMessage({ type: "success", text: "✓ " + data.message });
        if (data.ml_predictions) {
          setMlPredictions(data.ml_predictions);
        }
      } else {
        setFinalMessage({ type: "error", text: "✗ " + (data.error || "Failed to submit project.") });
      }
    } catch (error) {
      console.error("Final submit error:", error);
      setFinalMessage({ type: "error", text: "✗ Network error. Could not reach the server." });
    } finally {
      setIsSubmittingFinal(false);
    }
  };

  return (
    <div className="simulator-container">
      {/* Animated Background */}
      <div className="animated-bg">
        <div className="gradient-orb orb-1"></div>
        <div className="gradient-orb orb-2"></div>
        <div className="gradient-orb orb-3"></div>
      </div>

      {/* Left Sidebar - Controls */}
      <div className="sidebar">
        <div className="sidebar-header">
          <h1 className="sidebar-title">Construction Simulator</h1>
          <p className="sidebar-subtitle">AI-Powered Site Analysis</p>
        </div>

        <div className="search-section" ref={dropdownRef}>
          <label className="input-label">Search Location</label>
          <div className="search-input-wrapper">
            <svg className="search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={searchInput}
              onChange={handleInputChange}
              onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
              placeholder="e.g., Bandra, Mumbai"
              className="search-input"
            />
          </div>

          {/* Autocomplete Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <ul className="suggestions-dropdown">
              {suggestions.map((s, idx) => (
                <li
                  key={idx}
                  onClick={() => handleSelectSuggestion(s)}
                  className="suggestion-item"
                >
                  <div className="suggestion-primary">{s.display_name.split(',')[0]}</div>
                  <div className="suggestion-secondary">{s.display_name}</div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="divider-section">
          <div className="divider-line"></div>
          <span className="divider-text">OR</span>
          <div className="divider-line"></div>
        </div>

        <p className="map-instruction">
          <svg className="instruction-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          Click anywhere on the map to place a pin manually.
        </p>

        {markerPosition && !confirmedLocation && (
          <div className="confirm-card">
            <h3 className="card-title">Confirm Selection</h3>

            <div className="coord-grid">
              <div className="coord-item">
                <span className="coord-label">Latitude</span>
                <span className="coord-value">{markerPosition.lat.toFixed(6)}</span>
              </div>
              <div className="coord-item">
                <span className="coord-label">Longitude</span>
                <span className="coord-value">{markerPosition.lng.toFixed(6)}</span>
              </div>
            </div>

            {/* Weather Card */}
            {(isLoadingWeather || weatherData || weatherError) && (
              <div className="data-card weather-card">
                <h4 className="data-card-title">
                  <span className="data-icon">🌤</span> Current Weather
                </h4>
                {isLoadingWeather && <p className="loading-text">Fetching weather data...</p>}
                {weatherError && <p className="error-text">{weatherError}</p>}
                {weatherData && (
                  <div className="data-grid">
                    <div className="data-item">
                      <span className="data-label">Temp</span>
                      <strong className="data-value">{weatherData.temperature}°C</strong>
                    </div>
                    <div className="data-item">
                      <span className="data-label">Humidity</span>
                      <strong className="data-value">{weatherData.humidity}%</strong>
                    </div>
                    <div className="data-item">
                      <span className="data-label">Wind</span>
                      <strong className="data-value">{weatherData.windSpeed} m/s</strong>
                    </div>
                    <div className="data-item">
                      <span className="data-label">Rain (1h)</span>
                      <strong className="data-value">{weatherData.rainfall} mm</strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Soil Card */}
            {(isLoadingSoil || soilData || soilError) && (
              <div className="data-card soil-card">
                <h4 className="data-card-title">
                  <span className="data-icon">🌍</span> Auto-detected Soil Profile
                </h4>
                {isLoadingSoil && <p className="loading-text">Retrieving geo-spatial logic...</p>}
                {soilError && <p className="error-text">{soilError}</p>}
                {soilData && (
                  <div className="data-grid">
                    <div className="data-item">
                      <span className="data-label">Type</span>
                      <strong className="data-value">{soilData.texture}</strong>
                    </div>
                    <div className="data-item">
                      <span className="data-label">Strength</span>
                      <strong className={`data-value strength-${soilData.soilStrengthCategory?.toLowerCase()}`}>
                        {soilData.soilStrengthCategory}
                      </strong>
                    </div>
                    <div className="data-item">
                      <span className="data-label">Clay / Sand</span>
                      <strong className="data-value data-value-small">{soilData.clayPercent}% / {soilData.sandPercent}%</strong>
                    </div>
                    <div className="data-item">
                      <span className="data-label">Moisture / pH</span>
                      <strong className="data-value data-value-small">{(soilData.soilMoisture * 100).toFixed(1)}% / {soilData.pH}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            <p className="confirm-question">Are these your correct coordinates?</p>
            <button onClick={confirmLocation} className="btn btn-primary btn-confirm">
              <svg className="btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Yes, Confirm Location
            </button>
          </div>
        )}

        {confirmedLocation && (
          <div className="confirmed-card">
            <div className="confirmed-header">
              <div className="check-circle">✓</div>
              <h3 className="confirmed-title">Location Confirmed</h3>
            </div>

            <div className="confirmed-coords">
              <div className="confirmed-coord-item">
                <span className="confirmed-label">LAT</span>
                <span className="confirmed-value">{confirmedLocation.lat.toFixed(6)}</span>
              </div>
              <div className="confirmed-coord-item">
                <span className="confirmed-label">LNG</span>
                <span className="confirmed-value">{confirmedLocation.lng.toFixed(6)}</span>
              </div>
            </div>

            {/* Confirmed Weather Info */}
            {weatherData && (
              <div className="confirmed-weather">
                <h4 className="confirmed-weather-title">
                  <span>🌤</span> Confirmed Weather
                </h4>
                <div className="data-grid">
                  <div className="data-item">
                    <span className="data-label">Temp</span>
                    <strong className="data-value">{weatherData.temperature}°C</strong>
                  </div>
                  <div className="data-item">
                    <span className="data-label">Humidity</span>
                    <strong className="data-value">{weatherData.humidity}%</strong>
                  </div>
                  <div className="data-item">
                    <span className="data-label">Wind</span>
                    <strong className="data-value">{weatherData.windSpeed} m/s</strong>
                  </div>
                  <div className="data-item">
                    <span className="data-label">Rain</span>
                    <strong className="data-value">{weatherData.rainfall} mm</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Final Submission Section */}
            {confirmedLocation && constructionData && (
              <div className="final-submission">
                <h3 className="final-title">🚀 Ready for Final Submission</h3>
                <p className="final-description">
                  You have confirmed both the <strong>Location Details</strong> and the <strong>Construction Specifications</strong>. Click below to save everything to the database.
                </p>

                {finalMessage && (
                  <div className={`message-box message-${finalMessage.type}`}>
                    {finalMessage.text}
                  </div>
                )}

                {(!mlPredictions || hasFormChanged) && (
                  <button
                    onClick={handleFinalSubmit}
                    disabled={isSubmittingFinal}
                    className="btn btn-analyze"
                  >
                    <svg className="btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                    </svg>
                    {isSubmittingFinal ? "Analyzing..." : (mlPredictions ? "Re-Analyze Structure ↻" : "Confirm All Data & Analyze")}
                  </button>
                )}

                {/* AI Predictions Dashboard */}
                {mlPredictions && !hasFormChanged && (
                  <div className="ai-predictions">
                    <h3 className="ai-predictions-title">
                      <span>🧠</span> AI Structural Analysis
                    </h3>

                    {/* Risk Score */}
                    <div className={`risk-card risk-${mlPredictions.riskScore > 0.6 ? 'high' : (mlPredictions.riskScore > 0.3 ? 'medium' : 'low')}`}>
                      <div className="risk-header">
                        <span className="risk-label">Risk Score</span>
                        <span className="risk-score">{(mlPredictions.riskScore * 10).toFixed(1)} / 10</span>
                      </div>
                      <div className="risk-bar-bg">
                        <div className="risk-bar-fill" style={{ width: `${mlPredictions.riskScore * 100}%` }}></div>
                      </div>
                      <p className="risk-message">
                        {mlPredictions.riskScore > 0.6 ? "High risk detected. Serious structural revisions highly recommended." : (mlPredictions.riskScore > 0.3 ? "Moderate risk. Consider strengthening foundation or column thickness." : "Low risk. Structure appears safe based on provided parameters.")}
                      </p>
                    </div>

                    {/* Ideal Parameters */}
                    <div className="ideal-params">
                      <div className="param-card">
                        <span className="param-label">Ideal Foundation</span>
                        <span className="param-value">{mlPredictions.idealFoundationDepth.toFixed(2)} m</span>
                      </div>
                      <div className="param-card">
                        <span className="param-label">Ideal Column</span>
                        <span className="param-value">{mlPredictions.idealColumnThickness.toFixed(1)} mm</span>
                      </div>
                    </div>

                    <button
                      onClick={() => navigate('/execution', {
                        state: { constructionData, weatherData, soilData, mlPredictions }
                      })}
                      className="btn btn-primary"
                      style={{ marginTop: '20px', width: '100%' }}
                    >
                      🚀 Launch Execution Twin
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right Content - Map and Form split */}
      <div className="main-content">
        {/* Map Section */}
        <div className="map-section">
          <MapComponent
            onLocationSelect={handleLocationSelect}
            markerPosition={markerPosition}
            mapCenter={mapCenter}
          />
        </div>

        {/* Dynamic Right Section: Form OR 3D Visualization */}
        <div className="form-section">
          {mlPredictions && !hasFormChanged ? (
            <ThreeScene
              constructionData={constructionData}
              weatherData={weatherData}
              soilData={soilData}
              mlPredictions={mlPredictions}
            />
          ) : (
            <ConstructionForm onSubmitData={(data) => {
              setConstructionData(data);
              if (mlPredictions) {
                setHasFormChanged(true);
              }
            }} />
          )}
        </div>
      </div>
    </div>
  );
}