/**
 * Route: /api/vehicles
 * Methods: GET
 *
 * Returns EV vehicle dataset.
 * Supports optional query filtering:
 *   ?type=SUV         - filter by vehicle type (Sedan, SUV, Crossover, Hatchback, Truck)
 *   ?make=Tesla       - filter by manufacturer
 *   ?minRange=400     - filter by minimum EPA range (km)
 *   ?maxPrice=60000   - filter by maximum price ($)
 */

const express = require('express');
const router = express.Router();
const evData = require('../data/evData');

// GET /api/vehicles  or  GET /api/vehicles?type=SUV&minRange=400
router.get('/', (req, res) => {
    try {
        const { type, make, minRange, maxPrice } = req.query;
        let result = [...evData];

        // Filter by vehicle type (case-insensitive)
        if (type) {
            result = result.filter(v => v.type.toLowerCase() === type.toLowerCase());
        }

        // Filter by manufacturer
        if (make) {
            result = result.filter(v => v.make.toLowerCase().includes(make.toLowerCase()));
        }

        // Filter by minimum EPA range
        if (minRange) {
            const min = parseFloat(minRange);
            if (!isNaN(min)) {
                result = result.filter(v => v.range >= min);
            }
        }

        // Filter by maximum price
        if (maxPrice) {
            const max = parseFloat(maxPrice);
            if (!isNaN(max)) {
                result = result.filter(v => v.price <= max);
            }
        }

        res.json({
            success: true,
            count: result.length,
            filters: { type, make, minRange, maxPrice },
            data: result
        });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

// GET /api/vehicles/:id  - Get a single EV by ID
router.get('/:id', (req, res) => {
    try {
        const id = parseInt(req.params.id);
        const vehicle = evData.find(v => v.id === id);

        if (!vehicle) {
            return res.status(404).json({
                success: false,
                error: `Vehicle with ID ${id} not found`
            });
        }

        res.json({ success: true, data: vehicle });
    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
