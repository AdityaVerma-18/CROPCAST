import os
import sys
from pathlib import Path
from typing import Dict, Any, List, Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import joblib
import numpy as np
import pandas as pd

# Resolve directories
BASE_DIR = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_DIR.parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from utils.preprocessing import (
    FEATURE_ORDER,
    PredictionInput,
    format_prediction_input,
    normalize_district_name,
)

MODEL_PATH = BASE_DIR / "models" / "crop_yield_gb_model.pkl"
if not MODEL_PATH.exists():
    MODEL_PATH = PROJECT_ROOT / "crop_yield_gb_model.pkl"

FEATURES_PKL_PATH = BASE_DIR / "models" / "gb_model_features.pkl"
if not FEATURES_PKL_PATH.exists():
    FEATURES_PKL_PATH = PROJECT_ROOT / "gb_model_features.pkl"

DATA_DIR = BASE_DIR / "data"
YIELD_CSV_PATH = DATA_DIR / "yield.csv" if (DATA_DIR / "yield.csv").exists() else PROJECT_ROOT / "master_yield_features.csv"
WEATHER_CSV_PATH = DATA_DIR / "weather.csv" if (DATA_DIR / "weather.csv").exists() else PROJECT_ROOT / "weather_main.csv"
SATELLITE_CSV_PATH = DATA_DIR / "satellite.csv" if (DATA_DIR / "satellite.csv").exists() else PROJECT_ROOT / "satellite_main.csv"
SOIL_CSV_PATH = DATA_DIR / "soil.csv" if (DATA_DIR / "soil.csv").exists() else PROJECT_ROOT / "soil_main.csv"

# Global state
app_state: Dict[str, Any] = {
    "model": None,
    "feature_names": [],
    "yield_df": None,
    "weather_df": None,
    "satellite_df": None,
    "soil_df": None,
    "districts_meta": [],
}

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Load Model
    print(f"Loading Gradient Boosting model from {MODEL_PATH}...")
    if MODEL_PATH.exists():
        app_state["model"] = joblib.load(MODEL_PATH)
        print("Model loaded successfully!")
    else:
        print(f"Warning: Model file not found at {MODEL_PATH}")

    # Load Features Metadata
    if FEATURES_PKL_PATH.exists():
        app_state["feature_names"] = joblib.load(FEATURES_PKL_PATH)
    else:
        app_state["feature_names"] = FEATURE_ORDER

    # Load and Standardize CSVs
    print("Loading CSV datasets...")
    if YIELD_CSV_PATH.exists():
        df_y = pd.read_csv(YIELD_CSV_PATH)
        df_y["district_norm"] = df_y["District"].astype(str).apply(normalize_district_name)
        app_state["yield_df"] = df_y

    if WEATHER_CSV_PATH.exists():
        df_w = pd.read_csv(WEATHER_CSV_PATH)
        df_w["district_norm"] = df_w["district"].astype(str).apply(normalize_district_name)
        app_state["weather_df"] = df_w

    if SATELLITE_CSV_PATH.exists():
        df_sat = pd.read_csv(SATELLITE_CSV_PATH)
        df_sat["district_norm"] = df_sat["district"].astype(str).apply(normalize_district_name)
        app_state["satellite_df"] = df_sat

    if SOIL_CSV_PATH.exists():
        df_s = pd.read_csv(SOIL_CSV_PATH)
        df_s["district_norm"] = df_s["district"].astype(str).apply(normalize_district_name)
        app_state["soil_df"] = df_s

    # Compile available districts list
    districts_map = {}
    if app_state["yield_df"] is not None:
        for _, row in app_state["yield_df"].iterrows():
            d_name = str(row["District"]).strip()
            norm = normalize_district_name(d_name)
            districts_map[norm] = {
                "id": norm.replace(" ", "_"),
                "name": d_name,
                "state": str(row.get("State", "Uttar Pradesh")),
                "has_yield": True,
            }

    if app_state["weather_df"] is not None:
        for d_name in app_state["weather_df"]["district"].unique():
            norm = normalize_district_name(str(d_name))
            if norm not in districts_map:
                districts_map[norm] = {
                    "id": norm.replace(" ", "_"),
                    "name": str(d_name).strip(),
                    "state": "Uttar Pradesh",
                    "has_yield": False,
                }
            districts_map[norm]["has_weather"] = True

    if app_state["soil_df"] is not None:
        for d_name in app_state["soil_df"]["district"].unique():
            norm = normalize_district_name(str(d_name))
            if norm in districts_map:
                districts_map[norm]["has_soil"] = True

    if app_state["satellite_df"] is not None:
        for d_name in app_state["satellite_df"]["district"].unique():
            norm = normalize_district_name(str(d_name))
            if norm in districts_map:
                districts_map[norm]["has_satellite"] = True

    app_state["districts_meta"] = list(districts_map.values())
    print(f"Datasets initialized. Found {len(app_state['districts_meta'])} districts.")
    yield


app = FastAPI(
    title="CROPCAST AI - Satellite Yield Intelligence API",
    version="2.0.0",
    description="FastAPI service for crop yield prediction using trained Gradient Boosting Regression and multi-modal datasets.",
    lifespan=lifespan,
)

# Enable CORS for React frontend development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# 1. Health Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "model_loaded": app_state["model"] is not None,
        "features_count": len(FEATURE_ORDER),
        "model_architecture": "GradientBoostingRegressor",
        "model_performance": {
            "model": "Gradient Boosting Regression",
            "r2": 0.663,
            "mae": 189.44,
            "rmse": 279.69,
            "unit": "kg/ha",
        },
    }

# ---------------------------------------------------------------------------
# 2. Districts Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/districts")
def get_districts():
    if not app_state["districts_meta"]:
        # Fallback if datasets were not loaded
        return [
            {"id": "azamgarh", "name": "Azamgarh", "state": "Uttar Pradesh"},
            {"id": "chandauli", "name": "Chandauli", "state": "Uttar Pradesh"},
            {"id": "gorakhpur", "name": "Gorakhpur", "state": "Uttar Pradesh"},
            {"id": "pilibhit", "name": "Pilibhit", "state": "Uttar Pradesh"},
        ]
    return app_state["districts_meta"]

# ---------------------------------------------------------------------------
# 3. Historical Yield Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/yield/{district}")
def get_historical_yield(district: str):
    df_y = app_state["yield_df"]
    if df_y is None:
        raise HTTPException(status_code=500, detail="Yield dataset not loaded")

    norm = normalize_district_name(district)
    matched = df_y[df_y["district_norm"] == norm]

    if matched.empty:
        raise HTTPException(status_code=404, detail=f"District '{district}' not found in yield dataset")

    # Prefer Kharif, then Total, then first row
    kharif_rows = matched[matched["Season"].str.lower() == "kharif"]
    row = kharif_rows.iloc[0] if not kharif_rows.empty else matched.iloc[0]

    # Map the yield columns into standard year series:
    # 'Yield-2020-21', 'Yield-2021-22', 'Yield-2022-23', 'Yield-2023-24', 'Yield-2024-25'
    year_col_map = [
        (2020, "Yield-2020-21"),
        (2021, "Yield-2021-22"),
        (2022, "Yield-2022-23"),
        (2023, "Yield-2023-24"),
        (2024, "Yield-2024-25"),
    ]

    records = []
    for yr, col in year_col_map:
        if col in row and pd.notna(row[col]):
            val = float(row[col])
            records.append({
                "year": yr,
                "yield": round(val, 2),
                "yield_tha": round(val / 1000.0, 2),
            })

    records.sort(key=lambda x: x["year"])

    return {
        "district": str(row["District"]),
        "state": str(row.get("State", "Uttar Pradesh")),
        "crop": str(row.get("Crop", "Rice")),
        "season": str(row.get("Season", "Kharif")),
        "unit": "kg/ha",
        "data": records,
    }

# ---------------------------------------------------------------------------
# 4. Weather Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/weather/{district}")
def get_weather(district: str):
    df_w = app_state["weather_df"]
    if df_w is None:
        raise HTTPException(status_code=500, detail="Weather dataset not loaded")

    norm = normalize_district_name(district)
    matched = df_w[df_w["district_norm"] == norm]

    if matched.empty:
        raise HTTPException(status_code=404, detail=f"District '{district}' not found in weather dataset")

    # Yearly aggregations:
    # temp_mean (mean), temp_max (max), temp_min (min), precipitation (sum),
    # rain (sum), radiation (sum), gdd (sum), water_balance (sum),
    # heavy_rain_days (sum), heat_stress_days (sum)
    yearly_records = []
    years = sorted(matched["year"].unique())

    for yr in years:
        yr_df = matched[matched["year"] == yr]
        yearly_records.append({
            "year": int(yr),
            "temp_mean": round(float(yr_df["temp_mean"].mean()), 2),
            "temp_max": round(float(yr_df["temp_max"].max()), 2),
            "temp_min": round(float(yr_df["temp_min"].min()), 2),
            "precipitation": round(float(yr_df["precipitation"].sum()), 2),
            "rain": round(float(yr_df["rain"].sum()), 2),
            "radiation": round(float(yr_df["radiation"].sum()), 2),
            "gdd": round(float(yr_df["gdd"].sum()), 2),
            "water_balance": round(float(yr_df["water_balance"].sum()), 2),
            "heavy_rain_days": int(yr_df["heavy_rain_days"].sum()),
            "heat_stress_days": int(yr_df["heat_stress_days"].sum()),
        })

    # Monthly raw data
    monthly_cols = [
        "year", "month", "temp_mean", "temp_max", "temp_min",
        "precipitation", "rain", "radiation", "gdd",
        "water_balance", "heavy_rain_days", "heat_stress_days"
    ]
    monthly_records = []
    for _, row in matched[monthly_cols].iterrows():
        monthly_records.append({
            "year": int(row["year"]),
            "month": int(row["month"]),
            "temp_mean": round(float(row["temp_mean"]), 2),
            "temp_max": round(float(row["temp_max"]), 2),
            "temp_min": round(float(row["temp_min"]), 2),
            "precipitation": round(float(row["precipitation"]), 2),
            "rain": round(float(row["rain"]), 2),
            "radiation": round(float(row["radiation"]), 2),
            "gdd": round(float(row["gdd"]), 2),
            "water_balance": round(float(row["water_balance"]), 2),
            "heavy_rain_days": int(row["heavy_rain_days"]),
            "heat_stress_days": int(row["heat_stress_days"]),
        })

    return {
        "district": str(matched["district"].iloc[0]),
        "yearly": yearly_records,
        "monthly": monthly_records,
    }

# ---------------------------------------------------------------------------
# 5. Soil Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/soil/{district}")
def get_soil(district: str):
    df_s = app_state["soil_df"]
    if df_s is None:
        raise HTTPException(status_code=500, detail="Soil dataset not loaded")

    norm = normalize_district_name(district)
    matched = df_s[df_s["district_norm"] == norm]

    if matched.empty:
        return {
            "district": district,
            "has_data": False,
            "message": "No soil record found for this district",
        }

    row = matched.iloc[0]
    return {
        "district": str(row["district"]),
        "has_data": True,
        "nitrogen_mean": round(float(row["nitrogen_mean"]), 6),
        "phh2o_mean": round(float(row["phh2o_mean"]), 6),
        "soc_mean": round(float(row["soc_mean"]), 6),
        "clay_mean": round(float(row["clay_mean"]), 2),
        "sand_mean": round(float(row["sand_mean"]), 2),
        "silt_mean": round(float(row["silt_mean"]), 2),
        "cec_mean": round(float(row["cec_mean"]), 2),
    }

# ---------------------------------------------------------------------------
# 6. Satellite Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/satellite/{district}")
def get_satellite(district: str):
    df_sat = app_state["satellite_df"]
    if df_sat is None:
        raise HTTPException(status_code=500, detail="Satellite dataset not loaded")

    norm = normalize_district_name(district)
    matched = df_sat[df_sat["district_norm"] == norm]

    if matched.empty:
        return {
            "district": district,
            "has_data": False,
            "message": f"Satellite spectral observations not available for {district} in dataset",
            "yearly": [],
            "monthly": [],
        }

    # Aggregate yearly
    yearly_records = []
    years = sorted(matched["year"].unique())

    for yr in years:
        yr_df = matched[matched["year"] == yr]
        yearly_records.append({
            "year": int(yr),
            "NDVI_mean": round(float(yr_df["NDVI_mean"].mean()), 6),
            "NDVI_std": round(float(yr_df["NDVI_std"].mean()), 6),
            "NDVI_min": round(float(yr_df["NDVI_mean"].min()), 6),
            "NDVI_max": round(float(yr_df["NDVI_mean"].max()), 6),
            "NDRE_mean": round(float(yr_df["NDRE_mean"].mean()), 6),
            "NDRE_max": round(float(yr_df["NDRE_max"].max()), 6),
            "EVI_mean": round(float(yr_df["EVI_mean"].mean()), 6),
            "EVI_max": round(float(yr_df["EVI_max"].max()), 6),
            "GNDVI_mean": round(float(yr_df["GNDVI_mean"].mean()), 6),
            "NDMI_mean": round(float(yr_df["NDMI_mean"].mean()), 6),
            "NDWI_mean": round(float(yr_df["NDWI_mean"].mean()), 6),
            "NBR_mean": round(float(yr_df["NBR_mean"].mean()), 6),
        })

    # Monthly records
    monthly_records = []
    for _, row in matched.iterrows():
        monthly_records.append({
            "year": int(row["year"]),
            "month": str(row["month"]),
            "NDVI_mean": round(float(row["NDVI_mean"]), 4),
            "NDVI_std": round(float(row["NDVI_std"]), 4),
            "NDVI_min": round(float(row["NDVI_min"]), 4),
            "NDVI_max": round(float(row["NDVI_max"]), 4),
            "NDRE_mean": round(float(row["NDRE_mean"]), 4),
            "EVI_mean": round(float(row["EVI_mean"]), 4),
            "GNDVI_mean": round(float(row["GNDVI_mean"]), 4),
            "NDMI_mean": round(float(row["NDMI_mean"]), 4),
            "NDWI_mean": round(float(row["NDWI_mean"]), 4),
        })

    return {
        "district": str(matched["district"].iloc[0]),
        "has_data": True,
        "yearly": yearly_records,
        "monthly": monthly_records,
    }

# ---------------------------------------------------------------------------
# 7. Intelligent Feature Pre-Population Endpoint
# ---------------------------------------------------------------------------
@app.get("/api/features/{district}")
def get_features_for_district(district: str, year: Optional[int] = Query(2024)):
    """
    Intelligently retrieves and calculates the 19 features from the actual datasets
    for a given district and reference year, allowing auto-population on the frontend.
    """
    norm = normalize_district_name(district)

    features: Dict[str, Any] = {}
    metadata: Dict[str, Any] = {
        "district": district,
        "year": year,
        "weather_source": None,
        "soil_source": None,
        "satellite_source": None,
    }

    # 1. Weather Features
    df_w = app_state["weather_df"]
    if df_w is not None:
        matched_w = df_w[df_w["district_norm"] == norm]
        if not matched_w.empty:
            # If specified year is available, use it; otherwise use latest available year
            if year in matched_w["year"].values:
                yr_w = matched_w[matched_w["year"] == year]
                metadata["weather_source"] = f"weather_main.csv ({year})"
            else:
                latest_yr = int(matched_w["year"].max())
                yr_w = matched_w[matched_w["year"] == latest_yr]
                metadata["weather_source"] = f"weather_main.csv ({latest_yr} latest)"

            features["temp_mean"] = round(float(yr_w["temp_mean"].mean()), 2)
            features["temp_max"] = round(float(yr_w["temp_max"].max()), 2)
            features["total_precipitation"] = round(float(yr_w["precipitation"].sum()), 2)
            features["total_radiation"] = round(float(yr_w["radiation"].sum()), 2)
            features["total_gdd"] = round(float(yr_w["gdd"].sum()), 2)
            features["total_water_balance"] = round(float(yr_w["water_balance"].sum()), 2)
            features["heavy_rain_days"] = int(yr_w["heavy_rain_days"].sum())

    # 2. Soil Features
    df_s = app_state["soil_df"]
    if df_s is not None:
        matched_s = df_s[df_s["district_norm"] == norm]
        if not matched_s.empty:
            row_s = matched_s.iloc[0]
            metadata["soil_source"] = "soil_main.csv"
            features["nitrogen_mean"] = round(float(row_s["nitrogen_mean"]), 6)
            features["phh2o_mean"] = round(float(row_s["phh2o_mean"]), 6)
            features["soc_mean"] = round(float(row_s["soc_mean"]), 6)

    # 3. Satellite Features
    df_sat = app_state["satellite_df"]
    if df_sat is not None:
        matched_sat = df_sat[df_sat["district_norm"] == norm]
        if not matched_sat.empty:
            if year in matched_sat["year"].values:
                yr_sat = matched_sat[matched_sat["year"] == year]
                metadata["satellite_source"] = f"satellite_main.csv ({year})"
            else:
                latest_yr = int(matched_sat["year"].max())
                yr_sat = matched_sat[matched_sat["year"] == latest_yr]
                metadata["satellite_source"] = f"satellite_main.csv ({latest_yr} latest)"

            features["NDVI_mean"] = round(float(yr_sat["NDVI_mean"].mean()), 6)
            features["NDVI_std"] = round(float(yr_sat["NDVI_std"].mean()), 6)
            features["NDVI_min"] = round(float(yr_sat["NDVI_mean"].min()), 6)
            features["NDVI_max"] = round(float(yr_sat["NDVI_mean"].max()), 6)
            features["NDRE_mean"] = round(float(yr_sat["NDRE_mean"].mean()), 6)
            features["EVI_mean"] = round(float(yr_sat["EVI_mean"].mean()), 6)
            features["EVI_max"] = round(float(yr_sat["EVI_max"].max()), 6)
            features["GNDVI_mean"] = round(float(yr_sat["GNDVI_mean"].mean()), 6)
            features["NDMI_mean"] = round(float(yr_sat["NDMI_mean"].mean()), 6)

    return {
        "features": features,
        "metadata": metadata,
        "complete_features_available": len(features) == len(FEATURE_ORDER),
    }

# ---------------------------------------------------------------------------
# 8. Prediction Endpoint
# ---------------------------------------------------------------------------
@app.post("/api/predict")
def predict_crop_yield(input_data: PredictionInput):
    model = app_state["model"]
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Prediction model is not loaded. Please verify model file availability."
        )

    try:
        # Strictly format the 19 features in exact order
        input_df = format_prediction_input(input_data)

        # Run inference
        prediction_val = float(model.predict(input_df)[0])
        predicted_kg = round(prediction_val, 2)
        predicted_tha = round(predicted_kg / 1000.0, 2)

        return {
            "predicted_yield": predicted_kg,
            "predicted_yield_tha": predicted_tha,
            "unit": "kg/ha",
            "model_performance": {
                "model": "Gradient Boosting Regression",
                "r2": 0.663,
                "mae": 189.44,
                "rmse": 279.69,
                "unit": "kg/ha",
                "n_features": 19,
            },
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
