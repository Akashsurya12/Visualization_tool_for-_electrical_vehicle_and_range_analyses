/**
 * Route: POST /api/charging-cost
 *
 * Calculates charging session duration, energy consumed from the grid,
 * total session cost, and cost per 100 km driven.
 *
 * Request Body:
 * {
 *   "vehicleId"    : number   - EV ID from dataset (required)
 *   "startSoC"     : number   - Starting state of charge % (0-90, default: 10)
 *   "targetSoC"    : number   - Target state of charge % (20-100, default: 80)
 *   "chargerPower" : number   - Charger station output in kW (default: 11)
 *   "tariff"       : number   - Electricity rate in $/kWh (default: 0.18)
 * }
 *
 * Response:
 * {
 *   "success"  : true,
 *   "vehicle"  : { make, model, battery, maxChargeKw },
 *   "inputs"   : { startSoC, targetSoC, chargerPower, tariff },
 *   "result"   : {
 *       energyNeededKwh,    // net kWh added to battery
 *       gridEnergyKwh,      // actual grid draw (accounting for charging losses)
 *       chargingEfficiency, // e.g. 0.90 = 90%
 *       effectivePowerKw,   // actual power (min of charger & car max)
 *       durationMinutes,
 *       durationFormatted,  // "1h 24m"
 *       totalCost,
 *       costPer100Km,
 *       currency: "USD"
 *   }
 * }
 */

const express = require('express');
const router = express.Router();
const evData = require('../data/evData');

// ─── Helper: Format duration into human-readable string ───────────
function formatDuration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = Math.round(minutes % 60);
    if (h === 0) return `${m}m`;
    if (m === 0) return `${h}h`;
    return `${h}h ${m}m`;
}

// ─── Route Handler ─────────────────────────────────────────────────
router.post('/', (req, res) => {
    try {
        const {
            vehicleId,
            startSoC = 10,
            targetSoC = 80,
            chargerPower = 11,
            tariff = 0.18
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

        // Clamp & validate inputs
        const start  = Math.max(0,   Math.min(90,  parseFloat(startSoC)));
        const target = Math.max(start + 1, Math.min(100, parseFloat(targetSoC)));
        const power  = Math.max(1.4, Math.min(500, parseFloat(chargerPower)));
        const rate   = Math.max(0,   parseFloat(tariff));

        // ─── Core Calculations ──────────────────────────────────────

        // Net SoC delta to add
        const socDelta = (target - start) / 100;

        // Net energy to add to the battery (kWh)
        const energyNeededKwh = parseFloat((vehicle.battery * socDelta).toFixed(2));

        // Charging efficiency (DC fast charging slightly less efficient due to conversion losses)
        const chargingEfficiency = power >= 50 ? 0.88 : 0.92;

        // Grid energy required (compensate for charging losses)
        const gridEnergyKwh = parseFloat((energyNeededKwh / chargingEfficiency).toFixed(2));

        // Effective power = min(charger power, car's max supported charge rate)
        const effectivePowerKw = Math.min(power, vehicle.maxChargeKw);

        // Duration in hours and minutes
        const durationHours   = gridEnergyKwh / effectivePowerKw;
        const durationMinutes = parseFloat((durationHours * 60).toFixed(1));

        // Costs
        const totalCost     = parseFloat((gridEnergyKwh * rate).toFixed(2));
        const costPer100Km  = parseFloat(((vehicle.efficiency / 1000) * rate * 100).toFixed(2));

        // ─── Breakdown: time by SoC phase ──────────────────────────
        // Simplified model: up to 80% at full power, 80-100% at 30% power (CC/CV taper)
        let phaseBreakdown = null;
        if (start < 80 && target > 80) {
            const phase1Energy = (vehicle.battery * (80 - start) / 100) / chargingEfficiency;
            const phase2Energy = (vehicle.battery * (target - 80) / 100) / (chargingEfficiency * 0.9);
            const phase1Mins = (phase1Energy / effectivePowerKw) * 60;
            const phase2Mins = (phase2Energy / (effectivePowerKw * 0.30)) * 60;
            phaseBreakdown = {
                phase1: { range: `${start}% → 80%`, minutes: parseFloat(phase1Mins.toFixed(1)), note: 'Full power (CC phase)' },
                phase2: { range: `80% → ${target}%`, minutes: parseFloat(phase2Mins.toFixed(1)), note: 'Tapered power (CV phase)' }
            };
        }

        res.json({
            success: true,
            vehicle: {
                id: vehicle.id,
                make: vehicle.make,
                model: vehicle.model,
                battery: vehicle.battery,
                maxChargeKw: vehicle.maxChargeKw,
                efficiency: vehicle.efficiency
            },
            inputs: {
                startSoC: start,
                targetSoC: target,
                chargerPower: power,
                tariff: rate
            },
            result: {
                energyNeededKwh,
                gridEnergyKwh,
                chargingEfficiency,
                effectivePowerKw,
                durationMinutes,
                durationFormatted: formatDuration(durationMinutes),
                totalCost,
                costPer100Km,
                currency: 'USD',
                phaseBreakdown
            }
        });

    } catch (err) {
        res.status(500).json({ success: false, error: err.message });
    }
});

module.exports = router;
