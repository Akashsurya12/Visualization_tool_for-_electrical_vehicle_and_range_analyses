/**
 * Route: POST /api/estimate-range
 *
 * Calculates real-world driving range by applying environmental and
 * behavioral adjustment factors to the vehicle's base EPA range.
 *
 * Request Body:
 * {
 *   "vehicleId"   : number   - EV ID from dataset (required)
 *   "temperature" : number   - Ambient temp in °C (default: 20)
 *   "speed"       : number   - Average cruise speed in km/h (default: 70)
 *   "hvac"        : string   - "Off" | "AC" | "Heat" (default: "Off")
 *   "payload"     : number   - Extra cargo weight in kg (default: 0)
 * }
 *
 * Response:
 * {
 *   "success"       : true,
 *   "vehicle"       : { make, model, baseRange, battery },
 *   "inputs"        : { temperature, speed, hvac, payload },
 *   "factors"       : { temperatureFactor, speedFactor, hvacFactor, payloadFactor, combined },
 *   "result"        : { estimatedRange, effectiveEfficiency, rangeReduction }
 * }
 */

const express = require('express');
const router = express.Router();
const evData = require('../data/evData');

// ─── Factor Calculation Functions ──────────────────────────────────

/**
 * Temperature factor: cold and hot weather both reduce range.
 * Optimal range around 18-25°C.
 */
function getTemperatureFactor(temp) {
    if (temp < -10) return Math.max(0.55, 0.65 + (temp + 10) * 0.01);
    if (temp < 0)   return 0.65 + (temp + 10) * 0.02;   // -10 to 0°C
    if (temp < 18)  return 0.85 + (temp / 18) * 0.13;   // 0 to 18°C (improving)
    if (temp <= 25) return 0.98;                          // Optimal zone
    if (temp <= 35) return 0.98 - (temp - 25) * 0.006;  // 25-35°C (mild loss)
    return Math.max(0.88, 0.94 - (temp - 35) * 0.01);   // >35°C
}

/**
 * Speed factor: aerodynamic drag increases exponentially at higher speeds.
 * Optimal cruise ~65-80 km/h.
 */
function getSpeedFactor(speed) {
    if (speed <= 50)  return 0.88 + (speed / 50) * 0.10;  // City low-speed
    if (speed <= 80)  return 0.98;                          // Optimal highway
    if (speed <= 110) return 0.98 - Math.pow((speed - 80) / 50, 1.5) * 0.22;
    return Math.max(0.55, 0.76 - Math.pow((speed - 110) / 60, 1.3) * 0.20);
}

/**
 * HVAC factor: A/C draws ~2kW, heater draws ~4kW+ from battery.
 */
function getHVACFactor(hvac) {
    switch (hvac) {
        case 'AC':   return 0.92;
        case 'Heat': return 0.80;
        default:     return 1.00; // Off or Fan-only
    }
}

/**
 * Payload factor: extra mass increases rolling resistance and energy use.
 * Approximately 1.5% penalty per 100 kg added.
 */
function getPayloadFactor(payload) {
    return Math.max(0.75, 1.0 - (payload / 100) * 0.015);
}

// ─── Route Handler ─────────────────────────────────────────────────

router.post('/', (req, res) => {
    try {
        const {
            vehicleId,
            temperature = 20,
            speed = 70,
            hvac = 'Off',
            payload = 0
        } = req.body;

        // Validate vehicleId
        if (!vehicleId) {
            return res.status(400).json({
                success: false,
                error: 'vehicleId is required'
            });
        }

        const vehicle = evData.find(v => v.id === parseInt(vehicleId));
        if (!vehicle) {
            return res.status(404).json({
                success: false,
                error: `Vehicle with ID ${vehicleId} not found`
            });
        }

        // Validate ranges
        const temp  = Math.max(-30, Math.min(50, parseFloat(temperature)));
        const spd   = Math.max(10,  Math.min(200, parseFloat(speed)));
        const pay   = Math.max(0,   Math.min(2000, parseFloat(payload)));
        const hvacMode = ['Off', 'AC', 'Heat'].includes(hvac) ? hvac : 'Off';

        // Calculate individual factors
        const temperatureFactor = parseFloat(getTemperatureFactor(temp).toFixed(4));
        const speedFactor       = parseFloat(getSpeedFactor(spd).toFixed(4));
        const hvacFactor        = parseFloat(getHVACFactor(hvacMode).toFixed(4));
        const payloadFactor     = parseFloat(getPayloadFactor(pay).toFixed(4));

        // Combined real-world factor
        const combinedFactor = parseFloat(
            (temperatureFactor * speedFactor * hvacFactor * payloadFactor).toFixed(4)
        );

        // Estimated range & effective energy consumption
        const estimatedRange = Math.round(vehicle.range * combinedFactor);
        const effectiveEfficiency = Math.round(vehicle.efficiency / combinedFactor);
        const rangeReduction = vehicle.range - estimatedRange;
        const rangeReductionPct = parseFloat(((rangeReduction / vehicle.range) * 100).toFixed(1));

        res.json({
            success: true,
            vehicle: {
                id: vehicle.id,
                make: vehicle.make,
                model: vehicle.model,
                baseRange: vehicle.range,
                battery: vehicle.battery,
                baseEfficiency: vehicle.efficiency
            },
            inputs: {
                temperature: temp,
                speed: spd,
                hvac: hvacMode,
                payload: pay
            },
            factors: {
                temperatureFactor,
                speedFactor,
                hvacFactor,
                payloadFactor,
                combined: combinedFactor
            },
            result: {
                estimatedRange,
                effectiveEfficiency,
                rangeReduction,
                rangeReductionPercent: rangeReductionPct,
                unit: 'km'
            }
        });

    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
