/**
 * EV Charge & Range Analysis Dashboard - Frontend Client
 * Fetches data from the Node.js/Express backend REST APIs.
 * Backend: http://localhost:3000/api/
 */

const API_BASE = '';  // Same origin when served by Express

// Global data & chart instances
let evDataset = [];
let chartRangeVsBatteryInstance = null;
let chartChargeTimeInstance = null;
let chartEfficiencyInstance = null;
let chartCategoryDistributionInstance = null;

// ─── Initialize Application ────────────────────────────────────────
document.addEventListener("DOMContentLoaded", async () => {
    showLoadingState(true);
    try {
        await loadVehicleData();
        populateKPIs();
        renderRangeVsBatteryChart();
        renderChargeTimeChart();
        renderEfficiencyChart();
        renderCategoryChart();
        setupCalculators();
        populateDataTable(evDataset);
        setupTableSearchAndFilters();
    } catch (err) {
        showError(`Failed to connect to backend API. Make sure the server is running at http://localhost:3000.\n\nError: ${err.message}`);
    } finally {
        showLoadingState(false);
    }
});

// ─── API: Load Vehicle Dataset ─────────────────────────────────────
async function loadVehicleData() {
    const res = await fetch(`${API_BASE}/api/vehicles`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'Failed to load vehicles');
    evDataset = json.data;
}

// ─── UI Helpers ────────────────────────────────────────────────────
function showLoadingState(isLoading) {
    const body = document.body;
    if (isLoading) {
        body.style.opacity = '0.6';
        body.style.pointerEvents = 'none';
    } else {
        body.style.opacity = '1';
        body.style.pointerEvents = '';
    }
}

function showError(message) {
    const existing = document.getElementById('api-error-banner');
    if (existing) existing.remove();
    const banner = document.createElement('div');
    banner.id = 'api-error-banner';
    banner.style.cssText = `
        position: fixed; top: 80px; left: 50%; transform: translateX(-50%);
        background: rgba(220, 38, 38, 0.92); color: #fff; padding: 16px 24px;
        border-radius: 12px; z-index: 9999; max-width: 600px; text-align: center;
        font-family: inherit; font-size: 0.875rem; box-shadow: 0 8px 30px rgba(0,0,0,0.4);
        border: 1px solid rgba(255,255,255,0.2); white-space: pre-wrap;
    `;
    banner.innerHTML = `⚠️ <strong>Backend API Error</strong><br>${message}`;
    document.body.appendChild(banner);
}

// ─── 1. KPI Summary Cards ──────────────────────────────────────────
function populateKPIs() {
    const n = evDataset.length;
    const avgRange      = Math.round(evDataset.reduce((s, v) => s + v.range, 0) / n);
    const avgBattery    = (evDataset.reduce((s, v) => s + v.battery, 0) / n).toFixed(1);
    const avgEfficiency = Math.round(evDataset.reduce((s, v) => s + v.efficiency, 0) / n);
    const maxCharge     = Math.max(...evDataset.map(v => v.maxChargeKw));

    document.getElementById("kpiTotalModels").innerText   = n;
    document.getElementById("kpiAvgRange").innerText      = `${avgRange} km`;
    document.getElementById("kpiAvgBattery").innerText    = `${avgBattery} kWh`;
    document.getElementById("kpiAvgEfficiency").innerText = `${avgEfficiency} Wh/km`;
    document.getElementById("kpiMaxCharge").innerText     = `${maxCharge} kW`;
}

// ─── 2. Chart: Range vs Battery Capacity ──────────────────────────
function renderRangeVsBatteryChart() {
    const ctx = document.getElementById("chartRangeVsBattery").getContext("2d");
    const data = evDataset.map(item => ({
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
                data,
                backgroundColor: 'rgba(6, 182, 212, 0.7)',
                borderColor: '#06b6d4',
                borderWidth: 2,
                pointRadius: 7,
                pointHoverRadius: 10
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: ctx => `${ctx.raw.modelName}: ${ctx.raw.x} kWh → ${ctx.raw.y} km` } }
            },
            scales: {
                x: { title: { display: true, text: 'Battery Capacity (kWh)', color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                y: { title: { display: true, text: 'EPA Range (km)', color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

// ─── 3. Chart: Charging Time Benchmark ────────────────────────────
function renderChargeTimeChart() {
    const ctx = document.getElementById("chartChargeTime").getContext("2d");
    const energyAdded = 52.5; // 75 kWh * 70% SoC delta
    const chargers = [
        { name: 'Level 1 (3.7 kW)', kw: 3.7 },
        { name: 'Level 2 (11 kW)', kw: 11.0 },
        { name: 'DC Fast (50 kW)', kw: 50.0 },
        { name: 'DC Fast (150 kW)', kw: 150.0 },
        { name: 'Ultra Fast (250 kW)', kw: 250.0 }
    ];
    const times = chargers.map(c => Math.round((energyAdded / (c.kw * 0.85)) * 60));

    if (chartChargeTimeInstance) chartChargeTimeInstance.destroy();
    chartChargeTimeInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: chargers.map(c => c.name),
            datasets: [{
                label: 'Minutes (10→80%)',
                data: times,
                backgroundColor: ['rgba(245,158,11,0.7)','rgba(59,130,246,0.7)','rgba(139,92,246,0.7)','rgba(6,182,212,0.8)','rgba(16,185,129,0.85)'],
                borderRadius: 8
            }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => { const m = ctx.raw; return `${m} min (${(m/60).toFixed(1)} hrs)`; } } } },
            scales: {
                x: { grid: { display: false }, ticks: { color: '#94a3b8' } },
                y: { title: { display: true, text: 'Time (Minutes)', color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

// ─── 4. Chart: Efficiency Rankings ────────────────────────────────
function renderEfficiencyChart() {
    const ctx = document.getElementById("chartEfficiency").getContext("2d");
    const sorted = [...evDataset].sort((a, b) => a.efficiency - b.efficiency).slice(0, 8);

    if (chartEfficiencyInstance) chartEfficiencyInstance.destroy();
    chartEfficiencyInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: sorted.map(v => `${v.make} ${v.model}`),
            datasets: [{
                label: 'Wh/km',
                data: sorted.map(v => v.efficiency),
                backgroundColor: 'rgba(16,185,129,0.7)',
                borderColor: '#10b981',
                borderWidth: 1, borderRadius: 6
            }]
        },
        options: {
            indexAxis: 'y', responsive: true, maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${ctx.raw} Wh/km (${(1000/ctx.raw).toFixed(2)} km/kWh)` } } },
            scales: {
                x: { title: { display: true, text: 'Wh/km (Lower = Better)', color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94a3b8' } },
                y: { grid: { display: false }, ticks: { color: '#94a3b8' } }
            }
        }
    });
}

// ─── 5. Chart: Vehicle Category Breakdown ─────────────────────────
function renderCategoryChart() {
    const ctx = document.getElementById("chartCategoryDistribution").getContext("2d");
    const categories = {};
    evDataset.forEach(v => categories[v.type] = (categories[v.type] || 0) + 1);

    if (chartCategoryDistributionInstance) chartCategoryDistributionInstance.destroy();
    chartCategoryDistributionInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categories),
            datasets: [{ data: Object.values(categories), backgroundColor: ['#06b6d4','#3b82f6','#8b5cf6','#10b981','#f59e0b'], borderWidth: 0 }]
        },
        options: {
            responsive: true, maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 16 } } },
            cutout: '70%'
        }
    });
}

// ─── 6. Interactive Calculators - API Backed ───────────────────────
function setupCalculators() {
    // Populate EV dropdowns
    document.querySelectorAll(".select-ev-model").forEach(select => {
        select.innerHTML = evDataset.map(ev =>
            `<option value="${ev.id}">${ev.make} ${ev.model} (${ev.battery} kWh)</option>`
        ).join('');
    });

    // ── Range Estimator ─────────────────────────────────
    const inputTemp     = document.getElementById("inputTemp");
    const inputSpeed    = document.getElementById("inputSpeed");
    const inputHVAC     = document.getElementById("inputHVAC");
    const inputPayload  = document.getElementById("inputPayload");
    const selectEstEV   = document.getElementById("selectEstimatorEV");

    let rangeDebounceTimer = null;

    async function updateRangeEstimate() {
        document.getElementById("valTemp").innerText    = `${inputTemp.value} °C`;
        document.getElementById("valSpeed").innerText   = `${inputSpeed.value} km/h`;
        document.getElementById("valPayload").innerText = `${inputPayload.value} kg`;

        // Debounce API calls by 300ms
        clearTimeout(rangeDebounceTimer);
        rangeDebounceTimer = setTimeout(async () => {
            try {
                const response = await fetch(`${API_BASE}/api/estimate-range`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        vehicleId:   parseInt(selectEstEV.value),
                        temperature: parseFloat(inputTemp.value),
                        speed:       parseFloat(inputSpeed.value),
                        hvac:        inputHVAC.value,
                        payload:     parseFloat(inputPayload.value)
                    })
                });
                const data = await response.json();
                if (data.success) {
                    document.getElementById("calcEstimatedRange").innerText = data.result.estimatedRange;
                    document.getElementById("calcEstimatedEff").innerText   = `${data.result.effectiveEfficiency} Wh/km`;
                }
            } catch (err) {
                document.getElementById("calcEstimatedRange").innerText = 'ERR';
                console.error('Range estimator API error:', err);
            }
        }, 300);
    }

    [inputTemp, inputSpeed, inputHVAC, inputPayload, selectEstEV].forEach(el => {
        el.addEventListener("input", updateRangeEstimate);
        el.addEventListener("change", updateRangeEstimate);
    });
    updateRangeEstimate();

    // ── Charging Cost Calculator ─────────────────────────
    const selectChargerEV    = document.getElementById("selectChargerEV");
    const inputStartSoC      = document.getElementById("inputStartSoC");
    const inputTargetSoC     = document.getElementById("inputTargetSoC");
    const inputChargerPower  = document.getElementById("inputChargerPower");
    const inputTariff        = document.getElementById("inputElectricityTariff");

    let costDebounceTimer = null;

    async function updateChargingCost() {
        document.getElementById("valStartSoC").innerText  = `${inputStartSoC.value}%`;
        document.getElementById("valTargetSoC").innerText = `${inputTargetSoC.value}%`;

        clearTimeout(costDebounceTimer);
        costDebounceTimer = setTimeout(async () => {
            try {
                const response = await fetch(`${API_BASE}/api/charging-cost`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        vehicleId:    parseInt(selectChargerEV.value),
                        startSoC:     parseFloat(inputStartSoC.value),
                        targetSoC:    parseFloat(inputTargetSoC.value),
                        chargerPower: parseFloat(inputChargerPower.value),
                        tariff:       parseFloat(inputTariff.value)
                    })
                });
                const data = await response.json();
                if (data.success) {
                    const r = data.result;
                    document.getElementById("calcEnergyNeeded").innerText  = r.gridEnergyKwh;
                    document.getElementById("calcChargeDuration").innerText = r.durationFormatted;
                    document.getElementById("calcTotalCost").innerText      = `$${r.totalCost}`;
                    document.getElementById("calcCostPer100Km").innerText   = `$${r.costPer100Km}`;
                }
            } catch (err) {
                document.getElementById("calcTotalCost").innerText = 'ERR';
                console.error('Charging cost API error:', err);
            }
        }, 300);
    }

    [selectChargerEV, inputStartSoC, inputTargetSoC, inputChargerPower, inputTariff].forEach(el => {
        el.addEventListener("input", updateChargingCost);
        el.addEventListener("change", updateChargingCost);
    });
    updateChargingCost();
}

// ─── 7. Data Table ─────────────────────────────────────────────────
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
    const searchInput    = document.getElementById("tableSearch");
    const categorySelect = document.getElementById("tableCategoryFilter");

    async function applyFilter() {
        const query    = searchInput.value.toLowerCase().trim();
        const category = categorySelect.value;

        try {
            // Build query params and hit /api/vehicles for server-side filter
            const params = new URLSearchParams();
            if (category !== 'All') params.set('type', category);

            const res = await fetch(`${API_BASE}/api/vehicles?${params.toString()}`);
            const json = await res.json();

            // Additional client-side text search
            const filtered = json.data.filter(item =>
                item.make.toLowerCase().includes(query) ||
                item.model.toLowerCase().includes(query)
            );
            populateDataTable(filtered);
        } catch (err) {
            console.error('Filter API error:', err);
        }
    }

    searchInput.addEventListener("input", applyFilter);
    categorySelect.addEventListener("change", applyFilter);
}
