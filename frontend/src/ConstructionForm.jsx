import React, { useState } from 'react';
import './ConstructionForm.css';

export default function ConstructionForm({ onSubmitData }) {
    const [formData, setFormData] = useState({
        building: { floors: '', type: '', area: '' },
        structure: { foundationDepth: '', foundationType: '', columnThickness: '', basement: false },
        site: { floodProne: false, slope: '' },
        engineering: { cementType: '', compressiveStrength: '', waterCementRatio: '', foundationArea: '', reinforcementRatio: '', craneCapacity: '', craneHeight: '', terrain: 'suburban' }
    });

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [activeMessage, setActiveMessage] = useState(null);

    const loadTemplate = (type) => {
        const templates = {
            Residential: {
                building: { floors: '3', type: 'Residential', area: '450' },
                structure: { foundationDepth: '1.5', foundationType: 'Isolated', columnThickness: '250', basement: false },
                site: { floodProne: false, slope: 'Flat' },
                engineering: { cementType: 'OPC 43', compressiveStrength: '25', waterCementRatio: '0.50', foundationArea: '150', reinforcementRatio: '1.2', craneCapacity: '10', craneHeight: '15', terrain: 'suburban' }
            },
            Commercial: {
                building: { floors: '12', type: 'Commercial', area: '2500' },
                structure: { foundationDepth: '4.5', foundationType: 'Raft', columnThickness: '500', basement: true },
                site: { floodProne: false, slope: 'Flat' },
                engineering: { cementType: 'OPC 53', compressiveStrength: '40', waterCementRatio: '0.40', foundationArea: '1000', reinforcementRatio: '2.5', craneCapacity: '50', craneHeight: '40', terrain: 'urban' }
            },
            Industrial: {
                building: { floors: '2', type: 'Industrial', area: '5000' },
                structure: { foundationDepth: '3.0', foundationType: 'Pile', columnThickness: '400', basement: false },
                site: { floodProne: true, slope: 'Moderate' },
                engineering: { cementType: 'PPC', compressiveStrength: '35', waterCementRatio: '0.45', foundationArea: '3000', reinforcementRatio: '2.0', craneCapacity: '80', craneHeight: '20', terrain: 'open' }
            }
        };
        setFormData(templates[type]);
        setActiveMessage(`${type} profile loaded.`);
        setTimeout(() => setActiveMessage(null), 3000);
    };

    const handleChange = (section, e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [section]: { ...prev[section], [name]: type === 'checkbox' ? checked : value }
        }));
    };

    return (
        <div className="construction-form-wrapper">
            <div className="form-header">
                <h2 className="form-title">
                    <svg className="form-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1v1H9V7zm5 0h1v1h-1V7zm-5 4h1v1H9v-1zm5 0h1v1h-1v-1zm-5 4h1v1H9v-1zm5 0h1v1h-1v-1z" />
                    </svg>
                    Structural Specifications
                </h2>
                <p className="form-subtitle">Enter parameters manually or select a quick-start profile</p>
                <div className="quick-profiles">
                    {['Residential', 'Commercial', 'Industrial'].map(t => (
                        <button key={t} type="button" onClick={() => loadTemplate(t)} className="btn-profile">
                            {t}
                        </button>
                    ))}
                </div>
            </div>

            {activeMessage && (
                <div className="status-message success">
                    ✓ {activeMessage}
                </div>
            )}

            <form className="construction-form" onSubmit={(e) => { e.preventDefault(); setIsSubmitting(true); setTimeout(() => { onSubmitData(formData); setIsSubmitting(false); }, 1000); }}>

                {/* SECTION 01 */}
                <div className="form-section group-1">
                    <h3 className="section-title">
                        <span className="section-icon">🏢</span> 01 / General Parameters
                    </h3>
                    <div className="form-grid">
                        <div className="form-group">
                            <label className="form-label">Project Type</label>
                            <select
                                name="type"
                                value={formData.building.type}
                                onChange={(e) => handleChange('building', e)}
                                className="styled-input form-select"
                                required
                            >
                                <option value="">Select Type</option>
                                <option value="Residential">Residential</option>
                                <option value="Commercial">Commercial</option>
                                <option value="Industrial">Industrial</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Floor Count</label>
                            <input type="number" name="floors" value={formData.building.floors} onChange={(e) => handleChange('building', e)} className="styled-input form-input" placeholder="e.g. 15" required />
                        </div>
                        <div className="form-group form-group-full">
                            <label className="form-label">Total Gross Area (m²)</label>
                            <input type="number" name="area" value={formData.building.area} onChange={(e) => handleChange('building', e)} className="styled-input form-input" placeholder="e.g. 25000" required />
                        </div>
                    </div>
                </div>

                {/* SECTION 02 */}
                <div className="form-section group-2">
                    <h3 className="section-title">
                        <span className="section-icon">🏗️</span> 02 / Structural Integrity
                    </h3>
                    <div className="form-grid">
                        <div className="form-group">
                            <label className="form-label">Foundation System</label>
                            <select name="foundationType" value={formData.structure.foundationType} onChange={(e) => handleChange('structure', e)} className="styled-input form-select" required>
                                <option value="">Select Foundation</option>
                                <option value="Isolated">Isolated Footing</option>
                                <option value="Raft">Raft Slab</option>
                                <option value="Pile">Pile Deep Foundation</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Foundation Depth (m)</label>
                            <input type="number" step="0.1" name="foundationDepth" value={formData.structure.foundationDepth} onChange={(e) => handleChange('structure', e)} className="styled-input form-input" placeholder="e.g. 4.5" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Column Thickness (mm)</label>
                            <input type="number" name="columnThickness" value={formData.structure.columnThickness} onChange={(e) => handleChange('structure', e)} className="styled-input form-input" placeholder="e.g. 400" required />
                        </div>
                        <div className="form-group checkbox-wrapper form-group-full">
                            <label className="checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input type="checkbox" name="basement" checked={formData.structure.basement} onChange={(e) => handleChange('structure', e)} className="styled-checkbox" style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                                <span style={{ fontSize: '13.5px', fontWeight: '600', color: '#475569' }}>Includes Subterranean/Basement Levels</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* SECTION 03 */}
                <div className="form-section group-3">
                    <h3 className="section-title">
                        <span className="section-icon">🌍</span> 03 / Site Analysis
                    </h3>
                    <div className="form-grid">
                        <div className="form-group">
                            <label className="form-label">Topographical Gradient</label>
                            <select name="slope" value={formData.site.slope} onChange={(e) => handleChange('site', e)} className="styled-input form-select">
                                <option value="">Undetermined</option>
                                <option value="Flat">Level (0-2°)</option>
                                <option value="Moderate">Gradual (2-10°)</option>
                                <option value="Steep">Steep (&gt;10°)</option>
                            </select>
                        </div>
                        <div className="form-group checkbox-wrapper form-group-full">
                            <label className="checkbox-label" style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                                <input type="checkbox" name="floodProne" checked={formData.site.floodProne} onChange={(e) => handleChange('site', e)} className="styled-checkbox" style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                                <span style={{ fontSize: '13.5px', fontWeight: '600', color: '#475569' }}>Designated Flood Risk Zone</span>
                            </label>
                        </div>
                    </div>
                </div>

                {/* SECTION 04 */}
                <div className="form-section group-4">
                    <h3 className="section-title">
                        <span className="section-icon">⚙️</span> 04 / Advanced Engineering Settings
                    </h3>
                    <div className="form-grid">
                        <div className="form-group">
                            <label className="form-label">Cement Type</label>
                            <select name="cementType" value={formData.engineering.cementType} onChange={(e) => handleChange('engineering', e)} className="styled-input form-select" required>
                                <option value="">Select Cement</option>
                                <option value="OPC 43">OPC 43 Grade</option>
                                <option value="OPC 53">OPC 53 Grade</option>
                                <option value="PPC">PPC (Pozzolana)</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">28-Day Strength f'c (MPa)</label>
                            <input type="number" name="compressiveStrength" value={formData.engineering.compressiveStrength} onChange={(e) => handleChange('engineering', e)} className="styled-input form-input" placeholder="e.g. 40" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Water/Cement Ratio</label>
                            <input type="number" step="0.01" name="waterCementRatio" value={formData.engineering.waterCementRatio} onChange={(e) => handleChange('engineering', e)} className="styled-input form-input" placeholder="e.g. 0.45" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Steel Rebar Ratio (%)</label>
                            <input type="number" step="0.1" name="reinforcementRatio" value={formData.engineering.reinforcementRatio} onChange={(e) => handleChange('engineering', e)} className="styled-input form-input" placeholder="e.g. 1.8" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Crane Capacity (Tons)</label>
                            <input type="number" name="craneCapacity" value={formData.engineering.craneCapacity} onChange={(e) => handleChange('engineering', e)} className="styled-input form-input" placeholder="e.g. 20" required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Terrain Category (Wind)</label>
                            <select name="terrain" value={formData.engineering.terrain} onChange={(e) => handleChange('engineering', e)} className="styled-input form-select">
                                <option value="coastal">Coastal / Open Sea</option>
                                <option value="open">Open (Fields / Farmland)</option>
                                <option value="suburban">Suburban / Low-rise</option>
                                <option value="urban">Urban / Dense City</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="actions-footer">
                    <button type="submit" disabled={isSubmitting} className="btn-submit-form">
                        {isSubmitting ? (
                            <span className="loading-state">
                                <span className="spinner-small"></span> Processing...
                            </span>
                        ) : (
                            <>
                                <svg className="btn-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                </svg>
                                Save Project Specifications
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    );
}