import React from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  Cell,
} from 'recharts';

interface YieldPoint {
  year: number | string;
  yieldKg: number;
  yieldTha: number;
  isPrediction?: boolean;
}

interface YieldTrajectoryChartProps {
  historicalData: { year: number; yield: number; yield_tha: number }[];
  predictionYear?: number;
  predictedYieldKg: number | null;
  predictedYieldTha: number | null;
  unitMode?: 'tha' | 'kgha';
}

export const YieldTrajectoryChart: React.FC<YieldTrajectoryChartProps> = ({
  historicalData,
  predictedYieldKg,
  predictedYieldTha,
  unitMode = 'tha',
}) => {
  const chartData: YieldPoint[] = historicalData.map((d) => ({
    year: d.year,
    yieldKg: d.yield,
    yieldTha: d.yield_tha,
    isPrediction: false,
  }));

  if (predictedYieldKg !== null && predictedYieldTha !== null) {
    chartData.push({
      year: 'Prediction',
      yieldKg: predictedYieldKg,
      yieldTha: predictedYieldTha,
      isPrediction: true,
    });
  }

  // Sort by year, ensuring Prediction stays at the end
  chartData.sort((a, b) => {
    const yA = typeof a.year === 'string' ? 9999 : a.year;
    const yB = typeof b.year === 'string' ? 9999 : b.year;
    return yA - yB;
  });

  const valueKey = unitMode === 'tha' ? 'yieldTha' : 'yieldKg';
  const unitLabel = unitMode === 'tha' ? 't/ha' : 'kg/ha';

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as YieldPoint;
      return (
        <div className="bg-slate-900/95 border border-white/20 p-3 rounded-xl shadow-2xl backdrop-blur-md">
          <p className="text-xs font-mono text-slate-300 font-bold mb-1">
            {data.isPrediction ? (
              <span className="text-amber-400">Model Prediction</span>
            ) : (
              <>Historical Season: <span className="text-cyan-300">{label}</span></>
            )}
          </p>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                data.isPrediction ? 'bg-amber-400' : 'bg-cyan-400'
              }`}
            />
            <span className="text-xs font-mono text-slate-200">
              {data.isPrediction ? 'Model Forecast:' : 'Historical Yield:'}
            </span>
            <span className="text-sm font-bold font-mono text-white">
              {unitMode === 'tha' ? `${data.yieldTha.toFixed(2)} t/ha` : `${data.yieldKg.toLocaleString()} kg/ha`}
            </span>
          </div>
          {data.isPrediction && (
            <p className="text-[10px] font-mono text-amber-300/80 mt-1.5 pt-1.5 border-t border-white/10">
              *Gradient Boosting Regression Prediction
            </p>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-64 sm:h-72">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={chartData}
          margin={{ top: 20, right: 20, bottom: 10, left: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.3} />
          <XAxis
            dataKey="year"
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontFamily: 'monospace' }}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            tick={{ fill: '#94a3b8', fontFamily: 'monospace' }}
            unit={` ${unitLabel}`}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '10px' }}
            formatter={(value) => <span className="text-slate-300">{value}</span>}
          />
          <Bar
            name={`Crop Yield (${unitLabel})`}
            dataKey={valueKey}
            radius={[6, 6, 0, 0]}
            maxBarSize={45}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  entry.isPrediction
                    ? 'url(#goldPredictionGrad)'
                    : 'url(#cyanHistoricalGrad)'
                }
                stroke={entry.isPrediction ? '#f59e0b' : '#06b6d4'}
                strokeWidth={entry.isPrediction ? 1.5 : 1}
              />
            ))}
          </Bar>
          <Line
            type="monotone"
            name="Yield Trajectory"
            dataKey={valueKey}
            stroke="#38bdf8"
            strokeWidth={2}
            strokeDasharray="4 4"
            dot={{ r: 4, fill: '#38bdf8', strokeWidth: 1.5, stroke: '#0f172a' }}
            activeDot={{ r: 6, fill: '#f59e0b', stroke: '#ffffff', strokeWidth: 2 }}
          />
          <defs>
            <linearGradient id="cyanHistoricalGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.85} />
              <stop offset="100%" stopColor="#0891b2" stopOpacity={0.3} />
            </linearGradient>
            <linearGradient id="goldPredictionGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity={0.95} />
              <stop offset="50%" stopColor="#f59e0b" stopOpacity={0.8} />
              <stop offset="100%" stopColor="#b45309" stopOpacity={0.3} />
            </linearGradient>
          </defs>
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
};
