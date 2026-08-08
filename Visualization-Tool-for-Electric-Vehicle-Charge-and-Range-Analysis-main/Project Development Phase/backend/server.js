/**
 * EV Charge & Range Analysis - Node.js/Express Backend Server
 * Serves the frontend static files and exposes REST API endpoints
 * for vehicle data, range estimation, and charging cost calculation.
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// Route Modules
const vehiclesRouter = require('./routes/vehicles');
const estimatorRouter = require('./routes/estimator');
const calculatorRouter = require('./routes/calculator');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the frontend static files from the parent directory
app.use(express.static(path.join(__dirname, '..')));

// ─── API Routes ────────────────────────────────────────────────────
app.use('/api/vehicles', vehiclesRouter);
app.use('/api/estimate-range', estimatorRouter);
app.use('/api/charging-cost', calculatorRouter);

// ─── Health Check ──────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'EV Analytics API is running',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: [
            'GET  /api/vehicles              - Get all EV models',
            'GET  /api/vehicles?type=SUV     - Filter by vehicle type',
            'GET  /api/vehicles/:id          - Get single vehicle by ID',
            'POST /api/estimate-range        - Calculate real-world range',
            'POST /api/charging-cost         - Calculate charging time & cost',
        ]
    });
});

// ─── Root Redirect ──────────────────────────────────────────────────
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'index.html'));
});

// ─── 404 Handler ───────────────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found', path: req.originalUrl });
});

// ─── Global Error Handler ──────────────────────────────────────────
app.use((err, req, res, next) => {
    console.error(`[ERROR] ${err.message}`);
    res.status(500).json({ error: 'Internal server error', message: err.message });
});

// ─── Start Server ──────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('  ⚡ EV Charge & Range Analytics API Server');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(`  🌐 Dashboard   : http://localhost:${PORT}/`);
    console.log(`  📡 API Health  : http://localhost:${PORT}/api/health`);
    console.log(`  🚗 Vehicles    : http://localhost:${PORT}/api/vehicles`);
    console.log(`  📊 Estimator   : http://localhost:${PORT}/api/estimate-range`);
    console.log(`  💰 Calculator  : http://localhost:${PORT}/api/charging-cost`);
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
});

module.exports = app;
