import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./MapComponent.css";

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

// Custom elegant theme icon
const customIcon = L.icon({
  iconUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%232563eb' width='32' height='32'%3E%3Cpath d='M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z'/%3E%3C/svg%3E",
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

export default function MapComponent({ onLocationSelect, markerPosition, mapCenter }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!mapRef.current) return;

    // Initialize map
    if (!mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapRef.current, {
        zoomControl: true,
      }).setView([20.5937, 78.9629], 5); // India center

      // Light theme tiles from CartoDB Positron
      L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: "abcd",
        maxZoom: 20,
      }).addTo(mapInstanceRef.current);

      // Add click event
      mapInstanceRef.current.on("click", (e) => {
        const { lat, lng } = e.latlng;
        onLocationSelect({ lat, lng });
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update map center when mapCenter changes
  useEffect(() => {
    if (mapInstanceRef.current && mapCenter) {
      mapInstanceRef.current.flyTo([mapCenter.lat, mapCenter.lng], 13, {
        duration: 1.5,
      });
    }
  }, [mapCenter]);

  // Update marker when markerPosition changes
  useEffect(() => {
    if (mapInstanceRef.current && markerPosition) {
      if (markerRef.current) {
        markerRef.current.remove();
      }

      // A more structured, "Blueprint" style readout
      const popupContent = `
      <div class="arch-callout">
        <div class="arch-callout-header">
          <span class="dot"></span> SITE DATA // 001
        </div>
        
        <div class="arch-callout-body">
          <div class="data-group">
            <span class="label">NORTHING</span>
            <span class="value">${markerPosition.lat.toFixed(6)}° N</span>
          </div>
          <div class="data-divider"></div>
          <div class="data-group">
            <span class="label">EASTING</span>
            <span class="value">${markerPosition.lng.toFixed(6)}° E</span>
          </div>
        </div>

        <div class="arch-callout-footer">
          COORD_SYS: WGS84
        </div>
      </div>
    `;

      markerRef.current = L.marker([markerPosition.lat, markerPosition.lng], {
        icon: customIcon,
      })
        .addTo(mapInstanceRef.current)
        .bindPopup(popupContent, {
          offset: [0, -35],
          className: 'modern-arch-popup',
          closeButton: false, // Cleaner look without the 'X'
        })
        .openPopup();
    }
  }, [markerPosition]);
  return (
    <div className="map-wrapper">
      <div ref={mapRef} className="map-container" />
      <div className="map-overlay">
        <div className="map-badge">
          <svg className="map-badge-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          Interactive Map
        </div>
      </div>
    </div>
  );
}