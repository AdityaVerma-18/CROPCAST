# 🌾 CropCast — Multi-Modal Crop Yield Prediction

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.x-3776AB?logo=python)
![scikit-learn](https://img.shields.io/badge/scikit--learn-ML-F7931E?logo=scikitlearn)

A full-stack Machine Learning and geospatial analytics web application that predicts **district-level Kharif rice yield** across Uttar Pradesh using multi-modal environmental data:

* 🛰️ **Sentinel-2 Multi-Spectral Indices** (`NDVI`, `NDRE`, `EVI`, `GNDVI`, `NDMI`, `NDWI`, `NBR`)
* 🌦️ **Hydro-Meteorological Indicators** (temperature, precipitation, solar radiation, `GDD`, `DTR`, water balance)
* 🌱 **Rhizosphere Soil Properties** (nitrogen, soil pH in H₂O, and soil organic carbon from SoilGrids 2.0)

The project combines **Geospatial Raster Processing**, **Exploratory Data Analysis (EDA)**, **Multi-Modal Data Fusion**, **Leave-One-Out Cross-Validation (LOOCV)**, a **FastAPI REST API**, and an interactive **React + Three.js** frontend.

---

# ✨ Features

* 🌾 District-level Kharif rice yield prediction (`kg/ha` and `t/ha`) using Gradient Boosting Regression
* 🛰️ Sentinel-2 L2A band processing with Scene Classification Layer (`SCL`) cloud/invalid pixel masking
* 🌦️ Historical weather aggregation & derived agro-climatic indices (`GDD`, `DTR`, Water Balance)
* 🌱 ISRIC SoilGrids 2.0 (`250 m`, `5–15 cm`, `Q0.5`) zonal soil statistics extraction
* ⚡ Fast React 19 + TypeScript + Vite 8 frontend with Three.js, GSAP ScrollTrigger & Recharts analytics
* 🔗 FastAPI REST API with strict Pydantic 19-feature validation & intelligent district pre-population
* 📊 Complete data extraction, EDA, and model benchmarking Jupyter notebooks included
* 📱 Responsive dark-themed interactive dashboard with historical vs. predicted yield trajectories

---

# 🛠 Tech Stack

## Frontend

* React 19 & TypeScript
* Vite 8
* Tailwind CSS 4
* Three.js
* GSAP & Lenis Smooth Scroll
* Recharts
* Lucide React

## Backend

* FastAPI
* Uvicorn
* Pydantic v2
* scikit-learn
* pandas & NumPy
* Joblib

## Data Science & Geospatial

* Jupyter Notebook
* pandas & NumPy
* scikit-learn
* GeoPandas & Rasterio
* Matplotlib & Seaborn

---

# 🤖 Machine Learning Models

## Selected Yield Predictor

**Algorithm**

* Gradient Boosting Regression (`GradientBoostingRegressor` — `n_estimators=50`, `learning_rate=0.05`, `max_depth=2`, `min_samples_leaf=2`, `random_state=42`)

**Validation Strategy**

* Leave-One-Out Cross-Validation (**LOOCV**) on $X \in \mathbb{R}^{20 \times 19},\ y \in \mathbb{R}^{20}$ (20 district-year observations across **Azamgarh**, **Chandauli**, **Gorakhpur**, and **Pilibhit** for **2020–21 to 2024–25**)

**Input Features (Strict 19-Feature Schema)**

* **Weather (7):** `temp_mean`, `temp_max`, `total_precipitation`, `total_radiation`, `total_gdd`, `total_water_balance`, `heavy_rain_days`
* **Soil (3):** `nitrogen_mean`, `phh2o_mean`, `soc_mean`
* **Satellite (9):** `NDVI_mean`, `NDVI_std`, `NDVI_min`, `NDVI_max`, `NDRE_mean`, `EVI_mean`, `EVI_max`, `GNDVI_mean`, `NDMI_mean`

**Output**

* Predicted Rice Yield (`kg/ha` and `t/ha`)

---

## Model Benchmarking (LOOCV)

Four regression algorithms were evaluated under the same LOOCV design (`19` train / `1` test per fold) after correlation-based feature selection:

| Model                       | MAE (kg/ha) | RMSE (kg/ha) | R²         |
| --------------------------- | ----------- | ------------ | ---------- |
| Random Forest (`300` trees) | 264.93      | 357.31       | 0.451      |
| Ridge Regression (`α = 1`)  | 247.64      | 303.86       | 0.603      |
| SVR (RBF, `C = 100`)        | 510.08      | 534.46       | -0.229     |
| Initial Gradient Boosting   | 192.58      | 282.17       | 0.657      |
| **Selected Gradient Boosting** | **189.44** | **279.69** | **0.663** |

---

## Spectral & Agro-Climatic Feature Engineering

* **Satellite Processing:** 20 m Sentinel-2 bands (`B05`, `B08A`, `B11`, `B12`, `SCL`) are resampled to the 10 m `B04` reference grid, cloud-masked via `SCL` classes `{4, 5, 6, 7}`, and converted to surface reflectance ($\rho = \text{DN} / 10000$) to compute 7 spectral indices (`NDVI`, `NDRE`, `EVI`, `GNDVI`, `NDMI`, `NDWI`, `NBR`).
* **Weather Indicators:** Daily Open-Meteo archive records (June–October, `Asia/Kolkata`) are transformed into Growing Degree Days ($\text{GDD}_d = \max(0, T_{\text{mean},d} - 10)$), Diurnal Temperature Range ($\text{DTR}_d = T_{\text{max},d} - T_{\text{min},d}$), and Water Balance ($\text{WB}_d = P_d - \text{ET}_{0,d}$).

---

# 📁 Project Structure

```text
cropcast/
│
├── cropcast_user_dashboard/
│   ├── backend/
│   │   ├── main.py                           # FastAPI application & REST endpoints
│   │   ├── requirements.txt                  # Python dependencies
│   │   ├── data/
│   │   │   ├── yield.csv                     # Historical Kharif rice yield (2020–2024)
│   │   │   ├── weather.csv                   # Aggregated Open-Meteo weather metrics
│   │   │   ├── satellite.csv                 # Sentinel-2 spectral index summaries
│   │   │   └── soil.csv                      # SoilGrids 2.0 district soil statistics
│   │   ├── models/
│   │   │   ├── crop_yield_gb_model.pkl       # Trained Gradient Boosting model
│   │   │   └── gb_model_features.pkl         # Strict 19-feature ordering schema
│   │   └── utils/
│   │       ├── __init__.py
│   │       └── preprocessing.py              # Pydantic validation & feature ordering
│   │
│   ├── frontend/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── RocketSection.tsx         # Launch narrative scroll stage
│   │   │   │   ├── SatelliteSection.tsx      # Orbital Sentinel-2 visualization
│   │   │   │   ├── WeatherSection.tsx        # Atmospheric weather stage
│   │   │   │   ├── SoilSection.tsx           # Underground rhizosphere stage
│   │   │   │   ├── CropPredictionSection.tsx # Interactive yield prediction workspace
│   │   │   │   └── charts/                   # Yield, Weather, Soil & Satellite charts
│   │   │   ├── data/districts.ts             # District metadata & baselines
│   │   │   ├── services/api.ts               # Centralized FastAPI client
│   │   │   ├── App.tsx
│   │   │   └── main.tsx
│   │   ├── index.html
│   │   ├── package.json
│   │   ├── package-lock.json
│   │   └── vite.config.ts
│   └── README.md
│
├── satelite_data_extraction/
│   ├── 01_satellite_data_extraction.ipynb    # District GeoJSON boundary prep
│   └── 02_image processing.ipynb             # Band clipping, SCL masking & indices
│
├── soil_data_extraction/
│   ├── soil_extraction.ipynb                 # SoilGrids WCS download & zonal stats
│   └── soil_data/
│       ├── metadata.csv
│       └── soil_features.csv
│
├── weather_data_extraction/
│   └── weatherextraction.ipynb               # Open-Meteo historical weather pipeline
│
├── data/
│   ├── boundaries/                           # UP district shapefile & GeoJSONs
│   ├── csv_datasets/                         # Processed CSVs & eda.ipynb
│   ├── csv_unprocessed(soil_weather)/        # Intermediate soil & weather tables
│   ├── yield/                                # DES district yield archives
│   ├── final dataset/                        # Feature fusion & merge.ipynb
│   └── checks .ipynb                         # Yield dataset alignment notebook
│
├── outputs/
│   └── models/
│       ├── models/                           # Trained GB, Ridge & Random Forest models
│       └── features/                         # Serialized feature schemas
│
├── screenshots/                              # Dashboard & scroll-narrative screenshots
│
├── .gitignore
└── README.md
```

---

# 📸 Screenshots

### 1. Orbital Launch Intro
Scroll-driven opening sequence introducing the **From Space to Yield** multi-modal forecasting pipeline.
![Orbital Launch Intro](screenshots/01_launch.jpg)

### 2. Multispectral Satellite Observatory
Interactive Sentinel-2 orbital visualization highlighting deployed solar arrays and nadir VNIR/SWIR spectral scanning.
![Multispectral Satellite Observatory](screenshots/02_satellite.jpg)

### 3. Hydro-Meteorological Weather Stage
Atmospheric storm and rainfall simulation illustrating precipitation, humidity, and water-balance drivers of crop biomass.
![Hydro-Meteorological Weather Stage](screenshots/03_weather.jpg)

### 4. Rhizosphere Soil Dynamics
Underground soil stratum view depicting seed germination, root expansion, nitrogen availability, and soil pH balance.
![Rhizosphere Soil Dynamics](screenshots/04_soil.jpg)

### 5. Crop Yield Prediction Platform
Core prediction workspace with district/year auto-population, strict 19-feature inputs, `GradientBoostingRegressor` yield output (`3.32 t/ha` for Chandauli), and historical vs. predicted yield trajectory.
![Crop Yield Prediction Platform](screenshots/05_prediction_platform.jpg)

### 6. Multi-Modal Dataset Analytics
Empirical analytics panels visualizing historical temperature, monsoon rainfall, cumulative water balance, and agro-climatic stress days (`2020–2024`).
![Multi-Modal Dataset Analytics](screenshots/06_analytics.jpg)

---

# 🚀 Getting Started

## Prerequisites

* Node.js (v18 or above)
* Python 3.x
* pip

(Optional)

* Jupyter Notebook (to explore or retrain the models)

---

## Backend Setup

```bash
cd cropcast_user_dashboard/backend

pip install -r requirements.txt

python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend runs on:

```
http://127.0.0.1:8000
```

Interactive Swagger API documentation is available at:

```
http://127.0.0.1:8000/docs
```

---

## Frontend Setup

```bash
cd cropcast_user_dashboard/frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs on:

```
http://localhost:5173
```

> Make sure both the FastAPI backend and React frontend are running simultaneously.

---

# 📊 Model Training & Data Pipeline

All data preparation, EDA, feature fusion, LOOCV benchmarking, and model serialization are reproducible using the included notebooks and CSV archives:

| Notebook                            | Source Data / API                         | Output / Purpose                                  |
| ----------------------------------- | ----------------------------------------- | ------------------------------------------------- |
| `01_satellite_data_extraction.ipynb`| `UP_districts.shp`                        | Extracts per-district `.geojson` boundaries       |
| `02_image processing.ipynb`         | Sentinel-2 L2A bands (`B02`–`B12`, `SCL`) | Computes 7 spectral indices into `satellite_main.csv` |
| `soil_extraction.ipynb`             | ISRIC SoilGrids 2.0 WCS                   | Computes zonal soil stats into `soil_features.csv`|
| `weatherextraction.ipynb`           | Open-Meteo Historical Archive API         | Aggregates weather & GDD/DTR/WB indicators        |
| `checks .ipynb`                     | DES district yield CSVs                   | Produces aligned `master_yield_features.csv`      |
| `eda.ipynb`                         | Processed CSV datasets                    | Exploratory analysis, distributions & correlations|
| `merge.ipynb`                       | Fused 20 × 19 district-year matrix        | LOOCV benchmarking & `.pkl` model export          |

> **Note:** Raw Sentinel-2 `.jp2` imagery (`data/raw_satellite/`), cropped `.tif` bands (`data/processed_satellite/`), and raw/clipped SoilGrids `.tif` rasters (~24+ GB total) are excluded via `.gitignore`. All aggregated CSVs, boundaries, and trained models required to run the platform are included.

---

# 🔗 API Endpoints

| Method | Endpoint                   | Description                                           |
| ------ | -------------------------- | ----------------------------------------------------- |
| `GET`  | `/api/health`              | API health status and loaded model metrics            |
| `GET`  | `/api/districts`           | Available districts and dataset coverage flags        |
| `GET`  | `/api/yield/{district}`    | Historical Kharif rice yields (`2020–2024`)           |
| `GET`  | `/api/weather/{district}`  | Yearly & monthly weather and agro-climatic metrics    |
| `GET`  | `/api/soil/{district}`     | Measured soil profile (`N`, `pH`, `SOC`, texture)     |
| `GET`  | `/api/satellite/{district}`| Yearly & monthly Sentinel-2 spectral index series     |
| `GET`  | `/api/features/{district}` | Auto-populated 19-feature vector for a target year    |
| `POST` | `/api/predict`             | Run yield prediction with strict 19-feature validation|

---

## POST `/api/predict`

Predicts Kharif rice yield (`kg/ha` and `t/ha`) from the 19 environmental features.

### Request

```json
{
  "temp_mean": 29.72,
  "temp_max": 45.8,
  "total_precipitation": 1107.0,
  "total_radiation": 2750.82,
  "total_gdd": 3013.1,
  "total_water_balance": 413.37,
  "heavy_rain_days": 17,
  "nitrogen_mean": 0.333385,
  "phh2o_mean": 3.462317,
  "soc_mean": 3.17203,
  "NDVI_mean": 0.324709,
  "NDVI_std": 0.144881,
  "NDVI_min": 0.145701,
  "NDVI_max": 0.442045,
  "NDRE_mean": 0.216789,
  "EVI_mean": 0.404038,
  "EVI_max": 2177.0435,
  "GNDVI_mean": 0.305672,
  "NDMI_mean": 0.099075
}
```

### Response

```json
{
  "predicted_yield": 3318.66,
  "predicted_yield_tha": 3.32,
  "unit": "kg/ha",
  "model_performance": {
    "model": "Gradient Boosting Regression",
    "r2": 0.663,
    "mae": 189.44,
    "rmse": 279.69,
    "unit": "kg/ha",
    "n_features": 19
  }
}
```

---

# 📜 Available Scripts

Run inside `cropcast_user_dashboard/frontend`:

| Command           | Description                   |
| ----------------- | ----------------------------- |
| `npm install`     | Install project dependencies  |
| `npm run dev`     | Start Vite development server |
| `npm run build`   | Build production version      |
| `npm run preview` | Preview production build      |
| `npm run lint`    | Run Oxlint                    |

---

# 📚 Technical References

* **Spectral Indices:** Rouse et al. (1974) `NDVI`; Barnes et al. (2000) `NDRE`; Huete et al. (2002) `EVI`; Gitelson et al. (1996) `GNDVI`; Gao (1996) `NDMI`; McFeeters (1996) `NDWI`; Key & Benson (2006) `NBR`.
* **Agro-Meteorological Indicators:** Bowden et al. (2023) — monsoon variability, Growing Degree Days (`GDD`), Diurnal Temperature Range (`DTR`), and Water Balance (`WB`) for Indian rice production.
* **Multimodal ML & Validation Design:** Mantri & Purohit (2023); Martinez-Ferrer et al. (2020); Sujatha (2024); Filippi, Han & Bishop (2024/2025) — leakage-resistant validation and multi-source Earth observation fusion.

---

# 💡 Future Improvements

* Expand dataset coverage to additional districts and multi-year cropping seasons
* Incorporate full district-level Sentinel-2 satellite coverage across all target regions
* Early-season (mid-Kharif) yield forecasting validation & independent-year holdout testing
* SHAP explainability and spatial residual diagnostics in the dashboard
* Database integration & prediction history tracking
* Cloud deployment (Dockerized FastAPI + static frontend hosting)

---

# 👨‍💻 Author

**Aditya Verma**

GitHub: https://github.com/AdityaVerma-18

---

## ⭐ If you found this project useful, consider giving it a star!
