# CROPCAST — Satellite Yield Intelligence

Multi-modal crop yield prediction platform synthesizing orbital multi-spectral indices (Sentinel-2), hydro-meteorology (ERA5), and rhizosphere soil dynamics with a trained **Gradient Boosting Regression** machine learning model.

---

## 🌾 Project Architecture

```
cropcast_user_dashboard/
├── backend/
│   ├── main.py                   # FastAPI application & REST endpoints
│   ├── requirements.txt          # Python dependencies
│   ├── models/
│   │   ├── crop_yield_gb_model.pkl   # Trained Gradient Boosting Regressor
│   │   └── gb_model_features.pkl     # Strict 19-feature metadata list
│   ├── data/
│   │   ├── yield.csv             # Historical yield records (2020–2024)
│   │   ├── weather.csv           # ERA5 weather & climate records
│   │   ├── satellite.csv         # Sentinel-2 vegetation indices
│   │   └── soil.csv              # Measured rhizosphere soil properties
│   └── utils/
│       ├── __init__.py
│       └── preprocessing.py      # Input validation & 19-feature ordering
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── CropPredictionSection.tsx  # Core prediction workspace
│   │   │   ├── RocketSection.tsx          # Introductory scroll narrative
│   │   │   ├── SatelliteSection.tsx       # Orbit visualization
│   │   │   ├── WeatherSection.tsx         # Atmospheric weather narrative
│   │   │   ├── SoilSection.tsx            # Underground soil stratum
│   │   │   └── charts/
│   │   │       ├── YieldTrajectoryChart.tsx    # Historical vs predicted yield
│   │   │       ├── WeatherAnalyticsCharts.tsx  # Temp, rainfall, water balance
│   │   │       ├── SoilAnalyticsChart.tsx      # Soil radar & pH profile
│   │   │       └── SatelliteAnalyticsChart.tsx # Multi-spectral trend lines
│   │   ├── services/
│   │   │   └── api.ts            # Centralized API service for frontend
│   │   ├── data/
│   │   │   └── districts.ts      # District metadata & baseline cache
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   └── vite.config.ts
└── README.md
```

---

## 🤖 Machine Learning Model

- **Model Type**: Gradient Boosting Regression (`GradientBoostingRegressor`)
- **Tuned Hyperparameters**:
  - `n_estimators`: 50
  - `learning_rate`: 0.05
  - `max_depth`: 2
  - `min_samples_leaf`: 2
- **Validation Metrics**:
  - **R² Score**: `0.663`
  - **MAE**: `189.44 kg/ha`
  - **RMSE**: `279.69 kg/ha`

### Strict 19-Feature Input Order:
1. `temp_mean` (°C)
2. `temp_max` (°C)
3. `total_precipitation` (mm)
4. `total_radiation` (MJ/m²)
5. `total_gdd` (°C·day)
6. `total_water_balance` (mm)
7. `heavy_rain_days` (days)
8. `nitrogen_mean` (g/kg)
9. `phh2o_mean` (pH in H₂O)
10. `soc_mean` (Soil Organic Carbon %)
11. `NDVI_mean` (Canopy Vigour)
12. `NDVI_std` (Spatial Deviation)
13. `NDVI_min` (Minimum NDVI)
14. `NDVI_max` (Peak Canopy NDVI)
15. `NDRE_mean` (Red-Edge Index)
16. `EVI_mean` (Enhanced Vegetation)
17. `EVI_max` (Maximum EVI)
18. `GNDVI_mean` (Green NDVI)
19. `NDMI_mean` (Moisture Index)

---

## 🚀 Running the Project Locally

### 1. Backend (FastAPI)

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

The API will be available at `http://127.0.0.1:8000`.  
Interactive Swagger documentation is accessible at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite + TailwindCSS)

In a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 📡 REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Health status and loaded model specifications |
| `GET` | `/api/districts` | Available districts in CSV datasets |
| `GET` | `/api/yield/{district}` | Real historical yields (2020–2024) |
| `GET` | `/api/weather/{district}` | Yearly & monthly weather analytics |
| `GET` | `/api/soil/{district}` | Measured soil profile and pH |
| `GET` | `/api/satellite/{district}` | Sentinel-2 spectral observations |
| `GET` | `/api/features/{district}` | Intelligent 19-feature pre-population |
| `POST` | `/api/predict` | Run inference with strict 19-feature validation |

---

## 🔒 Data Integrity & Verification

- **No Synthetic ML Outputs**: No fake confidence percentages, fake recommendations, or fabricated satellite observations.
- **Real Historical Data**: All charts are directly mapped to the underlying CSV archives (`yield.csv`, `weather.csv`, `soil.csv`, `satellite.csv`).
- **Pydantic Validation**: All 19 model inputs are strictly typed and validated against `NaN`, infinite, or missing values.
