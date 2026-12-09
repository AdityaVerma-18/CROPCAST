import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { Satellite, TrendingUp, Info } from 'lucide-react';
import type { SatelliteResponse } from '../../services/api';

interface SatelliteAnalyticsChartProps {
  satelliteData: SatelliteResponse | null;
  districtName: string;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 border border-white/20 p-2.5 rounded-xl shadow-xl backdrop-blur-md">
        <p className="text-[11px] font-mono text-slate-400 font-bold mb-1">
          Observation: <span className="text-white">{label}</span>
        </p>
        {payload.map((entry: any, index: number) => (
          <div key={`sat-${index}`} className="flex items-center gap-2 text-xs font-mono">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.stroke || entry.color }}
            />
            <span className="text-slate-300">{entry.name}:</span>
            <span className="font-bold text-white">
              {typeof entry.value === 'number' ? entry.value.toFixed(4) : entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const SatelliteAnalyticsChart: React.FC<SatelliteAnalyticsChartProps> = ({
  satelliteData,
  districtName,
}) => {
  if (!satelliteData || !satelliteData.has_data || !satelliteData.yearly || satelliteData.yearly.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 border border-white/10 space-y-3">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
          <Satellite className="w-4 h-4" />
          <span>Satellite Multi-Spectral Analytics — {districtName}</span>
        </div>
        <div className="p-4 bg-slate-900/60 rounded-xl border border-white/5 text-slate-400 text-xs font-mono flex items-start gap-3">
          <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-slate-300">
              No satellite multi-spectral observations are present in <code className="text-amber-300">satellite_main.csv</code> for {districtName}.
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              In accordance with project data integrity rules, synthetic satellite values are NOT generated. Spectral values for yield prediction can be supplied via baseline or custom input.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Latest year spectral values
  const latest = satelliteData.yearly[satelliteData.yearly.length - 1];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 text-cyan-400 font-semibold text-sm">
          <Satellite className="w-4 h-4" />
          <span>Orbital Multi-Spectral Analytics — {districtName}</span>
        </div>
        <span className="text-[10px] font-mono bg-cyan-950/60 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/20">
          SENTINEL-2 / SATELLITE_MAIN.CSV
        </span>
      </div>

      {/* KPI Cards for Real Measured Values */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="glass-card rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono text-slate-400 block">Measured NDVI Mean</span>
          <span className="text-xl font-bold font-mono text-cyan-300 mt-1 block">
            {latest.NDVI_mean.toFixed(4)}
          </span>
          <span className="text-[9px] font-mono text-slate-500">Year {latest.year} mean</span>
        </div>

        <div className="glass-card rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono text-slate-400 block">Measured EVI Mean</span>
          <span className="text-xl font-bold font-mono text-emerald-300 mt-1 block">
            {latest.EVI_mean.toFixed(4)}
          </span>
          <span className="text-[9px] font-mono text-slate-500">Enhanced Veg. Index</span>
        </div>

        <div className="glass-card rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono text-slate-400 block">Measured NDMI Mean</span>
          <span className="text-xl font-bold font-mono text-blue-300 mt-1 block">
            {latest.NDMI_mean.toFixed(4)}
          </span>
          <span className="text-[9px] font-mono text-slate-500">Normalized Moisture</span>
        </div>

        <div className="glass-card rounded-xl p-3.5 border border-white/10">
          <span className="text-[10px] font-mono text-slate-400 block">Measured NDRE Mean</span>
          <span className="text-xl font-bold font-mono text-amber-300 mt-1 block">
            {latest.NDRE_mean.toFixed(4)}
          </span>
          <span className="text-[9px] font-mono text-slate-500">Red Edge Canopy</span>
        </div>
      </div>

      {/* Multi-line Trend Chart */}
      <div className="glass-card rounded-2xl p-5 border border-white/10 space-y-2">
        <div className="flex items-center justify-between text-xs font-mono text-slate-300">
          <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
            <TrendingUp className="w-3.5 h-3.5" />
            Inter-Annual Vegetation Index Trajectory (2020–2024)
          </span>
          <span className="text-[10px] text-slate-500">MULTI-LINE CHART</span>
        </div>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={satelliteData.yearly} margin={{ top: 15, right: 20, bottom: 5, left: -10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
              <XAxis dataKey="year" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
              <Line
                type="monotone"
                name="NDVI Mean"
                dataKey="NDVI_mean"
                stroke="#06b6d4"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#06b6d4' }}
              />
              <Line
                type="monotone"
                name="EVI Mean"
                dataKey="EVI_mean"
                stroke="#10b981"
                strokeWidth={2}
                dot={{ r: 3, fill: '#10b981' }}
              />
              <Line
                type="monotone"
                name="NDMI Mean"
                dataKey="NDMI_mean"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={{ r: 3, fill: '#38bdf8' }}
              />
              <Line
                type="monotone"
                name="NDRE Mean"
                dataKey="NDRE_mean"
                stroke="#f59e0b"
                strokeWidth={1.5}
                strokeDasharray="4 4"
                dot={{ r: 3, fill: '#f59e0b' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
