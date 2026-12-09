// API Service for CropCast
const API_BASE = import.meta.env.VITE_API_BASE || 'http://127.0.0.1:8000/api';

export interface DistrictInfo {
  id: string;
  name: string;
  state: string;
  has_yield?: boolean;
  has_weather?: boolean;
  has_soil?: boolean;
  has_satellite?: boolean;
}

export interface HistoricalYieldRecord {
  year: number;
  yield: number; // in kg/ha
  yield_tha: number; // in t/ha
}

export interface HistoricalYieldResponse {
  district: string;
  state: string;
  crop: string;
  season: string;
  unit: string;
  data: HistoricalYieldRecord[];
}

export interface WeatherYearly {
  year: number;
  temp_mean: number;
  temp_max: number;
  temp_min: number;
  precipitation: number;
  rain: number;
  radiation: number;
  gdd: number;
  water_balance: number;
  heavy_rain_days: number;
  heat_stress_days: number;
}

export interface WeatherResponse {
  district: string;
  yearly: WeatherYearly[];
  monthly: any[];
}

export interface SoilResponse {
  district: string;
  has_data: boolean;
  nitrogen_mean?: number;
  phh2o_mean?: number;
  soc_mean?: number;
  clay_mean?: number;
  sand_mean?: number;
  silt_mean?: number;
  cec_mean?: number;
  message?: string;
}

export interface SatelliteYearly {
  year: number;
  NDVI_mean: number;
  NDVI_std: number;
  NDVI_min: number;
  NDVI_max: number;
  NDRE_mean: number;
  NDRE_max: number;
  EVI_mean: number;
  EVI_max: number;
  GNDVI_mean: number;
  NDMI_mean: number;
  NDWI_mean: number;
  NBR_mean: number;
}

export interface SatelliteResponse {
  district: string;
  has_data: boolean;
  yearly: SatelliteYearly[];
  monthly: any[];
  message?: string;
}

export interface ModelFeatures {
  temp_mean: number;
  temp_max: number;
  total_precipitation: number;
  total_radiation: number;
  total_gdd: number;
  total_water_balance: number;
  heavy_rain_days: number;
  nitrogen_mean: number;
  phh2o_mean: number;
  soc_mean: number;
  NDVI_mean: number;
  NDVI_std: number;
  NDVI_min: number;
  NDVI_max: number;
  NDRE_mean: number;
  EVI_mean: number;
  EVI_max: number;
  GNDVI_mean: number;
  NDMI_mean: number;
}

export interface FeaturesResponse {
  features: Partial<ModelFeatures>;
  metadata: {
    district: string;
    year: number;
    weather_source: string | null;
    soil_source: string | null;
    satellite_source: string | null;
  };
  complete_features_available: boolean;
}

export interface ModelPerformance {
  model: string;
  r2: number;
  mae: number;
  rmse: number;
  unit: string;
  n_features: number;
}

export interface PredictionResponse {
  predicted_yield: number; // in kg/ha
  predicted_yield_tha: number; // in t/ha
  unit: string;
  model_performance: ModelPerformance;
}

export interface HealthResponse {
  status: string;
  model_loaded: boolean;
  features_count: number;
  model_architecture?: string;
  model_performance?: ModelPerformance;
}

// Helper fetch wrapper
async function apiRequest<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  try {
    const res = await fetch(url, options);
    if (!res.ok) {
      let errMsg = `Request failed: ${res.statusText} (${res.status})`;
      try {
        const errorJson = await res.json();
        if (errorJson.detail) {
          errMsg = typeof errorJson.detail === 'string' ? errorJson.detail : JSON.stringify(errorJson.detail);
        }
      } catch {
        // ignore parse error
      }
      throw new Error(errMsg);
    }
    return (await res.json()) as T;
  } catch (err: any) {
    if (err.name === 'TypeError' && err.message.includes('Failed to fetch')) {
      throw new Error('Unable to connect to prediction server. Please make sure the backend is running.');
    }
    throw err;
  }
}

export async function getHealth(): Promise<HealthResponse> {
  return apiRequest<HealthResponse>('/health');
}

export async function getDistricts(): Promise<DistrictInfo[]> {
  return apiRequest<DistrictInfo[]>('/districts');
}

export async function getHistoricalYield(district: string): Promise<HistoricalYieldResponse> {
  return apiRequest<HistoricalYieldResponse>(`/yield/${encodeURIComponent(district)}`);
}

export async function getWeatherData(district: string): Promise<WeatherResponse> {
  return apiRequest<WeatherResponse>(`/weather/${encodeURIComponent(district)}`);
}

export async function getSoilData(district: string): Promise<SoilResponse> {
  return apiRequest<SoilResponse>(`/soil/${encodeURIComponent(district)}`);
}

export async function getSatelliteData(district: string): Promise<SatelliteResponse> {
  return apiRequest<SatelliteResponse>(`/satellite/${encodeURIComponent(district)}`);
}

export async function getFeatures(district: string, year: number): Promise<FeaturesResponse> {
  return apiRequest<FeaturesResponse>(`/features/${encodeURIComponent(district)}?year=${year}`);
}

export async function predictYield(features: ModelFeatures): Promise<PredictionResponse> {
  return apiRequest<PredictionResponse>('/predict', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(features),
  });
}
