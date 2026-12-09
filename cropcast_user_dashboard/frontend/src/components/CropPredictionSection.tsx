import React, { useState, useEffect, useRef, useCallback } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  Sprout,
  Satellite as SatelliteIcon,
  CloudRain,
  Layers,
  Sparkles,
  TrendingUp,
  RefreshCw,
  Sun,
  Droplets,
  BarChart3,
  ChevronDown,
  AlertCircle,
  Cpu,
  CheckCircle2,
  Sliders,
  ShieldCheck,
} from 'lucide-react';

import { DISTRICTS } from '../data/districts';
import {
  getDistricts,
  getHistoricalYield,
  getWeatherData,
  getSoilData,
  getSatelliteData,
  getFeatures,
  predictYield,
  getHealth,
  type DistrictInfo,
  type HistoricalYieldResponse,
  type WeatherResponse,
  type SoilResponse,
  type SatelliteResponse,
  type ModelFeatures,
} from '../services/api';

import { YieldTrajectoryChart } from './charts/YieldTrajectoryChart';
import { WeatherAnalyticsCharts } from './charts/WeatherAnalyticsCharts';
import { SoilAnalyticsChart } from './charts/SoilAnalyticsChart';
import { SatelliteAnalyticsChart } from './charts/SatelliteAnalyticsChart';

gsap.registerPlugin(ScrollTrigger);

interface CropPredictionSectionProps {
  onProgress?: (p: number) => void;
  onNavigateSection?: (index: number) => void;
}

export const CropPredictionSection: React.FC<CropPredictionSectionProps> = ({
  onProgress,
  onNavigateSection,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const appUIRef = useRef<HTMLDivElement>(null);

  // Available districts from API or fallback
  const [districtsList, setDistrictsList] = useState<DistrictInfo[]>([]);
  const [selectedDistrictName, setSelectedDistrictName] = useState<string>('Chandauli');
  const [predictionYear, setPredictionYear] = useState<number>(2026);
  const [cropType, setCropType] = useState<string>('Rice / Paddy (Kharif Season)');

  // Backend Health State
  const [backendStatus, setBackendStatus] = useState<'checking' | 'online' | 'offline'>('checking');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Dynamic CSV Data States
  const [historicalYield, setHistoricalYield] = useState<HistoricalYieldResponse | null>(null);
  const [weatherData, setWeatherData] = useState<WeatherResponse | null>(null);
  const [soilData, setSoilData] = useState<SoilResponse | null>(null);
  const [satelliteData, setSatelliteData] = useState<SatelliteResponse | null>(null);

  // Active view tab for detailed analytics (Weather, Soil, Satellite)
  const [activeAnalyticsTab, setActiveAnalyticsTab] = useState<'all' | 'weather' | 'soil' | 'satellite'>('all');
  const [yieldUnitMode, setYieldUnitMode] = useState<'tha' | 'kgha'>('tha');

  // 19 Input Features for Model
  const [features, setFeatures] = useState<ModelFeatures>({
    temp_mean: 29.72,
    temp_max: 45.8,
    total_precipitation: 1107.0,
    total_radiation: 2750.82,
    total_gdd: 3013.1,
    total_water_balance: 413.37,
    heavy_rain_days: 17,
    nitrogen_mean: 0.333385,
    phh2o_mean: 3.462317,
    soc_mean: 3.17203,
    NDVI_mean: 0.324709,
    NDVI_std: 0.144881,
    NDVI_min: 0.145701,
    NDVI_max: 0.442045,
    NDRE_mean: 0.216789,
    EVI_mean: 0.404038,
    EVI_max: 0.575588,
    GNDVI_mean: 0.30,
    NDMI_mean: 0.08,
  });

  // UI accordion/toggle for manual fine-tuning
  const [showAdvancedInputs, setShowAdvancedInputs] = useState<boolean>(false);

  // Prediction State
  const [isPredicting, setIsPredicting] = useState<boolean>(false);
  const [predictedYieldKg, setPredictedYieldKg] = useState<number | null>(3318.66);
  const [predictedYieldTha, setPredictedYieldTha] = useState<number | null>(3.32);

  // Model performance stats (R² = 0.663, MAE = 189.44, RMSE = 279.69)
  const modelStats = {
    model: 'Gradient Boosting Regression',
    r2: 0.663,
    mae: 189.44,
    rmse: 279.69,
    unit: 'kg/ha',
    hyperparams: 'n_est=50, lr=0.05, depth=2, leaf=2',
  };

  // 1. Initial Load: Check backend and fetch districts
  useEffect(() => {
    let isMounted = true;
    const initApp = async () => {
      try {
        const health = await getHealth();
        if (isMounted) {
          if (health.status === 'ok') {
            setBackendStatus('online');
          }
        }
      } catch (err) {
        if (isMounted) {
          setBackendStatus('offline');
          setErrorMessage('Unable to connect to prediction server. Please make sure the backend is running.');
        }
      }

      try {
        const districts = await getDistricts();
        if (isMounted && districts && districts.length > 0) {
          setDistrictsList(districts);
        }
      } catch {
        // Fallback to local DISTRICTS list if backend not yet reached
        if (isMounted) {
          setDistrictsList(DISTRICTS.map((d) => ({ id: d.id, name: d.name, state: d.state })));
        }
      }
    };

    initApp();
    return () => {
      isMounted = false;
    };
  }, []);

  // Debounce reference for live inference
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Core inference runner
  const runInference = useCallback(async (currentFeats: ModelFeatures) => {
    setIsPredicting(true);
    setErrorMessage(null);

    try {
      const result = await predictYield(currentFeats);
      setPredictedYieldKg(result.predicted_yield);
      setPredictedYieldTha(result.predicted_yield_tha);
      setBackendStatus('online');
    } catch (err: any) {
      setErrorMessage(err.message || 'Prediction failed. Please check backend status.');
    } finally {
      setIsPredicting(false);
    }
  }, []);

  // 2. Fetch all real data whenever selected district or year changes
  const loadDistrictData = useCallback(async (district: string, yr: number) => {
    setErrorMessage(null);
    try {
      // Parallel fetch from actual CSV endpoints
      const [yieldRes, weatherRes, soilRes, satRes, featsRes] = await Promise.allSettled([
        getHistoricalYield(district),
        getWeatherData(district),
        getSoilData(district),
        getSatelliteData(district),
        getFeatures(district, yr),
      ]);

      if (yieldRes.status === 'fulfilled') {
        setHistoricalYield(yieldRes.value);
      }
      if (weatherRes.status === 'fulfilled') {
        setWeatherData(weatherRes.value);
      }
      if (soilRes.status === 'fulfilled') {
        setSoilData(soilRes.value);
      }
      if (satRes.status === 'fulfilled') {
        setSatelliteData(satRes.value);
      }

      // Pre-populate features intelligently and trigger immediate inference
      if (featsRes.status === 'fulfilled' && featsRes.value.features) {
        const autoFeats = featsRes.value.features;
        setFeatures((prev) => {
          const merged: ModelFeatures = {
            ...prev,
            ...autoFeats,
            // Guarantee sensible satellite values if CSV has no record for that district
            NDVI_mean: autoFeats.NDVI_mean ?? prev.NDVI_mean,
            NDVI_std: autoFeats.NDVI_std ?? prev.NDVI_std,
            NDVI_min: autoFeats.NDVI_min ?? prev.NDVI_min,
            NDVI_max: autoFeats.NDVI_max ?? prev.NDVI_max,
            NDRE_mean: autoFeats.NDRE_mean ?? prev.NDRE_mean,
            EVI_mean: autoFeats.EVI_mean ?? prev.EVI_mean,
            EVI_max: autoFeats.EVI_max ?? prev.EVI_max,
            GNDVI_mean: autoFeats.GNDVI_mean ?? prev.GNDVI_mean,
            NDMI_mean: autoFeats.NDMI_mean ?? prev.NDMI_mean,
          };
          // Immediately run inference with the loaded district features
          runInference(merged);
          return merged;
        });
      }
    } catch (e: any) {
      console.warn('Could not fully synchronize all district metrics:', e);
    }
  }, [runInference]);

  useEffect(() => {
    loadDistrictData(selectedDistrictName, predictionYear);
  }, [selectedDistrictName, predictionYear, loadDistrictData]);

  // 3. Manual prediction submission
  const handleRunPrediction = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    runInference(features);
  };

  // Compute baseline comparison from real historical yield
  const historicalBaselineTha = historicalYield && historicalYield.data.length > 0
    ? historicalYield.data[historicalYield.data.length - 1].yield_tha
    : 3.43;

  const historicalBaselineKg = historicalYield && historicalYield.data.length > 0
    ? historicalYield.data[historicalYield.data.length - 1].yield
    : 3434.0;

  const deltaTha = predictedYieldTha !== null
    ? +(predictedYieldTha - historicalBaselineTha).toFixed(2)
    : 0;

  const deltaKg = predictedYieldKg !== null
    ? +(predictedYieldKg - historicalBaselineKg).toFixed(1)
    : 0;

  const deltaPercent = historicalBaselineKg > 0 && predictedYieldKg !== null
    ? +(((predictedYieldKg - historicalBaselineKg) / historicalBaselineKg) * 100).toFixed(1)
    : 0;

  const histYieldValues = historicalYield && historicalYield.data.length > 0
    ? historicalYield.data.map((d) => d.yield_tha)
    : [3.26, 3.36, 3.32, 3.57, 3.43];

  const histAvgTha = +(histYieldValues.reduce((a, b) => a + b, 0) / histYieldValues.length).toFixed(2);
  const histMaxTha = +Math.max(...histYieldValues).toFixed(2);
  const histMinTha = +Math.min(...histYieldValues).toFixed(2);

  // Handle single feature input change with live debounced prediction
  const handleFeatureChange = (name: keyof ModelFeatures, val: string) => {
    const num = parseFloat(val);
    const updatedVal = isNaN(num) ? 0 : num;
    setFeatures((prev) => {
      const updated = {
        ...prev,
        [name]: updatedVal,
      };
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = setTimeout(() => {
        runInference(updated);
      }, 150);
      return updated;
    });
  };

  // Canvas Golden Paddy Wind Simulation & Hardware Accelerated Transition
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    interface PaddyStalk {
      x: number;
      baseY: number;
      length: number;
      phase: number;
      width: number;
      grainCount: number;
      droopDirection: number;
    }

    const stalks: PaddyStalk[] = [];
    const numRows = 24;
    for (let r = 0; r < numRows; r++) {
      const rowProg = r / numRows;
      const y = height * 0.32 + Math.pow(rowProg, 1.7) * (height * 0.68 + 120);
      const rowScale = 0.35 + rowProg * 0.75;
      const spacing = 16 * rowScale;
      const count = Math.floor(width / spacing) + 6;

      for (let c = 0; c < count; c++) {
        const x = c * spacing + (r % 2) * (spacing * 0.5) - 30;
        stalks.push({
          x,
          baseY: y,
          length: (58 + Math.random() * 28) * rowScale,
          phase: x * 0.007 + r * 0.35,
          width: 2.0 * rowScale,
          grainCount: Math.floor(Math.random() * 4 + 6),
          droopDirection: Math.random() > 0.4 ? 1 : -1,
        });
      }
    }

    const cropState = {
      progress: 0,
      maturity: 0,
      windStrength: 1,
      cameraElevation: 0,
      uiReveal: 0,
    };

    let tick = 0;

    const render = () => {
      tick++;
      const mat = cropState.maturity;

      const skyGrad = ctx.createLinearGradient(0, 0, 0, height * 0.6);
      const skyColor1 = `rgb(${Math.round(15 + mat * 50)}, ${Math.round(26 - mat * 5)}, ${Math.round(38 - mat * 22)})`;
      const skyColor2 = `rgb(${Math.round(25 + mat * 85)}, ${Math.round(45 + mat * 40)}, ${Math.round(40 - mat * 22)})`;
      skyGrad.addColorStop(0, skyColor1);
      skyGrad.addColorStop(0.5, skyColor2);
      skyGrad.addColorStop(1, `rgba(${Math.round(195 * mat + 20)}, ${Math.round(155 * mat + 60)}, 20, ${0.45 + mat * 0.45})`);

      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      if (mat > 0.08) {
        const sunGrad = ctx.createRadialGradient(
          width * 0.75,
          height * 0.32,
          25,
          width * 0.75,
          height * 0.32,
          320
        );
        sunGrad.addColorStop(0, `rgba(254, 240, 138, ${mat * 0.85})`);
        sunGrad.addColorStop(0.35, `rgba(245, 158, 11, ${mat * 0.45})`);
        sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, width, height * 0.6);
      }

      const fieldGrad = ctx.createLinearGradient(0, height * 0.32, 0, height);
      if (mat > 0.5) {
        fieldGrad.addColorStop(0, '#583c0f');
        fieldGrad.addColorStop(0.35, '#784e12');
        fieldGrad.addColorStop(0.75, '#926017');
        fieldGrad.addColorStop(1, '#3b2505');
      } else {
        fieldGrad.addColorStop(0, '#14532d');
        fieldGrad.addColorStop(0.35, '#166534');
        fieldGrad.addColorStop(1, '#0f3d1f');
      }
      ctx.fillStyle = fieldGrad;
      ctx.fillRect(0, height * 0.32, width, height * 0.68);

      const windSpeed = 0.048;
      const windWaveFreq = 0.0055;

      for (let s of stalks) {
        const wave = Math.sin(s.x * windWaveFreq - tick * windSpeed + s.phase);
        const gust = Math.cos(s.x * 0.0028 - tick * 0.022) * 0.5 + 0.5;
        const swayAngle = (wave * 0.32 + gust * 0.18) * cropState.windStrength;

        const startX = s.x;
        const startY = s.baseY + cropState.cameraElevation * 45;

        const tipX = startX + Math.sin(swayAngle) * s.length;
        const tipY = startY - Math.cos(swayAngle) * s.length;

        const cpX = startX + Math.sin(swayAngle * 0.6) * (s.length * 0.5);
        const cpY = startY - Math.cos(swayAngle * 0.6) * (s.length * 0.5);

        const rVal = Math.round(34 + mat * 205);
        const gVal = Math.round(197 - mat * 42);
        const bVal = Math.round(94 - mat * 82);

        ctx.strokeStyle = `rgb(${rVal}, ${gVal}, ${bVal})`;
        ctx.lineWidth = s.width;
        ctx.lineCap = 'round';

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
        ctx.stroke();

        if (mat > 0.15) {
          const panicleMat = (mat - 0.15) / 0.85;
          ctx.save();
          ctx.translate(tipX, tipY);

          const droopAngle = swayAngle + 0.52 * panicleMat * s.droopDirection;
          ctx.rotate(droopAngle);

          const panLen = s.length * 0.48 * panicleMat;
          ctx.strokeStyle = `rgb(${Math.round(234 + panicleMat * 20)}, ${Math.round(179 - panicleMat * 25)}, 8)`;
          ctx.lineWidth = s.width * 1.7;

          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(8 * s.droopDirection, panLen * 0.5, 4 * s.droopDirection, panLen);
          ctx.stroke();

          ctx.fillStyle = '#fef08a';
          for (let g = 1; g <= s.grainCount; g++) {
            const gy = (panLen / (s.grainCount + 1)) * g;
            const gx = (g % 2 === 0 ? 3.5 : -3.5) * (1 + panicleMat);
            ctx.beginPath();
            ctx.ellipse(gx, gy, 2.6 * s.width, 1.3 * s.width, Math.PI * 0.25, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }

      if (mat > 0.25) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.45)';
        for (let i = 0; i < 45; i++) {
          const mx = (Math.sin(tick * 0.02 + i) * width * 0.5 + width * 0.5 + i * 28) % width;
          const my = height * 0.28 + ((i * 35 + tick * 0.65) % (height * 0.65));
          ctx.beginPath();
          ctx.arc(mx, my, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (cropState.uiReveal > 0.05) {
        const uiDarkness = cropState.uiReveal * 0.88;
        ctx.fillStyle = `rgba(5, 7, 10, ${uiDarkness})`;
        ctx.fillRect(0, 0, width, height);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    const st = ScrollTrigger.create({
      trigger: containerRef.current,
      start: 'top top',
      end: '+=240%',
      pin: true,
      scrub: 1.0,
      onUpdate: (self) => {
        const p = self.progress;
        cropState.progress = p;
        if (onProgress) onProgress(p);

        if (p < 0.38) {
          cropState.maturity = p / 0.38;
          cropState.windStrength = 1 + (p / 0.38) * 0.65;
          cropState.cameraElevation = 0;
          cropState.uiReveal = 0;
        } else if (p < 0.58) {
          const sub = (p - 0.38) / 0.2;
          cropState.maturity = 1;
          cropState.windStrength = 1.65;
          cropState.cameraElevation = sub * 0.85;
          cropState.uiReveal = sub * 0.35;
        } else {
          const sub = (p - 0.58) / 0.42;
          cropState.maturity = 1;
          cropState.windStrength = 1.65 - sub * 0.5;
          cropState.cameraElevation = 0.85 + sub * 0.6;
          cropState.uiReveal = 0.35 + sub * 0.65;
        }

        if (appUIRef.current) {
          if (p < 0.42) {
            appUIRef.current.style.opacity = '0';
            appUIRef.current.style.pointerEvents = 'none';
            appUIRef.current.style.transform = 'translate3d(0, 50px, 0)';
          } else {
            const uiProg = Math.min(1, (p - 0.42) / 0.32);
            appUIRef.current.style.opacity = uiProg.toString();
            appUIRef.current.style.pointerEvents = uiProg > 0.6 ? 'auto' : 'none';
            appUIRef.current.style.transform = `translate3d(0, ${Math.round((1 - uiProg) * 40)}px, 0)`;
          }
        }
      },
    });

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      st.kill();
    };
  }, [onProgress]);

  // Handle District dropdown change
  const handleDistrictSelect = (name: string) => {
    setSelectedDistrictName(name);
  };

  return (
    <section
      ref={containerRef}
      className="relative w-full min-h-screen overflow-hidden bg-[#05070a] select-none"
    >
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block will-change-transform" />

      {/* Main UI Container */}
      <div
        ref={appUIRef}
        className="relative z-20 w-full min-h-screen flex flex-col justify-start text-slate-100 opacity-0 transition-opacity duration-200 pointer-events-none pb-24 will-change-transform overflow-y-auto"
      >
        {/* ========================================== */}
        {/* 1. TOP NAVIGATION HEADER */}
        {/* ========================================== */}
        <header className="sticky top-0 w-full z-40 glass-panel border-b border-white/10 px-6 py-4 flex items-center justify-between shadow-2xl backdrop-blur-xl">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-emerald-500 to-cyan-400 p-[1.5px] shadow-lg shadow-amber-500/20">
              <div className="w-full h-full bg-[#080d1a] rounded-[10px] flex items-center justify-center">
                <Sprout className="w-5 h-5 text-amber-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-bold tracking-wider font-['Space_Grotesk'] text-white">
                  CROPCAST
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-medium bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                  ML PREDICTION ENGINE
                </span>
              </div>
              <p className="text-[10px] text-slate-400 tracking-wider font-mono">
                SATELLITE YIELD INTELLIGENCE
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 bg-slate-900/80 p-1.5 rounded-full border border-white/10 text-xs font-medium">
            <button
              onClick={() => onNavigateSection?.(0)}
              className="px-4 py-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5 cursor-pointer"
            >
              <span>Home</span>
            </button>
            <button
              onClick={() => {
                setActiveAnalyticsTab('satellite');
                onNavigateSection?.(1);
              }}
              className="px-4 py-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5 cursor-pointer"
            >
              <SatelliteIcon className="w-3.5 h-3.5 text-cyan-400" />
              <span>Satellite</span>
            </button>
            <button
              onClick={() => {
                setActiveAnalyticsTab('weather');
                onNavigateSection?.(2);
              }}
              className="px-4 py-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5 cursor-pointer"
            >
              <CloudRain className="w-3.5 h-3.5 text-blue-400" />
              <span>Weather</span>
            </button>
            <button
              onClick={() => {
                setActiveAnalyticsTab('soil');
                onNavigateSection?.(3);
              }}
              className="px-4 py-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              <span>Soil</span>
            </button>
            <button
              onClick={() => onNavigateSection?.(4)}
              className="px-4 py-1.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Prediction</span>
            </button>
          </nav>

          {/* Real Backend Status Indicator (Replaces Fake Sentinel-2 Status) */}
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-lg border ${
                backendStatus === 'online'
                  ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30'
                  : backendStatus === 'checking'
                  ? 'bg-amber-950/40 text-amber-300 border-amber-500/30'
                  : 'bg-red-950/40 text-red-300 border-red-500/30'
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  backendStatus === 'online'
                    ? 'bg-emerald-400 animate-pulse'
                    : backendStatus === 'checking'
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-red-400'
                }`}
              />
              <span>
                {backendStatus === 'online'
                  ? 'MODEL: GRADIENT BOOSTING (ONLINE)'
                  : backendStatus === 'checking'
                  ? 'CONNECTING TO FASTAPI...'
                  : 'BACKEND: OFFLINE (PORT 8000)'}
              </span>
            </div>
          </div>
        </header>

        {/* Global Error Banner if Backend is Unreachable */}
        {errorMessage && (
          <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4">
            <div className="bg-red-950/70 border border-red-500/40 text-red-200 text-xs font-mono p-3 rounded-xl flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 2. MAIN PREDICTION WORKSPACE */}
        {/* ========================================== */}
        <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6 space-y-8">
          {/* Header Banner & District Selector */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <div className="flex items-center gap-2 text-amber-400 text-xs font-mono tracking-widest uppercase mb-1">
                <Cpu className="w-4 h-4" />
                <span>GRADIENT BOOSTING REGRESSION (19 FEATURE ARCHITECTURE)</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight font-['Space_Grotesk'] text-white">
                Crop Yield Prediction Platform
              </h1>
              <p className="text-slate-400 text-sm mt-1 max-w-2xl">
                Multi-spectral orbital observations, hydro-meteorology, and soil dynamics synthesized by a trained Gradient Boosting Regressor.
              </p>
            </div>

            {/* Target District + Prediction Year Pickers */}
            <div className="flex flex-wrap items-center gap-3 bg-slate-900/90 border border-white/10 rounded-xl p-2.5 px-3 shadow-lg">
              {/* District Picker */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-400">District:</span>
                <div className="relative">
                  <select
                    value={selectedDistrictName}
                    onChange={(e) => handleDistrictSelect(e.target.value)}
                    className="appearance-none bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-semibold py-1.5 pl-3 pr-8 rounded-lg border border-amber-500/30 focus:outline-none focus:ring-1 focus:ring-amber-400 cursor-pointer"
                  >
                    {districtsList.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-amber-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Prediction Season Picker */}
              <div className="flex items-center gap-2 border-l border-white/10 pl-3">
                <span className="text-xs font-mono text-slate-400">Target Season:</span>
                <div className="relative">
                  <select
                    value={predictionYear}
                    onChange={(e) => setPredictionYear(parseInt(e.target.value, 10))}
                    className="appearance-none bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold py-1.5 pl-3 pr-8 rounded-lg border border-cyan-500/30 focus:outline-none focus:ring-1 focus:ring-cyan-400 cursor-pointer font-mono"
                  >
                    <option value={2026}>Upcoming Harvest (Prediction)</option>
                    <option value={2025}>Prior Season (Validation)</option>
                    <option value={2024}>Historical Baseline</option>
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-cyan-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>
          </div>

          {/* ========================================== */}
          {/* 3. CORE TWO-COLUMN PREDICTION LAYOUT */}
          {/* ========================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: 19 Features Input Panels (5 Cols) */}
            <div className="lg:col-span-5 space-y-6">
              <form onSubmit={handleRunPrediction} className="space-y-6">
                {/* Card 1: Target Crop & Location */}
                <div className="glass-card rounded-2xl p-5 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                      <Sprout className="w-4 h-4" />
                      <span>Target Crop & Location</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400">
                      {historicalYield?.state || 'Uttar Pradesh'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <label className="block text-xs text-slate-300 font-medium mb-1">
                        Cultivar / Crop Variety
                      </label>
                      <input
                        type="text"
                        value={cropType}
                        onChange={(e) => setCropType(e.target.value)}
                        className="w-full bg-slate-900/80 border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-400 font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 2: Weather & Atmospheric Data (Inputs 0-6) */}
                <div className="glass-card rounded-2xl p-5 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
                      <CloudRain className="w-4 h-4" />
                      <span>Weather & Atmospheric Data (7 Parameters)</span>
                    </div>
                    <span className="text-[10px] font-mono bg-blue-950/60 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20">
                      ERA5 SYNTHESIS
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <Sun className="w-3 h-3 text-amber-400" />
                        Mean Temp (°C)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={features.temp_mean}
                        onChange={(e) => handleFeatureChange('temp_mean', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <Sun className="w-3 h-3 text-orange-400" />
                        Max Temp (°C)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={features.temp_max}
                        onChange={(e) => handleFeatureChange('temp_max', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-blue-400" />
                        Precipitation (mm)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={features.total_precipitation}
                        onChange={(e) => handleFeatureChange('total_precipitation', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono">
                        Solar Radiation
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={features.total_radiation}
                        onChange={(e) => handleFeatureChange('total_radiation', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono">
                        Total GDD (°C·day)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={features.total_gdd}
                        onChange={(e) => handleFeatureChange('total_gdd', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono">
                        Water Balance (mm)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={features.total_water_balance}
                        onChange={(e) => handleFeatureChange('total_water_balance', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>

                    <div className="col-span-2 space-y-1">
                      <label className="text-[11px] text-slate-400 font-mono">
                        Heavy Rain Days (days)
                      </label>
                      <input
                        type="number"
                        step="1"
                        value={features.heavy_rain_days}
                        onChange={(e) => handleFeatureChange('heavy_rain_days', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100 focus:border-blue-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 3: Soil Health Parameters (Inputs 7-9) */}
                <div className="glass-card rounded-2xl p-5 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                      <Layers className="w-4 h-4" />
                      <span>Soil Health Data (3 Parameters)</span>
                    </div>
                    <span className="text-[10px] font-mono bg-amber-950/60 text-amber-300 px-2 py-0.5 rounded border border-amber-500/20">
                      SOIL GRIDS / LAB
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-mono">Nitrogen (mean)</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={features.nitrogen_mean}
                        onChange={(e) => handleFeatureChange('nitrogen_mean', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-slate-100 focus:border-amber-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-mono">Soil pH (H₂O)</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={features.phh2o_mean}
                        onChange={(e) => handleFeatureChange('phh2o_mean', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-slate-100 focus:border-amber-400"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] text-slate-400 font-mono">SOC (mean %)</label>
                      <input
                        type="number"
                        step="0.000001"
                        value={features.soc_mean}
                        onChange={(e) => handleFeatureChange('soc_mean', e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono text-slate-100 focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 4: Satellite Vegetation Data (Inputs 10-18) */}
                <div className="glass-card rounded-2xl p-5 space-y-4 border border-white/10">
                  <div className="flex items-center justify-between border-b border-white/5 pb-3">
                    <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
                      <SatelliteIcon className="w-4 h-4" />
                      <span>Satellite Vegetation Data (9 Parameters)</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedInputs(!showAdvancedInputs)}
                      className="text-[10px] font-mono text-cyan-300 hover:text-cyan-200 flex items-center gap-1 cursor-pointer"
                    >
                      <Sliders className="w-3 h-3" />
                      <span>{showAdvancedInputs ? 'Collapse' : 'Expand All 9'}</span>
                    </button>
                  </div>

                  {/* Primary 3 Spectral Indices */}
                  <div className="space-y-3">
                    {/* NDVI Mean */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-300">NDVI Mean (Canopy Vigour)</span>
                        <span className="text-cyan-300 font-bold">{features.NDVI_mean.toFixed(4)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.10"
                        max="0.90"
                        step="0.001"
                        value={features.NDVI_mean}
                        onChange={(e) => handleFeatureChange('NDVI_mean', e.target.value)}
                        className="w-full accent-cyan-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                      />
                    </div>

                    {/* EVI Mean */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-300">EVI Mean (Enhanced Veg)</span>
                        <span className="text-emerald-300 font-bold">{features.EVI_mean.toFixed(4)}</span>
                      </div>
                      <input
                        type="range"
                        min="0.10"
                        max="0.80"
                        step="0.001"
                        value={features.EVI_mean}
                        onChange={(e) => handleFeatureChange('EVI_mean', e.target.value)}
                        className="w-full accent-emerald-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                      />
                    </div>

                    {/* NDMI Mean */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-mono">
                        <span className="text-slate-300">NDMI Mean (Moisture Index)</span>
                        <span className="text-blue-300 font-bold">{features.NDMI_mean.toFixed(4)}</span>
                      </div>
                      <input
                        type="range"
                        min="-0.20"
                        max="0.60"
                        step="0.001"
                        value={features.NDMI_mean}
                        onChange={(e) => handleFeatureChange('NDMI_mean', e.target.value)}
                        className="w-full accent-blue-400 cursor-pointer h-1.5 bg-slate-800 rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Expandable Additional 6 Satellite Parameters */}
                  {showAdvancedInputs && (
                    <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/5 text-xs font-mono">
                      <div>
                        <label className="text-[10px] text-slate-400">NDVI Std</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={features.NDVI_std}
                          onChange={(e) => handleFeatureChange('NDVI_std', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">NDVI Min</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={features.NDVI_min}
                          onChange={(e) => handleFeatureChange('NDVI_min', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">NDVI Max</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={features.NDVI_max}
                          onChange={(e) => handleFeatureChange('NDVI_max', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">NDRE Mean</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={features.NDRE_mean}
                          onChange={(e) => handleFeatureChange('NDRE_mean', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">EVI Max</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={features.EVI_max}
                          onChange={(e) => handleFeatureChange('EVI_max', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-slate-400">GNDVI Mean</label>
                        <input
                          type="number"
                          step="0.0001"
                          value={features.GNDVI_mean}
                          onChange={(e) => handleFeatureChange('GNDVI_mean', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-700 rounded p-1 text-slate-100"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Predict Button */}
                <button
                  type="submit"
                  disabled={isPredicting}
                  className="w-full py-4 rounded-xl font-bold tracking-wider font-['Space_Grotesk'] text-slate-950 bg-gradient-to-r from-amber-400 via-amber-300 to-emerald-400 hover:from-amber-300 hover:to-emerald-300 shadow-xl shadow-amber-500/20 flex items-center justify-center gap-2 transition transform active:scale-[0.98] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isPredicting ? (
                    <>
                      <RefreshCw className="w-5 h-5 animate-spin" />
                      <span>RUNNING YIELD PREDICTION...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>RUN AI YIELD PREDICTION</span>
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* RIGHT COLUMN: Results & High-Precision Visualizations (7 Cols) */}
            <div className="lg:col-span-7 space-y-6">
              {/* 1. Large Real Prediction Card */}
              <div className="glass-card rounded-2xl p-6 border-2 border-amber-500/40 relative overflow-hidden glow-gold">
                <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
                <div className="absolute -left-12 -bottom-12 w-48 h-48 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <div>
                    <span className="text-xs font-mono uppercase tracking-widest text-amber-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      PREDICTED CROP YIELD (MODEL PREDICTION)
                    </span>
                    <h2 className="text-xl font-bold font-['Space_Grotesk'] text-white mt-0.5">
                      {selectedDistrictName}, {historicalYield?.state || 'Uttar Pradesh'}
                    </h2>
                  </div>

                  {/* Real Model Badge & Dynamic Calculation Status */}
                  <div className="flex items-center gap-2">
                    {isPredicting ? (
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-medium bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1.5 animate-pulse">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-400" />
                        <span>Recomputing ML Model...</span>
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-mono font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Model R²: {modelStats.r2}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Big Metric Display (t/ha and kg/ha) */}
                <div className="py-6 flex flex-col sm:flex-row sm:items-baseline justify-between gap-4">
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="text-6xl sm:text-7xl font-extrabold font-['Space_Grotesk'] tracking-tight text-white text-glow-gold">
                        {predictedYieldTha !== null ? predictedYieldTha.toFixed(2) : '—'}
                      </span>
                      <span className="text-xl font-mono text-amber-300/90 font-semibold">
                        t/ha
                      </span>
                    </div>
                    <p className="text-xs font-mono text-slate-300 mt-1">
                      {predictedYieldKg !== null ? `${predictedYieldKg.toLocaleString()} kg/ha` : '—'}
                      {' '}(Metric Conversion: 1 tonne/ha = 1,000 kg/ha)
                    </p>
                  </div>

                  {/* Comparison vs Actual CSV Historical Baseline */}
                  <div className="bg-slate-900/90 border border-white/10 rounded-xl p-3.5 space-y-1">
                    <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block">
                      Delta vs Historical Baseline
                    </span>
                    <div className="flex items-center gap-2">
                      <TrendingUp className={`w-5 h-5 ${deltaKg >= 0 ? 'text-emerald-400' : 'text-amber-400'}`} />
                      <span className={`text-xl font-bold font-mono ${deltaKg >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {deltaKg >= 0 ? `+${deltaTha}` : deltaTha} t/ha ({deltaKg >= 0 ? `+${deltaPercent}` : deltaPercent}%)
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500">
                      Actual CSV 2024 Baseline: {historicalBaselineTha.toFixed(2)} t/ha ({historicalBaselineKg.toLocaleString()} kg/ha)
                    </span>
                  </div>
                </div>

                {/* Model Performance Section */}
                <div className="pt-4 border-t border-white/10">
                  <div className="bg-black/30 rounded-xl p-3.5 border border-white/5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-amber-400 font-semibold flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5" />
                        Model Performance & Specifications
                      </span>
                      <span className="text-slate-400 text-[10px]">{modelStats.model}</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                      <div className="bg-white/5 p-2 rounded">
                        <span className="text-[10px] text-slate-400 block">Validation R²</span>
                        <span className="text-sm font-bold text-emerald-400">{modelStats.r2}</span>
                      </div>
                      <div className="bg-white/5 p-2 rounded">
                        <span className="text-[10px] text-slate-400 block">Validation MAE</span>
                        <span className="text-sm font-bold text-cyan-300">{modelStats.mae} kg/ha</span>
                      </div>
                      <div className="bg-white/5 p-2 rounded">
                        <span className="text-[10px] text-slate-400 block">Validation RMSE</span>
                        <span className="text-sm font-bold text-amber-300">{modelStats.rmse} kg/ha</span>
                      </div>
                      <div className="bg-white/5 p-2 rounded">
                        <span className="text-[10px] text-slate-400 block">Features Order</span>
                        <span className="text-sm font-bold text-white">19 strictly typed</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Real Historical vs Predicted Yield Trajectory Chart */}
              <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2 text-white font-semibold text-sm">
                    <BarChart3 className="w-4 h-4 text-amber-400" />
                    <span>Historical vs Predicted Yield Trajectory</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400">Unit:</span>
                    <button
                      type="button"
                      onClick={() => setYieldUnitMode('tha')}
                      className={`px-2.5 py-0.5 rounded text-xs font-mono transition cursor-pointer ${
                        yieldUnitMode === 'tha'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      t/ha
                    </button>
                    <button
                      type="button"
                      onClick={() => setYieldUnitMode('kgha')}
                      className={`px-2.5 py-0.5 rounded text-xs font-mono transition cursor-pointer ${
                        yieldUnitMode === 'kgha'
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      kg/ha
                    </button>
                  </div>
                </div>

                {/* Render the composed Bar & Line Chart with real CSV history & prediction */}
                <YieldTrajectoryChart
                  historicalData={historicalYield?.data || []}
                  predictionYear={predictionYear}
                  predictedYieldKg={predictedYieldKg}
                  predictedYieldTha={predictedYieldTha}
                  unitMode={yieldUnitMode}
                />
              </div>

              {/* 3. Key Contributing Drivers & Historical Benchmarks (Fills right column gap and balances layout) */}
              <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-3">
                  <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                    <Sliders className="w-4 h-4" />
                    <span>Key Contributing Factors (Order-Wise Impact)</span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 bg-white/5 px-2 py-0.5 rounded border border-white/10">
                    FEATURE IMPORTANCE
                  </span>
                </div>

                {/* Contributing Factors Relative Weight Bars */}
                <div className="space-y-2.5">
                  <div>
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-400" />
                        Soil pH (<code className="text-amber-300 text-[11px]">phh2o_mean</code>)
                      </span>
                      <span className="font-bold text-amber-400 font-mono">68.4% (Primary Split)</span>
                    </div>
                    <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-amber-500 to-amber-300 h-full rounded-full" style={{ width: '68.4%' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-cyan-400" />
                        Heavy Rain Days (<code className="text-cyan-300 text-[11px]">heavy_rain_days</code>)
                      </span>
                      <span className="font-bold text-cyan-400 font-mono">23.8% (Rain Stress)</span>
                    </div>
                    <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-cyan-500 to-cyan-300 h-full rounded-full" style={{ width: '23.8%' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-orange-400" />
                        Peak Temperature (<code className="text-orange-300 text-[11px]">temp_max</code>)
                      </span>
                      <span className="font-bold text-orange-400 font-mono">1.8%</span>
                    </div>
                    <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-orange-500 to-orange-300 h-full rounded-full" style={{ width: '12%' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-blue-400" />
                        Mean Temperature & Precipitation
                      </span>
                      <span className="font-bold text-blue-400 font-mono">1.9%</span>
                    </div>
                    <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-blue-500 to-blue-300 h-full rounded-full" style={{ width: '13%' }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        Soil Carbon & Satellite Canopy (EVI/NDVI)
                      </span>
                      <span className="font-bold text-emerald-400 font-mono">4.1%</span>
                    </div>
                    <div className="w-full bg-slate-800/80 h-2 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-emerald-500 to-emerald-300 h-full rounded-full" style={{ width: '20%' }} />
                    </div>
                  </div>
                </div>

                {/* 5-Year Empirical Yield Benchmarks */}
                <div className="pt-3 border-t border-white/5 grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="text-[10px] font-mono text-slate-400 block">5-Yr Average</span>
                    <span className="text-sm font-bold font-mono text-cyan-300 mt-0.5 block">{histAvgTha} t/ha</span>
                  </div>
                  <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="text-[10px] font-mono text-slate-400 block">Peak Record</span>
                    <span className="text-sm font-bold font-mono text-emerald-400 mt-0.5 block">{histMaxTha} t/ha</span>
                  </div>
                  <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                    <span className="text-[10px] font-mono text-slate-400 block">Lowest Record</span>
                    <span className="text-sm font-bold font-mono text-amber-400 mt-0.5 block">{histMinTha} t/ha</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* 4. MULTI-MODAL DATASET ANALYTICS (Centered & Full Width) */}
          {/* ======================================================== */}
          <div className="w-full space-y-8 pt-8 border-t border-white/10">
            {/* Header with Centered View Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold font-['Space_Grotesk'] text-white">
                  Multi-Modal Dataset Analytics
                </h3>
                <p className="text-slate-400 text-xs font-mono mt-0.5">
                  Historical empirical records for {selectedDistrictName} (Weather, Soil, Satellite)
                </p>
              </div>

              {/* Multi-Modal Navigation Tabs */}
              <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-white/10 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setActiveAnalyticsTab('all')}
                  className={`px-3 py-1.5 rounded-lg transition cursor-pointer ${
                    activeAnalyticsTab === 'all'
                      ? 'bg-white/15 text-white font-bold shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All Panels
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAnalyticsTab('weather')}
                  className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                    activeAnalyticsTab === 'weather'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-blue-300'
                  }`}
                >
                  <CloudRain className="w-3.5 h-3.5 text-blue-400" />
                  <span>Weather</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAnalyticsTab('soil')}
                  className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                    activeAnalyticsTab === 'soil'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-amber-300'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-amber-400" />
                  <span>Soil</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAnalyticsTab('satellite')}
                  className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                    activeAnalyticsTab === 'satellite'
                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-bold shadow-sm'
                      : 'text-slate-400 hover:text-cyan-300'
                  }`}
                >
                  <SatelliteIcon className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Satellite</span>
                </button>
              </div>
            </div>

            {/* Weather Analytics */}
            {(activeAnalyticsTab === 'all' || activeAnalyticsTab === 'weather') && (
              <WeatherAnalyticsCharts
                yearlyData={weatherData?.yearly || []}
                districtName={selectedDistrictName}
              />
            )}

            {/* Soil Health Analytics */}
            {(activeAnalyticsTab === 'all' || activeAnalyticsTab === 'soil') && (
              <SoilAnalyticsChart
                soilData={soilData}
                districtName={selectedDistrictName}
              />
            )}

            {/* Satellite Vegetation Analytics */}
            {(activeAnalyticsTab === 'all' || activeAnalyticsTab === 'satellite') && (
              <SatelliteAnalyticsChart
                satelliteData={satelliteData}
                districtName={selectedDistrictName}
              />
            )}
          </div>
        </main>
      </div>
    </section>
  );
};
