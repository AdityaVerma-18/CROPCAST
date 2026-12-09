# CROPCAST — Satellite Yield Intelligence

Multi-modal Kharif rice yield prediction platform synthesizing Sentinel-2 orbital multi-spectral indices, historical weather & hydro-meteorology, and ISRIC SoilGrids rhizosphere soil properties with a trained **Gradient Boosting Regression** model (`R² = 0.663`, `MAE = 189.44 kg/ha`, `RMSE = 279.69 kg/ha`).

## Repository Structure

```text
cropcast/
├── cropcast_user_dashboard/       # FastAPI backend + React/Vite/TailwindCSS dashboard
│   ├── backend/                   # REST API, preprocessing, CSV datasets & GB model
│   ├── frontend/                  # Interactive analytics & yield prediction UI
│   └── README.md                  # Detailed dashboard & API documentation
├── satelite_data_extraction/      # Boundary prep & Sentinel-2 spectral index extraction
├── soil_data_extraction/          # SoilGrids WCS extraction & zonal statistics CSVs
├── weather_data_extraction/       # Open-Meteo historical weather extraction notebook
├── data/
│   ├── boundaries/                # UP district shapefile & target district GeoJSONs
│   ├── csv_datasets/              # Processed satellite, soil, weather CSVs & EDA notebook
│   ├── csv_unprocessed(soil_weather)/
│   ├── yield/                     # District-level historical crop yield CSVs
│   └── final dataset/             # Feature merge, model comparison & training notebook
└── outputs/models/                # Trained models (GB, RF, Ridge) & feature metadata
```

## Quick Start (Web Dashboard)

See [cropcast_user_dashboard/README.md](cropcast_user_dashboard/README.md) for full details.

### 1. Backend (FastAPI)

```bash
cd cropcast_user_dashboard/backend
pip install -r requirements.txt
python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd cropcast_user_dashboard/frontend
npm install
npm run dev
```

## Note on Excluded Large Datasets

Raw Sentinel-2 `.jp2` imagery (`data/raw_satellite/`), cropped intermediate `.tif` satellite rasters (`data/processed_satellite/`), and raw/clipped SoilGrids `.tif` rasters (`soil_data_extraction/soil_data/raw/`, `soil_data_extraction/soil_data/clipped/`) are excluded via `.gitignore` (~24+ GB total). All aggregated CSV datasets, district boundaries, trained model `.pkl` artifacts, notebooks, and the full-stack application are included so everything runs out of the box.
