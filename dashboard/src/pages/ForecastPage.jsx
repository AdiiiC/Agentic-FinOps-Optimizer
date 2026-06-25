import { useState } from 'react';
import { TrendingUp, Calendar } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';
import { getForecast } from '../api/client';

export default function ForecastPage() {
  const [horizon, setHorizon] = useState(30);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const runForecast = async () => {
    setLoading(true);
    try {
      const { data } = await getForecast(horizon);
      setResult(data);
    } catch (err) {
      setResult({ error: err.response?.data?.detail || err.message });
    } finally {
      setLoading(false);
    }
  };

  // Generate mock chart data for visualization
  const chartData = result ? Array.from({ length: horizon }, (_, i) => ({
    day: `Day ${i + 1}`,
    projected: result.daily_average + (Math.random() - 0.5) * result.daily_average * 0.3,
    upper: result.confidence_interval[1] / horizon + (Math.random() - 0.5) * 20,
    lower: result.confidence_interval[0] / horizon + (Math.random() - 0.5) * 20,
  })) : [];

  return (
    <div className="animate-fade-in">
      <div className="page-header">
        <h2>📈 Spend Forecast</h2>
        <p>Predict future cloud costs using Prophet time-series models</p>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <Calendar size={18} color="var(--accent-cyan)" />
          <label style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Forecast horizon: <strong style={{ color: 'var(--accent-blue)' }}>{horizon} days</strong>
          </label>
        </div>
        <input
          type="range"
          min="7"
          max="90"
          value={horizon}
          onChange={(e) => setHorizon(Number(e.target.value))}
          style={{
            width: '100%',
            marginBottom: 20,
            accentColor: 'var(--accent-blue)',
          }}
        />
        <button className="btn btn-primary" onClick={runForecast} disabled={loading}>
          <TrendingUp size={16} />
          {loading ? 'Forecasting...' : 'Generate Forecast'}
        </button>
      </div>

      {loading && (
        <div className="loading-spinner">Running Prophet forecast model...</div>
      )}

      {result && !result.error && (
        <>
          <div className="metrics-grid">
            <div className="metric-card metric-card--blue">
              <div className="metric-label">Projected Total</div>
              <div className="metric-value">${result.projected_total.toLocaleString()}</div>
            </div>
            <div className="metric-card metric-card--green">
              <div className="metric-label">Daily Average</div>
              <div className="metric-value">${result.daily_average.toFixed(2)}</div>
            </div>
            <div className="metric-card metric-card--orange">
              <div className="metric-label">Confidence Range</div>
              <div className="metric-value" style={{ fontSize: 20 }}>
                ${result.confidence_interval[0].toLocaleString()} – ${result.confidence_interval[1].toLocaleString()}
              </div>
            </div>
          </div>

          <div className="chart-container">
            <h3>Projected Daily Spend</h3>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="gradientFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f8cff" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#4f8cff" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradientUpper" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a855f7" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={11} />
                <YAxis stroke="var(--text-muted)" fontSize={11} unit="$" />
                <Tooltip
                  contentStyle={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 8,
                    color: 'var(--text-primary)',
                  }}
                  formatter={(val) => [`$${val.toFixed(2)}`, '']}
                />
                <Area
                  type="monotone"
                  dataKey="upper"
                  stroke="#a855f7"
                  strokeWidth={1}
                  fill="url(#gradientUpper)"
                  strokeDasharray="4 4"
                />
                <Area
                  type="monotone"
                  dataKey="projected"
                  stroke="#4f8cff"
                  strokeWidth={2}
                  fill="url(#gradientFill)"
                />
                <Area
                  type="monotone"
                  dataKey="lower"
                  stroke="#10b981"
                  strokeWidth={1}
                  fill="none"
                  strokeDasharray="4 4"
                />
                <ReferenceLine
                  y={result.daily_average}
                  stroke="#f59e0b"
                  strokeDasharray="6 3"
                  label={{ value: 'Avg', fill: '#f59e0b', fontSize: 11 }}
                />
              </AreaChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', gap: 24, marginTop: 12, fontSize: 12 }}>
              <span style={{ color: '#4f8cff' }}>━━ Projected</span>
              <span style={{ color: '#a855f7' }}>┈┈ Upper bound</span>
              <span style={{ color: '#10b981' }}>┈┈ Lower bound</span>
              <span style={{ color: '#f59e0b' }}>┈┈ Average</span>
            </div>
          </div>
        </>
      )}

      {result?.error && (
        <div className="card" style={{ borderColor: 'rgba(239, 68, 68, 0.3)' }}>
          <p style={{ color: 'var(--accent-red)' }}>Error: {result.error}</p>
        </div>
      )}
    </div>
  );
}
