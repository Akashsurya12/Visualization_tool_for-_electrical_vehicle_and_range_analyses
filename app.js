/**
 * EV Charge & Range Analysis Visualization Tool - Core Engine
 * Hybrid Client-Side & API Engine for GitHub Pages and Local Node Server
 */

// Embedded EV Dataset (Used directly on GitHub Pages static host & fallback)
const evDataset = [
    { id: 1, make: "Tesla", model: "Model 3 Long Range", battery: 78.1, range: 576, efficiency: 147, maxChargeKw: 250, type: "Sedan", price: 47240 },
    { id: 2, make: "Tesla", model: "Model Y Performance", battery: 78.1, range: 488, efficiency: 172, maxChargeKw: 250, type: "SUV", price: 54490 },
    { id: 3, make: "Hyundai", model: "Ioniq 5 AWD", battery: 77.4, range: 412, efficiency: 190, maxChargeKw: 233, type: "Crossover", price: 49375 },
    { id: 4, make: "Kia", model: "EV6 GT-Line", battery: 77.4, range: 441, efficiency: 180, maxChargeKw: 233, type: "Crossover", price: 52900 },
    { id: 5, make: "Nissan", model: "Leaf e+", battery: 62.0, range: 385, efficiency: 168, maxChargeKw: 100, type: "Hatchback", price: 36040 },
    { id: 6, make: "Chevrolet", model: "Bolt EV", battery: 65.0, range: 417, efficiency: 161, maxChargeKw: 55, type: "Hatchback", price: 26500 },
    { id: 7, make: "Ford", model: "Mustang Mach-E ER", battery: 91.0, range: 490, efficiency: 195, maxChargeKw: 150, type: "SUV", price: 52895 },
    { id: 8, make: "Ford", model: "F-150 Lightning ER", battery: 131.0, range: 515, efficiency: 270, maxChargeKw: 150, type: "Truck", price: 69995 },
    { id: 9, make: "Rivian", model: "R1T Quad-Motor", battery: 135.0, range: 528, efficiency: 262, maxChargeKw: 220, type: "Truck", price: 79000 },
    { id: 10, make: "Porsche", model: "Taycan GTS", battery: 93.4, range: 396, efficiency: 212, maxChargeKw: 270, type: "Sedan", price: 134100 },
    { id: 11, make: "BMW", model: "i4 eDrive40", battery: 83.9, range: 484, efficiency: 178, maxChargeKw: 205, type: "Sedan", price: 57300 },
    { id: 12, make: "Audi", model: "Q4 e-tron 50", battery: 82.0, range: 388, efficiency: 204, maxChargeKw: 150, type: "SUV", price: 55200 },
    { id: 13, make: "Mercedes-Benz", model: "EQS 450+", battery: 107.8, range: 563, efficiency: 185, maxChargeKw: 200, type: "Sedan", price: 104400 },
    { id: 14, make: "Tata", model: "Nexon EV Max", battery: 40.5, range: 312, efficiency: 132, maxChargeKw: 50, type: "SUV", price: 19500 },
    { id: 15, make: "MG", model: "ZS EV Long Range", battery: 72.6, range: 440, efficiency: 165, maxChargeKw: 92, type: "SUV", price: 34500 }
];

// Global Chart Instances
let chartRangeVsBatteryInstance = null;
let chartChargeTimeInstance = null;
let chartEfficiencyInstance = null;
let chartCategoryDistributionInstance = null;

// Mode Flag
let isBackendConnected = false;

// Initialize Application
document.addEventListener("DOMContentLoaded", async () => {
    // Check if backend API is reachable
    try {
        const res = await fetch('/api/health');
        if (res.ok) isBackendConnected = true;
    } catch (e) {
        isBackendConnected = false;
    }

    populateKPIs();
    renderRangeVsBatteryChart();
    renderChargeTimeChart();
    renderEfficiencyChart();
    renderCategoryChart();
    setupCalculators();
    populateDataTable(evDataset);
    setupTableSearchAndFilters();
});

// 1. Populate Top KPI Metrics
function populateKPIs() {
    const totalModels = evDataset.length;
    const avgRange = Math.round(evDataset.reduce((sum, v) => sum + v.range, 0) / totalModels);
    const avgBattery = (evDataset.reduce((sum, v) => sum + v.battery, 0) / totalModels).toFixed(1);
    const avgEfficiency = Math.round(evDataset.reduce((sum, v) => sum + v.efficiency, 0) / totalModels);
    const maxChargeRate = Math.max(...evDataset.map(v => v.maxChargeKw));

    document.getElementById("kpiTotalModels").innerText = totalModels;
    document.getElementById("kpiAvgRange").innerText = `${avgRange} km`;
    document.getElementById("kpiAvgBattery").innerText = `${avgBattery} kWh`;
    document.getElementById("kpiAvgEfficiency").innerText = `${avgEfficiency} Wh/km`;
    document.getElementById("kpiMaxCharge").innerText = `${maxChargeRate} kW`;
}

// 2. Chart: Range vs Battery Capacity (Scatter Plot)
function renderRangeVsBatteryChart() {
    const ctx = document.getElementById("chartRangeVsBattery").getContext("2d");
    
    const scatterData = evDataset.map(item => ({
        x: item.battery,
        y: item.range,
        modelName: `${item.make} ${item.model}`
    }));

    if (chartRangeVsBatteryInstance) chartRangeVsBatteryInstance.destroy();

    chartRangeVsBatteryInstance = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [{
                label: 'EV Models',
                data: scatterData,
                backgroundColor: 'rgba(6, 182, 212, 0.7)',
                borderColor: '#06b6d4',
                borderWidth: 2,
                pointRadius: 7,
                pointHoverRadius: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const raw = context.raw;
                            return `${raw.modelName}: ${raw.x} kWh → ${raw.y} km range`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Battery Capacity (kWh)', color: '#94a3b8' },
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8' }
                },
                y: {
                    title: { display: true, text: 'EPA Estimated Range (km)', color: '#94a3b8' },
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8' }
                }
            }
        }
    });
}

// 3. Chart: Charging Time Comparison by Charger Power
function renderChargeTimeChart() {
    const ctx = document.getElementById("chartChargeTime").getContext("2d");
    
    const energyAdded = 52.5; 
    const chargerTypes = [
        { name: 'Level 1 (3.7 kW)', kw: 3.7 },
        { name: 'Level 2 (11 kW)', kw: 11.0 },
        { name: 'DC Fast (50 kW)', kw: 50.0 },
        { name: 'DC Fast (150 kW)', kw: 150.0 },
        { name: 'Ultra Fast (250 kW)', kw: 250.0 }
    ];

    const chargeTimesMins = chargerTypes.map(c => {
        const hours = (energyAdded / (c.kw * 0.85));
        return Math.round(hours * 60);
    });

    if (chartChargeTimeInstance) chartChargeTimeInstance.destroy();

    chartChargeTimeInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: chargerTypes.map(c => c.name),
            datasets: [{
                label: 'Time to Charge 10% -> 80% (Minutes)',
                data: chargeTimesMins,
                backgroundColor: [
                    'rgba(245, 158, 11, 0.7)',
                    'rgba(59, 130, 246, 0.7)',
                    'rgba(139, 92, 246, 0.7)',
                    'rgba(6, 182, 212, 0.8)',
                    'rgba(16, 185, 129, 0.85)'
                ],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const mins = context.raw;
                            const hrs = (mins / 60).toFixed(1);
                            return `Time: ${mins} mins (${hrs} hrs)`;
                        }
                    }
                }
            },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
                y: { 
                    title: { display: true, text: 'Time (Minutes)', color: '#94a3b8' },
                    grid: { color: 'rgba(255,255,255,0.05)' }, 
                    ticks: { color: '#94a3b8' } 
                }
            }
        }
    });
}

// 4. Chart: Efficiency Comparison across Vehicle Models
function renderEfficiencyChart() {
    const ctx = document.getElementById("chartEfficiency").getContext("2d");
    
    const sorted = [...evDataset].sort((a, b) => a.efficiency - b.efficiency).slice(0, 8);

    if (chartEfficiencyInstance) chartEfficiencyInstance.destroy();

    chartEfficiencyInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(item => `${item.make} ${item.model}`),
            datasets: [{
                label: 'Energy Consumption (Wh/km)',
                data: sorted.map(item => item.efficiency),
                backgroundColor: 'rgba(16, 185, 129, 0.7)',
                borderColor: '#10b981',
                borderWidth: 1,
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: (ctx) => `Efficiency: ${ctx.raw} Wh/km (${(1000/ctx.raw).toFixed(2)} km/kWh)`
                    }
                }
            },
            scales: {
                x: { 
                    title: { display: true, text: 'Energy Efficiency (Wh/km - Lower is Better)', color: '#94a3b8' },
                    grid: { color: 'rgba(255,255,255,0.05)' }, 
                    ticks: { color: '#94a3b8' } 
                },
                y: { grid: { display: false }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

// 5. Chart: EV Vehicle Type Distribution
function renderCategoryChart() {
    const ctx = document.getElementById("chartCategoryDistribution").getContext("2d");
    
    const categories = {};
    evDataset.forEach(item => {
        categories[item.type] = (categories[item.type] || 0) + 1;
    });

    if (chartCategoryDistributionInstance) chartCategoryDistributionInstance.destroy();

    chartCategoryDistributionInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories),
            datasets: [{
                data: Object.values(categories),
                backgroundColor: [
                    '#06b6d4',
                    '#3b82f6',
                    '#8b5cf6',
                    '#10b981',
                    '#f59e0b'
                ],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#94a3b8', padding: 16 }
                }
            },
            cutout: '70%'
        }
    });
}

// 6. Interactive Simulators & Calculators Setup
function setupCalculators() {
    const selectVehicles = document.querySelectorAll(".select-ev-model");
    selectVehicles.forEach(select => {
        select.innerHTML = evDataset.map(ev => `<option value="${ev.id}">${ev.make} ${ev.model} (${ev.battery} kWh)</option>`).join('');
    });

    // --- Range Estimator ---
    const inputTemp = document.getElementById("inputTemp");
    const inputSpeed = document.getElementById("inputSpeed");
    const inputHVAC = document.getElementById("inputHVAC");
    const inputPayload = document.getElementById("inputPayload");
    const selectEstimatorEV = document.getElementById("selectEstimatorEV");

    async function updateRangeEstimate() {
        const evId = parseInt(selectEstimatorEV.value);
        const ev = evDataset.find(item => item.id === evId) || evDataset[0];

        const temp = parseFloat(inputTemp.value);
        const speed = parseFloat(inputSpeed.value);
        const hvac = inputHVAC.value;
        const payload = parseFloat(inputPayload.value);

        document.getElementById("valTemp").innerText = `${temp} °C`;
        document.getElementById("valSpeed").innerText = `${speed} km/h`;
        document.getElementById("valPayload").innerText = `${payload} kg`;

        // If backend is active, use API; otherwise calculate client-side
        if (isBackendConnected) {
            try {
                const response = await fetch('/api/estimate-range', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ vehicleId: evId, temperature: temp, speed, hvac, payload })
                });
                const data = await response.json();
                if (data.success) {
                    document.getElementById("calcEstimatedRange").innerText = data.result.estimatedRange;
                    document.getElementById("calcEstimatedEff").innerText = `${data.result.effectiveEfficiency} Wh/km`;
                    return;
                }
            } catch (e) {
                // Fall back to client calculation below
            }
        }

        // Client-side Fallback Calculation
        let tempFactor = 1.0;
        if (temp < 0) tempFactor = 0.72 + (temp * 0.015);
        else if (temp < 20) tempFactor = 0.85 + (temp * 0.0075);
        else if (temp > 30) tempFactor = 0.96 - ((temp - 30) * 0.008);

        let speedFactor = 1.0;
        if (speed > 70) speedFactor = 1.0 - Math.pow((speed - 70) / 100, 1.4);
        else speedFactor = 0.95 + (speed / 70) * 0.05;

        let hvacFactor = 1.0;
        if (hvac === "AC") hvacFactor = 0.92;
        else if (hvac === "Heat") hvacFactor = 0.82;

        const payloadFactor = 1.0 - (payload / 100) * 0.015;

        const totalFactor = tempFactor * speedFactor * hvacFactor * payloadFactor;
        const estimatedRange = Math.round(ev.range * totalFactor);
        const baseEfficiency = (ev.efficiency / totalFactor).toFixed(0);

        document.getElementById("calcEstimatedRange").innerText = estimatedRange;
        document.getElementById("calcEstimatedEff").innerText = `${baseEfficiency} Wh/km`;
    }

    [inputTemp, inputSpeed, inputHVAC, inputPayload, selectEstimatorEV].forEach(elem => {
        elem.addEventListener("input", updateRangeEstimate);
        elem.addEventListener("change", updateRangeEstimate);
    });
    updateRangeEstimate();

    // --- Charging Time & Cost Calculator ---
    const selectChargerEV = document.getElementById("selectChargerEV");
    const inputStartSoC = document.getElementById("inputStartSoC");
    const inputTargetSoC = document.getElementById("inputTargetSoC");
    const inputChargerPower = document.getElementById("inputChargerPower");
    const inputElectricityTariff = document.getElementById("inputElectricityTariff");

    async function updateChargingCost() {
        const evId = parseInt(selectChargerEV.value);
        const ev = evDataset.find(item => item.id === evId) || evDataset[0];

        const startSoC = parseFloat(inputStartSoC.value);
        const targetSoC = parseFloat(inputTargetSoC.value);
        const powerKw = parseFloat(inputChargerPower.value);
        const tariff = parseFloat(inputElectricityTariff.value);

        document.getElementById("valStartSoC").innerText = `${startSoC}%`;
        document.getElementById("valTargetSoC").innerText = `${targetSoC}%`;

        if (isBackendConnected) {
            try {
                const response = await fetch('/api/charging-cost', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ vehicleId: evId, startSoC, targetSoC, chargerPower: powerKw, tariff })
                });
                const data = await response.json();
                if (data.success) {
                    const r = data.result;
                    document.getElementById("calcEnergyNeeded").innerText = r.gridEnergyKwh;
                    document.getElementById("calcChargeDuration").innerText = r.durationFormatted;
                    document.getElementById("calcTotalCost").innerText = `$${r.totalCost}`;
                    document.getElementById("calcCostPer100Km").innerText = `$${r.costPer100Km}`;
                    return;
                }
            } catch (e) {
                // Fall back to client calculation below
            }
        }

        // Client-side Fallback Calculation
        const effectiveTargetSoC = Math.max(startSoC + 1, targetSoC);
        const socDeltaPercent = (effectiveTargetSoC - startSoC) / 100;
        
        const energyNeededKwh = ev.battery * socDeltaPercent;
        const chargeEfficiency = 0.90;
        const gridEnergyKwh = energyNeededKwh / chargeEfficiency;
        
        const effectivePowerKw = Math.min(powerKw, ev.maxChargeKw);
        const chargeHours = gridEnergyKwh / effectivePowerKw;
        
        const hoursPart = Math.floor(chargeHours);
        const minsPart = Math.round((chargeHours - hoursPart) * 60);

        const totalCost = (gridEnergyKwh * tariff).toFixed(2);
        const costPer100Km = ((ev.efficiency / 1000) * tariff * 100).toFixed(2);

        document.getElementById("calcEnergyNeeded").innerText = gridEnergyKwh.toFixed(1);
        document.getElementById("calcChargeDuration").innerText = hoursPart > 0 ? `${hoursPart}h ${minsPart}m` : `${minsPart}m`;
        document.getElementById("calcTotalCost").innerText = `$${totalCost}`;
        document.getElementById("calcCostPer100Km").innerText = `$${costPer100Km}`;
    }

    [selectChargerEV, inputStartSoC, inputTargetSoC, inputChargerPower, inputElectricityTariff].forEach(elem => {
        elem.addEventListener("input", updateChargingCost);
        elem.addEventListener("change", updateChargingCost);
    });
    updateChargingCost();
}

// 7. Data Table Population & Filtering
function populateDataTable(data) {
    const tbody = document.getElementById("evTableBody");
    tbody.innerHTML = data.map(ev => `
        <tr>
            <td><strong>${ev.make}</strong> ${ev.model}</td>
            <td><span class="badge-tech">${ev.type}</span></td>
            <td>${ev.battery} kWh</td>
            <td><strong>${ev.range} km</strong></td>
            <td>${ev.efficiency} Wh/km</td>
            <td>${ev.maxChargeKw} kW</td>
            <td>$${ev.price.toLocaleString()}</td>
        </tr>
    `).join('');
}

function setupTableSearchAndFilters() {
    const searchInput = document.getElementById("tableSearch");
    const categorySelect = document.getElementById("tableCategoryFilter");

    function applyFilter() {
        const query = searchInput.value.toLowerCase().trim();
        const category = categorySelect.value;

        const filtered = evDataset.filter(item => {
            const matchesSearch = item.make.toLowerCase().includes(query) || item.model.toLowerCase().includes(query);
            const matchesCategory = category === "All" || item.type === category;
            return matchesSearch && matchesCategory;
        });

        populateDataTable(filtered);
    }

    searchInput.addEventListener("input", applyFilter);
    categorySelect.addEventListener("change", applyFilter);
}
