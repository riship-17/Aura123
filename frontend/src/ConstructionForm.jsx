import React, { useState } from 'react';

// --- Architectural Studio Palette (Refined for visibility) ---
const THEME = {
    bg: '#ffffff',
    text: '#1a1a1a',      // Rich Charcoal/Black
    muted: '#757575',     // Soft Gray
    accent: '#1a1a1a',    // Pure black for high-contrast buttons
    border: '#000000',    // Clean black lines
    success: '#2e7d32',
};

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

    const styles = {
        wrapper: {
            backgroundColor: THEME.bg,
            color: THEME.text,
            fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif',
            padding: '40px 20px',
            // --- SCROLL FIXES ---
            height: '100%',
            overflowY: 'auto',
            boxSizing: 'border-box',
            display: 'block'
        },
        inner: {
            maxWidth: '800px',
            margin: '0 auto',
            paddingBottom: '80px' // Space for the footer
        },
        header: {
            borderBottom: `2px solid ${THEME.text}`,
            paddingBottom: '30px',
            marginBottom: '50px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end'
        },
        title: {
            fontFamily: 'Georgia, serif',
            fontSize: '28px',
            fontWeight: '400',
            margin: 0,
            letterSpacing: '-0.01em',
            color: THEME.text // Explicitly set text color
        },
        section: {
            marginBottom: '50px',
        },
        sectionHeader: {
            fontSize: '11px',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '0.15em',
            color: THEME.muted,
            marginBottom: '20px',
            display: 'block',
            borderBottom: `1px solid #eeeeee`,
            paddingBottom: '8px'
        },
        row: {
            display: 'flex',
            gap: '40px',
            marginBottom: '20px',
            flexWrap: 'wrap'
        },
        field: {
            flex: 1,
            minWidth: '180px',
        },
        label: {
            fontSize: '11px',
            fontWeight: '700',
            textTransform: 'uppercase',
            marginBottom: '10px',
            display: 'block',
            color: THEME.text
        },
        input: {
            width: '100%',
            padding: '10px 0',
            fontSize: '15px',
            border: 'none',
            borderBottom: `1px solid ${THEME.text}`,
            backgroundColor: 'transparent',
            outline: 'none',
            borderRadius: '0',
            color: THEME.text, // VISIBILITY FIX
            fontFamily: 'inherit',
            transition: 'border-bottom 0.2s ease'
        },
        checkboxContainer: {
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13px',
            marginTop: '15px',
            cursor: 'pointer',
            color: THEME.text
        },
        buttonMain: {
            width: '100%',
            padding: '18px',
            backgroundColor: THEME.accent,
            color: '#ffffff',
            border: 'none',
            fontSize: '13px',
            fontWeight: '700',
            textTransform: 'uppercase',
            letterSpacing: '0.1em',
            cursor: 'pointer',
            marginTop: '30px',
            transition: 'background 0.3s ease',
        },
        templateBtn: {
            background: 'none',
            border: `1px solid ${THEME.text}`,
            padding: '4px 10px',
            fontSize: '9px',
            fontWeight: '700',
            textTransform: 'uppercase',
            marginLeft: '6px',
            cursor: 'pointer',
            letterSpacing: '0.05em',
            color: THEME.text
        }
    };

    return (
        <div style={styles.wrapper}>
            <div style={styles.inner}>

                <header style={styles.header}>
                    <div>
                        <h1 style={styles.title}>Structural Specifications</h1>

                    </div>
                    <div style={{ display: 'flex' }}>
                        {['Residential', 'Commercial', 'Industrial'].map(t => (
                            <button key={t} type="button" onClick={() => loadTemplate(t)} style={styles.templateBtn}>
                                {t}
                            </button>
                        ))}
                    </div>
                </header>

                {activeMessage && (
                    <div style={{ marginBottom: '20px', fontSize: '11px', color: THEME.success, fontWeight: '700' }}>
                        [ √ ] {activeMessage.toUpperCase()}
                    </div>
                )}

                <form onSubmit={(e) => { e.preventDefault(); setIsSubmitting(true); setTimeout(() => { onSubmitData(formData); setIsSubmitting(false); }, 1000); }}>

                    {/* SECTION 01 */}
                    <div style={styles.section}>
                        <span style={styles.sectionHeader}>01 / General Parameters</span>
                        <div style={styles.row}>
                            <div style={styles.field}>
                                <label style={styles.label}>Building Classification</label>
                                <select
                                    name="type"
                                    value={formData.building.type}
                                    onChange={(e) => handleChange('building', e)}
                                    style={styles.input}
                                    required
                                >
                                    <option value="" style={{ color: '#000' }}>Select Type</option>
                                    <option value="Residential" style={{ color: '#000' }}>Residential</option>
                                    <option value="Commercial" style={{ color: '#000' }}>Commercial</option>
                                    <option value="Industrial" style={{ color: '#000' }}>Industrial</option>
                                </select>
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Floor Count</label>
                                <input type="number" name="floors" value={formData.building.floors} onChange={(e) => handleChange('building', e)} style={styles.input} required />
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Total Gross Area (m²)</label>
                                <input type="number" name="area" value={formData.building.area} onChange={(e) => handleChange('building', e)} style={styles.input} required />
                            </div>
                        </div>
                    </div>

                    {/* SECTION 02 */}
                    <div style={styles.section}>
                        <span style={styles.sectionHeader}>02 / Structural Integrity</span>
                        <div style={styles.row}>
                            <div style={styles.field}>
                                <label style={styles.label}>Foundation System</label>
                                <select name="foundationType" value={formData.structure.foundationType} onChange={(e) => handleChange('structure', e)} style={styles.input} required>
                                    <option value="" style={{ color: '#000' }}>Select Foundation</option>
                                    <option value="Isolated" style={{ color: '#000' }}>Isolated Footing</option>
                                    <option value="Raft" style={{ color: '#000' }}>Raft Slab</option>
                                    <option value="Pile" style={{ color: '#000' }}>Pile Deep Foundation</option>
                                </select>
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Foundation Depth (m)</label>
                                <input type="number" step="0.1" name="foundationDepth" value={formData.structure.foundationDepth} onChange={(e) => handleChange('structure', e)} style={styles.input} required />
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Column Thickness (mm)</label>
                                <input type="number" name="columnThickness" value={formData.structure.columnThickness} onChange={(e) => handleChange('structure', e)} style={styles.input} required />
                            </div>
                        </div>
                        <label style={styles.checkboxContainer}>
                            <input type="checkbox" name="basement" checked={formData.structure.basement} onChange={(e) => handleChange('structure', e)} style={{ accentColor: '#000' }} />
                            <span>Includes Subterranean Levels</span>
                        </label>
                    </div>

                    {/* SECTION 03 */}
                    <div style={styles.section}>
                        <span style={styles.sectionHeader}>03 / Site Analysis</span>
                        <div style={styles.row}>
                            <div style={styles.field}>
                                <label style={styles.label}>Topographical Gradient</label>
                                <select name="slope" value={formData.site.slope} onChange={(e) => handleChange('site', e)} style={styles.input}>
                                    <option value="" style={{ color: '#000' }}>Undetermined</option>
                                    <option value="Flat" style={{ color: '#000' }}>Level (0-2°)</option>
                                    <option value="Moderate" style={{ color: '#000' }}>Gradual (2-10°)</option>
                                    <option value="Steep" style={{ color: '#000' }}>Steep (10°)</option>
                                </select>
                            </div>
                            <div style={styles.field}>
                                <label style={styles.checkboxContainer}>
                                    <input type="checkbox" name="floodProne" checked={formData.site.floodProne} onChange={(e) => handleChange('site', e)} style={{ accentColor: '#000' }} />
                                    <span>Designated Flood Risk Zone</span>
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* SECTION 04 */}
                    <div style={styles.section}>
                        <span style={styles.sectionHeader}>04 / Advanced Engineering Parameters</span>
                        <div style={styles.row}>
                            <div style={styles.field}>
                                <label style={styles.label}>Cement Type</label>
                                <select name="cementType" value={formData.engineering.cementType} onChange={(e) => handleChange('engineering', e)} style={styles.input} required>
                                    <option value="" style={{ color: '#000' }}>Select Cement</option>
                                    <option value="OPC 43" style={{ color: '#000' }}>OPC 43 Grade</option>
                                    <option value="OPC 53" style={{ color: '#000' }}>OPC 53 Grade</option>
                                    <option value="PPC" style={{ color: '#000' }}>PPC (Pozzolana)</option>
                                </select>
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>28-Day Strength f'c (MPa)</label>
                                <input type="number" name="compressiveStrength" value={formData.engineering.compressiveStrength} onChange={(e) => handleChange('engineering', e)} style={styles.input} required />
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Water-Cement Ratio</label>
                                <input type="number" step="0.01" name="waterCementRatio" value={formData.engineering.waterCementRatio} onChange={(e) => handleChange('engineering', e)} style={styles.input} required />
                            </div>
                        </div>
                        <div style={styles.row}>
                            <div style={styles.field}>
                                <label style={styles.label}>Foundation Area (m²)</label>
                                <input type="number" name="foundationArea" value={formData.engineering.foundationArea} onChange={(e) => handleChange('engineering', e)} style={styles.input} required />
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Crane Capacity (Tons)</label>
                                <input type="number" name="craneCapacity" value={formData.engineering.craneCapacity} onChange={(e) => handleChange('engineering', e)} style={styles.input} required />
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Crane Hook Height (m)</label>
                                <input type="number" name="craneHeight" placeholder="Auto: floors × 3m" value={formData.engineering.craneHeight} onChange={(e) => handleChange('engineering', e)} style={styles.input} />
                            </div>
                        </div>
                        <div style={styles.row}>
                            <div style={styles.field}>
                                <label style={styles.label}>Terrain Category</label>
                                <select name="terrain" value={formData.engineering.terrain} onChange={(e) => handleChange('engineering', e)} style={styles.input}>
                                    <option value="coastal" style={{ color: '#000' }}>Coastal / Open Sea</option>
                                    <option value="open" style={{ color: '#000' }}>Open (Fields / Farmland)</option>
                                    <option value="suburban" style={{ color: '#000' }}>Suburban / Low-rise</option>
                                    <option value="urban" style={{ color: '#000' }}>Urban / Dense City</option>
                                </select>
                            </div>
                            <div style={styles.field}>
                                <label style={styles.label}>Reinforcement Ratio (%)</label>
                                <input type="number" step="0.1" name="reinforcementRatio" value={formData.engineering.reinforcementRatio} onChange={(e) => handleChange('engineering', e)} style={styles.input} required />
                            </div>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        style={styles.buttonMain}
                        onMouseOver={(e) => (e.target.style.background = '#333')}
                        onMouseOut={(e) => (e.target.style.background = THEME.accent)}
                    >
                        {isSubmitting ? "Processing..." : "Commit Specifications to File"}
                    </button>
                </form>

                <footer style={{ marginTop: '60px', borderTop: '1px solid #eee', paddingTop: '20px', fontSize: '9px', color: THEME.muted, textAlign: 'center', letterSpacing: '0.2em' }}>
                    PROPRIETARY DATA — AUTHORIZED ARCHITECTURAL ACCESS ONLY
                </footer>
            </div>
        </div>
    );
}