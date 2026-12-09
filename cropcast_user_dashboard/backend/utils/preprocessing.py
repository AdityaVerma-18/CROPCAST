import math
from typing import Dict, List, Any
import numpy as np
import pandas as pd
from pydantic import BaseModel, Field, field_validator

FEATURE_ORDER: List[str] = [
    "temp_mean",
    "temp_max",
    "total_precipitation",
    "total_radiation",
    "total_gdd",
    "total_water_balance",
    "heavy_rain_days",
    "nitrogen_mean",
    "phh2o_mean",
    "soc_mean",
    "NDVI_mean",
    "NDVI_std",
    "NDVI_min",
    "NDVI_max",
    "NDRE_mean",
    "EVI_mean",
    "EVI_max",
    "GNDVI_mean",
    "NDMI_mean",
]

class PredictionInput(BaseModel):
    temp_mean: float = Field(..., description="Mean Temperature (°C)")
    temp_max: float = Field(..., description="Maximum Temperature (°C)")
    total_precipitation: float = Field(..., description="Total Precipitation (mm)")
    total_radiation: float = Field(..., description="Total Solar Radiation")
    total_gdd: float = Field(..., description="Total Growing Degree Days (°C·day)")
    total_water_balance: float = Field(..., description="Total Water Balance (mm)")
    heavy_rain_days: float = Field(..., description="Heavy Rain Days (days)")
    nitrogen_mean: float = Field(..., description="Soil Nitrogen Mean (g/kg or %)")
    phh2o_mean: float = Field(..., description="Soil pH in H2O")
    soc_mean: float = Field(..., description="Soil Organic Carbon Mean (%)")
    NDVI_mean: float = Field(..., description="NDVI Mean (dimensionless)")
    NDVI_std: float = Field(..., description="NDVI Standard Deviation")
    NDVI_min: float = Field(..., description="NDVI Minimum")
    NDVI_max: float = Field(..., description="NDVI Maximum")
    NDRE_mean: float = Field(..., description="NDRE Mean")
    EVI_mean: float = Field(..., description="EVI Mean")
    EVI_max: float = Field(..., description="EVI Maximum")
    GNDVI_mean: float = Field(..., description="GNDVI Mean")
    NDMI_mean: float = Field(..., description="NDMI Mean")

    @field_validator("*", mode="before")
    @classmethod
    def check_valid_number(cls, v: Any) -> float:
        if v is None:
            raise ValueError("Value cannot be null")
        try:
            val = float(v)
        except (ValueError, TypeError):
            raise ValueError(f"Value '{v}' must be a valid numeric number")
        if math.isnan(val) or math.isinf(val):
            raise ValueError("Value cannot be NaN or Infinity")
        return val

def format_prediction_input(input_data: PredictionInput) -> pd.DataFrame:
    """
    Constructs a single-row pandas DataFrame using the strict 19-feature order
    matching the trained Gradient Boosting model.
    """
    data_dict = input_data.model_dump()
    row = [data_dict[col] for col in FEATURE_ORDER]
    return pd.DataFrame([row], columns=FEATURE_ORDER)

def normalize_district_name(district: str) -> str:
    """
    Normalize district names for uniform matching.
    e.g. 'Azamgarh', 'azamgarh', 'Lakhimpur Kheri', 'lakhimpur_kheri'
    """
    clean = district.strip().lower().replace("_", " ").replace("-", " ")
    return clean
