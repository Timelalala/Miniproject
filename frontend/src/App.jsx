import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';

const api = axios.create({ baseURL: '/api' });

function Card({ title, value, hint }) {
  return (
    <div className="rounded-2xl bg-white/90 p-5 shadow-panel backdrop-blur">
      <p className="text-sm text-slate-500">{title}</p>
      <h3 className="mt-2 text-2xl font-bold text-ink">{value}</h3>
      {hint ? <p className="mt-2 text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

export default function App() {
  const [loading, setLoading] = useState(false);
  const [overview, setOverview] = useState(null);
  const [trend, setTrend] = useState([]);
  const [model, setModel] = useState(null);
  const [prediction, setPrediction] = useState(null);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    const results = await Promise.allSettled([
      api.get('/overview'),
      api.get('/daily-trend?limit=90'),
      api.get('/model/latest'),
      api.get('/model/predict'),
    ]);

    const [ovRes, trendRes, modelRes, predictRes] = results;

    if (ovRes.status === 'fulfilled') setOverview(ovRes.value.data);
    if (trendRes.status === 'fulfilled') setTrend(trendRes.value.data.rows || []);
    if (modelRes.status === 'fulfilled') setModel(modelRes.value.data.model || null);
    if (predictRes.status === 'fulfilled') {
      setPrediction(predictRes.value.data.prediction || null);
    } else {
      setPrediction(null);
    }

    const hardError = [ovRes, trendRes].find((r) => r.status === 'rejected');
    if (hardError) {
      setError(hardError.reason?.response?.data?.error || hardError.reason?.message || 'Failed to load dashboard');
    }
    setLoading(false);
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const topProvinces = useMemo(() => overview?.topProvinces || [], [overview]);

  const onLoadData = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post('/load-data', {});
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setLoading(false);
    }
  };

  const onTrain = async () => {
    setLoading(true);
    setError('');
    try {
      await api.post('/train');
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || err.message);
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-ink">Accident Analytics Dashboard</h1>
          <p className="text-sm text-slate-600">React + Tailwind + Node.js + SQLite + ML training</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onLoadData}
            disabled={loading}
            className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40"
          >
            Load Data
          </button>
          <button
            onClick={onTrain}
            disabled={loading}
            className="rounded-xl bg-ember px-4 py-2 text-sm font-semibold text-ink transition hover:opacity-90 disabled:opacity-40"
          >
            Train Model
          </button>
        </div>
      </header>

      {error ? <p className="mb-4 rounded-xl bg-red-100 p-3 text-sm text-red-700">{error}</p> : null}

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card
          title="Total Accidents"
          value={overview?.summary?.totalAccidents?.toLocaleString() || '-'}
          hint={`Date range: ${overview?.summary?.dateRange?.minDate || '-'} to ${overview?.summary?.dateRange?.maxDate || '-'}`}
        />
        <Card
          title="Average Age"
          value={overview?.summary?.avgAge ? Number(overview.summary.avgAge).toFixed(2) : '-'}
        />
        <Card
          title="Predict"
          value={prediction ? Number(prediction.predictedAccidents).toFixed(2) : 'Predict'}
          hint={prediction ? `Prediction date ${prediction.date}` : 'กด Train Model เพื่อสร้าง prediction'}
        />
      </section>

      <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-white/90 p-5 shadow-panel">
          <h2 className="mb-4 text-lg font-bold text-ink">Daily Accident Trend</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" hide />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="accident_count" stroke="#14213d" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white/90 p-5 shadow-panel">
          <h2 className="mb-4 text-lg font-bold text-ink">Top Provinces</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProvinces}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="province" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#fca311" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
