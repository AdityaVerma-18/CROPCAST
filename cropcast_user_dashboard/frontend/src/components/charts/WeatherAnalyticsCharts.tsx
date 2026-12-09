import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { Thermometer, CloudRain, Droplets, AlertTriangle } from 'lucide-react';
import type { WeatherYearly } from '../../services/api';

interface WeatherAnalyticsChartsProps {
  yearlyData: WeatherYearly[];
  districtName: string;
}

const CustomTooltip = ({ active, payload, label, unit }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-slate-900/95 border border-white/20 p-2.5 rounded-xl shadow-xl backdrop-blur-md">
        <p className="text-[11px] font-mono text-slate-400 font-bold mb-1">
          Year: <span className="text-white">{label}</span>
        </p>
        {payload.map((entry: any, index: number) => (
          <div key={`item-${index}`} className="flex items-center gap-2 text-xs font-mono">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color || entry.stroke || entry.fill }}
            />
            <span className="text-slate-300">{entry.name}:</span>
            <span className="font-bold text-white">
              {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}{' '}
              {unit || ''}
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const WeatherAnalyticsCharts: React.FC<WeatherAnalyticsChartsProps> = ({
  yearlyData,
  districtName,
}) => {
  if (!yearlyData || yearlyData.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 border border-white/10 text-center text-slate-400 font-mono text-sm">
        No historical weather data available for {districtName} in dataset.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm">
          <CloudRain className="w-4 h-4" />
          <span>Weather & Climate Analytics — {districtName}</span>
        </div>
        <span className="text-[10px] font-mono bg-blue-950/60 text-blue-300 px-2 py-0.5 rounded border border-blue-500/20">
          HISTORICAL ERA5 ARCHIVE (2020–2024)
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Chart 1 — Temperature (Multi-Line) */}
        <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-300">
            <span className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <Thermometer className="w-3.5 h-3.5" />
              Mean & Peak Temperature (°C)
            </span>
            <span className="text-[10px] text-slate-500">LINE CHART</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={yearlyData} margin={{ top: 10, right: 15, bottom: 0, left: -15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip content={<CustomTooltip unit="°C" />} />
                <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace' }} />
                <Line
                  type="monotone"
                  name="Mean Temp"
                  dataKey="temp_mean"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#38bdf8' }}
                />
                <Line
                  type="monotone"
                  name="Max Temp"
                  dataKey="temp_max"
                  stroke="#f97316"
                  strokeWidth={2}
                  dot={{ r: 3, fill: '#f97316' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2 — Rainfall (Bar Chart) */}
        <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-300">
            <span className="flex items-center gap-1.5 text-cyan-300 font-semibold">
              <CloudRain className="w-3.5 h-3.5" />
              Total Monsoon Rainfall (mm)
            </span>
            <span className="text-[10px] text-slate-500">BAR CHART</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip unit="mm" />} />
                <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace' }} />
                <Bar
                  name="Precipitation"
                  dataKey="precipitation"
                  fill="#0284c7"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3 — Climate Water Balance (Area Chart) */}
        <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-300">
            <span className="flex items-center gap-1.5 text-emerald-300 font-semibold">
              <Droplets className="w-3.5 h-3.5" />
              Cumulative Water Balance (mm)
            </span>
            <span className="text-[10px] text-slate-500">AREA CHART</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={yearlyData} margin={{ top: 10, right: 15, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="wbGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.7} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip unit="mm" />} />
                <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace' }} />
                <Area
                  type="monotone"
                  name="Water Balance"
                  dataKey="water_balance"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#wbGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4 — Climate Stress (Heat & Heavy Rain Days) */}
        <div className="glass-card rounded-xl p-4 border border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-slate-300">
            <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
              <AlertTriangle className="w-3.5 h-3.5" />
              Agro-Climatic Stress Days (days)
            </span>
            <span className="text-[10px] text-slate-500">COMPARATIVE BARS</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yearlyData} margin={{ top: 10, right: 15, bottom: 0, left: -15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
                <XAxis dataKey="year" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                <Tooltip content={<CustomTooltip unit="days" />} />
                <Legend wrapperStyle={{ fontSize: '10px', fontFamily: 'monospace' }} />
                <Bar
                  name="Heat Stress Days"
                  dataKey="heat_stress_days"
                  fill="#f59e0b"
                  radius={[3, 3, 0, 0]}
                />
                <Bar
                  name="Heavy Rain Days"
                  dataKey="heavy_rain_days"
                  fill="#38bdf8"
                  radius={[3, 3, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
