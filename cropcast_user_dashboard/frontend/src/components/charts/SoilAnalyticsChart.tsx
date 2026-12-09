import React from 'react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import { Layers, TestTube2 } from 'lucide-react';
import type { SoilResponse } from '../../services/api';

interface SoilAnalyticsChartProps {
  soilData: SoilResponse | null;
  districtName: string;
}

export const SoilAnalyticsChart: React.FC<SoilAnalyticsChartProps> = ({
  soilData,
  districtName,
}) => {
  if (!soilData || !soilData.has_data) {
    return (
      <div className="glass-card rounded-2xl p-6 border border-white/10 text-center text-slate-400 font-mono text-sm">
        No soil laboratory records available for {districtName} in dataset.
      </div>
    );
  }

  const radarData = [
    { property: 'Nitrogen (g/kg)', value: +(soilData.nitrogen_mean ?? 0).toFixed(2), fullMark: 1.0 },
    { property: 'SOC (%)', value: +(soilData.soc_mean ?? 0).toFixed(2), fullMark: 5.0 },
    { property: 'Clay (%)', value: +(soilData.clay_mean ?? 0).toFixed(2), fullMark: 30.0 },
    { property: 'Sand (%)', value: +(soilData.sand_mean ?? 0).toFixed(2), fullMark: 30.0 },
    { property: 'Silt (%)', value: +(soilData.silt_mean ?? 0).toFixed(2), fullMark: 35.0 },
    { property: 'CEC (cmol/kg)', value: +(soilData.cec_mean ?? 0).toFixed(2), fullMark: 25.0 },
  ];

  const pH = soilData.phh2o_mean ?? 0;
  // Soil pH category
  let phCategory = 'Neutral';
  let phColor = 'text-emerald-400';
  if (pH < 4.5) {
    phCategory = 'Extremely Acidic';
    phColor = 'text-amber-400';
  } else if (pH < 5.5) {
    phCategory = 'Strongly Acidic';
    phColor = 'text-yellow-400';
  } else if (pH < 6.5) {
    phCategory = 'Moderately Acidic';
    phColor = 'text-lime-400';
  } else if (pH <= 7.5) {
    phCategory = 'Neutral / Optimal';
    phColor = 'text-emerald-400';
  } else {
    phCategory = 'Alkaline';
    phColor = 'text-cyan-400';
  }

  const CustomRadarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-slate-900/95 border border-white/20 p-2.5 rounded-xl shadow-xl backdrop-blur-md">
          <p className="text-xs font-mono font-bold text-amber-300">{data.property}</p>
          <p className="text-sm font-mono font-bold text-white mt-1">
            Mean Value: {data.value}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
          <Layers className="w-4 h-4" />
          <span>Soil Health & Rhizosphere Profile — {districtName}</span>
        </div>
        <span className="text-[10px] font-mono bg-amber-950/60 text-amber-300 px-2 py-0.5 rounded border border-amber-500/20">
          SOIL GRIDS / ICAR SYNTHESIS
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Radar Chart */}
        <div className="lg:col-span-7 glass-card rounded-2xl p-4 border border-white/10 flex flex-col items-center">
          <span className="text-xs font-mono text-slate-300 self-start mb-1">
            Physical Texture & Fertility Profile (Radar)
          </span>
          <div className="w-full h-64 sm:h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis
                  dataKey="property"
                  tick={{ fill: '#cbd5e1', fontSize: 10, fontFamily: 'monospace' }}
                />
                <PolarRadiusAxis
                  angle={30}
                  stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 9 }}
                />
                <Radar
                  name="Soil Parameters"
                  dataKey="value"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.4}
                />
                <Tooltip content={<CustomRadarTooltip />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Explicit Values Table & pH Gauge */}
        <div className="lg:col-span-5 space-y-4">
          {/* pH Indicator Card */}
          <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 flex items-center gap-1.5">
                <TestTube2 className="w-3.5 h-3.5 text-cyan-400" />
                Rhizosphere pH (in H₂O)
              </span>
              <span className={`text-xs font-mono font-bold ${phColor}`}>
                {phCategory}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {pH.toFixed(2)}
              </span>
              <span className="text-xs font-mono text-slate-400">pH scale (1-14)</span>
            </div>
            {/* Visual range track */}
            <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden relative">
              <div
                className="h-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 rounded-full"
                style={{ width: `${Math.min(100, Math.max(0, (pH / 14) * 100))}%` }}
              />
            </div>
          </div>

          {/* Properties Table */}
          <div className="glass-card rounded-2xl p-4 border border-white/10 space-y-2.5">
            <span className="text-xs font-mono text-amber-400 font-semibold block border-b border-white/5 pb-2">
              Measured Soil Properties (CSV Source)
            </span>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between py-1 border-b border-white/5 text-slate-300">
                <span className="text-slate-400">Nitrogen Mean (nitrogen_mean)</span>
                <span className="font-bold text-white">{(soilData.nitrogen_mean ?? 0).toFixed(4)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5 text-slate-300">
                <span className="text-slate-400">Soil Organic Carbon (soc_mean)</span>
                <span className="font-bold text-white">{(soilData.soc_mean ?? 0).toFixed(2)} %</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5 text-slate-300">
                <span className="text-slate-400">Clay Fraction (clay_mean)</span>
                <span className="font-bold text-white">{(soilData.clay_mean ?? 0).toFixed(2)} %</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5 text-slate-300">
                <span className="text-slate-400">Sand Fraction (sand_mean)</span>
                <span className="font-bold text-white">{(soilData.sand_mean ?? 0).toFixed(2)} %</span>
              </div>
              <div className="flex justify-between py-1 border-b border-white/5 text-slate-300">
                <span className="text-slate-400">Silt Fraction (silt_mean)</span>
                <span className="font-bold text-white">{(soilData.silt_mean ?? 0).toFixed(2)} %</span>
              </div>
              <div className="flex justify-between py-1 text-slate-300">
                <span className="text-slate-400">Cation Exchange Cap. (cec_mean)</span>
                <span className="font-bold text-white">{(soilData.cec_mean ?? 0).toFixed(2)} cmol/kg</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
