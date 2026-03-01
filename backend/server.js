require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const mongoose = require('mongoose');
const http = require('http');
const { Server } = require('socket.io');
const { getSoilData } = require('./soilService');
const { generateTelemetry } = require('./utils/generateTelemetry');

const app = express();

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Bypass-Tunnel-Reminder', 'ngrok-skip-browser-warning']
}));

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*"
    }
});

// --- Socket.IO Site-Aware Telemetry Emulation ---

let activeSiteContext = {};

io.on("connection", (socket) => {
    console.log("Client connected for Execution Twin:", socket.id);

    // Listen for frontend to send its specific project constraints
    socket.on("initializeSite", (siteData) => {
        console.log(`[Site initialized for ${socket.id}]`);
        activeSiteContext[socket.id] = { ...siteData, state: {} };
    });

    // User clicks "Start Foundation Pour" — record the timestamp per socket
    socket.on("startPour", ({ cementType, waterCementRatio, startTime }) => {
        if (activeSiteContext[socket.id]) {
            activeSiteContext[socket.id].foundationStartTime = startTime || Date.now();
            activeSiteContext[socket.id].cementType = cementType || 'OPC 43';
            activeSiteContext[socket.id].waterCementRatio = parseFloat(waterCementRatio) || 0.45;
            activeSiteContext[socket.id].state = {}; // reset maturity on new pour
            console.log(`[Pour started for ${socket.id}] cementType=${cementType} wcr=${waterCementRatio}`);
        }
    });

    socket.on("disconnect", () => {
        console.log("Client disconnected:", socket.id);
        delete activeSiteContext[socket.id];
    });
});

// Physics-informed Global Loop
setInterval(() => {
    Object.keys(activeSiteContext).forEach((socketId) => {
        const site = activeSiteContext[socketId];
        if (!site) return;

        // Generate contextual telemetry for this specific socket
        const sensorData = generateTelemetry(site);

        // Emit only to this specific socket
        io.to(socketId).emit("sensorData", sensorData);
    });
}, 3000);

const PORT = process.env.PORT || 5050;

app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Mongoose Schema & Model
const projectSchema = new mongoose.Schema({
    location: {
        lat: Number,
        lng: Number
    },
    weather: {
        temperature: Number,
        humidity: Number,
        windSpeed: Number,
        rainfall: Number
    },
    building: {
        floors: { type: Number },
        type: { type: String },
        area: { type: Number }
    },
    structure: {
        foundationDepth: { type: Number },
        foundationType: { type: String },
        columnThickness: { type: Number },
        basement: { type: Boolean }
    },
    site: {
        floodProne: { type: Boolean },
        slope: { type: String }
    },
    soilProfile: {
        texture: String,
        clayPercent: Number,
        sandPercent: Number,
        siltPercent: Number,
        bulkDensity: Number,
        soilMoisture: Number,
        pH: Number,
        soilStrengthCategory: String
    },
    ml_predictions: {
        idealFoundationDepth: { type: Number },
        idealColumnThickness: { type: Number },
        riskScore: { type: Number }
    },
    createdAt: { type: Date, default: Date.now }
});

const Project = mongoose.model('Project', projectSchema);

app.get('/weather', async (req, res) => {
    try {
        const { lat, lon } = req.query;

        if (!lat || !lon) {
            return res.status(400).json({ error: 'Latitude and longitude are required' });
        }

        const apiKey = process.env.OPENWEATHER_API_KEY;
        if (!apiKey || apiKey === 'YOUR_API_KEY') {
            return res.status(500).json({ error: 'API key not configured on server' });
        }

        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;

        const response = await axios.get(url);
        const weather = response.data;

        // Extract only needed fields
        const filteredData = {
            temperature: weather.main.temp,
            humidity: weather.main.humidity,
            windSpeed: weather.wind.speed,
            rainfall: weather.rain && weather.rain["1h"] ? weather.rain["1h"] : 0
        };

        res.json(filteredData);
    } catch (error) {
        console.error('Error fetching weather data:', error.response?.data?.message || error.message);
        const status = error.response?.status || 500;
        const message = error.response?.data?.message || 'Failed to fetch weather data';
        res.status(status).json({ error: message });
    }
});

// Soil API Route
app.get('/soil', async (req, res) => {
    try {
        const { lat, lon } = req.query;
        if (!lat || !lon) {
            return res.status(400).json({ error: 'Latitude and longitude are required' });
        }
        const soilData = await getSoilData(lat, lon);
        res.json(soilData);
    } catch (error) {
        console.error('Error in /soil route:', error);
        res.status(500).json({ error: 'Failed to fetch soil data' });
    }
});

// Construction Data Module - Final Submission
app.post('/construction-data', async (req, res) => {
    try {
        const { location, weather, soilProfile, building, structure, site } = req.body;

        // Basic validation
        if (!location || !building || !structure || !soilProfile) {
            return res.status(400).json({ error: 'Location, building, structure, and soil details are required.' });
        }

        // 1) Ask Python ML Pipeline for predictions
        let ml_predictions = null;
        try {
            const mlPayload = {
                floors: building.floors || 1,
                builtUpArea: building.area || 1000,
                rainfall: weather?.rainfall || 0,
                humidity: weather?.humidity || 50,
                windSpeed: weather?.windSpeed || 10,
                temperature: weather?.temperature || 25,
                clayPercent: soilProfile.clayPercent,
                sandPercent: soilProfile.sandPercent,
                siltPercent: soilProfile.siltPercent,
                bulkDensity: soilProfile.bulkDensity,
                soilMoisture: soilProfile.soilMoisture,
                soilPH: soilProfile.pH,
                slope: site?.slope === 'Steep' ? 2 : (site?.slope === 'Moderate' ? 1 : 0),
                floodProne: site?.floodProne ? 1 : 0,
                currentFoundation: structure.foundationDepth || 1,
                currentColumn: structure.columnThickness || 200
            };

            const mlApiUrl = process.env.ML_API_URL || 'http://127.0.0.1:8000';
            console.log("Fetching ML predictions with payload from:", mlApiUrl);
            const mlResponse = await axios.post(`${mlApiUrl}/predict`, mlPayload);

            if (mlResponse.data && mlResponse.data.predictions) {
                ml_predictions = mlResponse.data.predictions;
                console.log("✅ ML Predictions Received:", ml_predictions);
            }
        } catch (mlError) {
            console.error('❌ ML Prediction API Error:', mlError.message);
            // Optionally, we can proceed without ML predictions if the service is down
            // by leaving ml_predictions as null.
        }

        // 2) Create new project in MongoDB
        const newProject = new Project({
            location,
            weather,
            soilProfile,
            building,
            structure,
            site,
            ml_predictions
        });

        await newProject.save();

        console.log("--- New Project Data Saved to MongoDB ---");
        console.log(`Project ID: ${newProject._id}`);

        // Send success response
        res.status(201).json({
            message: "Project data successfully saved to database.",
            projectId: newProject._id,
            ml_predictions: ml_predictions
        });
    } catch (error) {
        console.error('Error saving project data:', error.message);
        res.status(500).json({ error: 'Failed to process construction data.' });
    }
});

// Fetch all saved projects
app.get('/projects', async (req, res) => {
    try {
        const projects = await Project.find().sort({ createdAt: -1 });
        res.status(200).json(projects);
    } catch (error) {
        console.error('Error fetching projects:', error.message);
        res.status(500).json({ error: 'Failed to fetch projects.' });
    }
});

server.listen(PORT, () => {
    console.log(`Weather backend & IoT stream running on http://localhost:${PORT}`);
});
