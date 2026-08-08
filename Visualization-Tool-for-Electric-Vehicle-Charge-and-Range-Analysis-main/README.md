# Visualization Tool for Electric Vehicle Charge and Range Analysis

An interactive data visualization dashboard and analytics application for examining Electric Vehicle (EV) performance, range vs. battery capacity metrics, charging speeds, real-world range estimation, and session cost calculations.

---

## 🌟 Key Features

1. **KPI Stats Overview**: Real-time aggregation of EV market dataset metrics including average EPA range, average battery pack size, average efficiency (Wh/km), and peak DC fast-charging capacity.
2. **Visual Analytics Suite (Chart.js Integration)**:
   - **Range vs. Battery Capacity Scatter Plot**: Examines the relationship between usable kWh and EPA range.
   - **Vehicle Category Segment Breakdown**: Donut chart showing distribution across Sedans, SUVs, Crossovers, Hatchbacks, and Trucks.
   - **Charging Time Benchmarks**: Compares 10% to 80% SoC charge duration across Level 1, Level 2, DC Fast, and Supercharger outputs.
   - **Energy Efficiency Leaderboard**: Ranks vehicles by Wh/km energy consumption.
3. **Dynamic Real-World Range Estimator**:
   - Interactive simulation adjusting range based on ambient temperature (-15°C to 45°C), cruise speed, HVAC mode (A/C, heater), and extra payload weight.
4. **Charging Session Duration & Cost Calculator**:
   - Computes required grid kWh, charging duration, total session cost ($), and cost per 100 km driven based on configurable start/target SoC % and charger power output.
5. **Interactive Vehicle Dataset Explorer**:
   - Searchable and filterable dataset containing technical specifications for popular EV models (Tesla, Hyundai, Ford, Rivian, Porsche, BMW, Audi, Tata, MG, etc.).

---

## 📁 Repository Structure

```
├── Project Development Phase/
│   ├── index.html        # Main Application Interface
│   ├── styles.css        # Glassmorphic Dark UI Styling
│   └── app.js            # Analytics Data & Simulator Engine
├── Brainstorming & Ideation/ # Problem statements & empathy maps (PDFs)
├── Requirement Analysis/     # Technology stack & solution requirements (DOCX/PDFs)
├── Project Design Phase/     # Solution architecture & proposed solution (DOCX/PDFs)
├── Project Planning Phase/   # Project timeline & planning docs
├── perfomance Testing/       # Performance test documentation
├── Doc and Demo/             # Final project report & video demo links
└── Assigments/               # Team member assignments
```

---

## 🚀 How to Run the Web Dashboard

### Option 1: Direct File Opening (Any Web Browser)
1. Open the file `Project Development Phase/index.html` directly in any web browser (Chrome, Edge, Firefox, Safari).

### Option 2: Local HTTP Server (Python)
Run the following command from the root directory:
```bash
python -m http.server 8000 --directory "Project Development Phase"
```
Then navigate to `http://localhost:8000` in your web browser.