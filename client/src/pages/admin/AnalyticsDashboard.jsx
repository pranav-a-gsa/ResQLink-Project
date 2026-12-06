import { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { FaChartLine, FaUsers, FaHandHoldingHeart, FaMapMarkerAlt, FaCalendarAlt } from 'react-icons/fa';

export default function AnalyticsDashboard() {
  const [stats, setStats] = useState(null);
  const [requestsTimeline, setRequestsTimeline] = useState([]);
  const [topAreas, setTopAreas] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/api/analytics/overview'),
      api.get('/api/analytics/requests-over-time?days=30'),
      api.get('/api/analytics/advanced')
    ]).then(([overview, activity, locations]) => {
      if (!active) return;
      setStats(overview.data);
      setRequestsTimeline(activity.data);
      setTopAreas(locations.data.topAreas || []);
    }).catch((err) => {
      console.error('Failed to load analytics:', err);
      if (active) setError('Analytics could not be loaded. Please try again.');
    });
    return () => { active = false; };
  }, []);

  if (!stats && !error) {
    return <div className="loading"><div className="spinner"></div><p>Loading analytics...</p></div>;
  }

  if (error) {
    return <div className="card"><div className="card-body"><p role="alert" className="text-danger">{error}</p><button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Retry</button></div></div>;
  }

  const cards = [
    { icon: <FaUsers />, value: stats.totalCitizens, label: 'Citizens', color: 'primary' },
    { icon: <FaHandHoldingHeart />, value: stats.totalRequests, label: 'Total Requests', color: 'success' },
    { icon: <FaMapMarkerAlt />, value: stats.totalEmergencies, label: 'Incidents', color: 'warning' },
    { icon: <FaCalendarAlt />, value: stats.totalVolunteers, label: 'Volunteers', color: 'info' }
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-0">Analytics Dashboard</h1>
          <p className="text-muted">Platform overview and performance metrics</p>
        </div>
      </div>

      <div className="row">
        {cards.map((card) => (
          <div className="col-md-3" key={card.label}>
            <div className="card stat-card text-white">
              <div className="card-body">
                <div className={`stat-icon bg-${card.color}`}>{card.icon}</div>
                <div className="stat-value">{card.value ?? 0}</div>
                <div className="stat-label">{card.label}</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="row">
        <div className="col-md-8">
          <div className="card">
            <div className="card-header"><FaChartLine /> Request Activity · last 30 days</div>
            <div className="card-body">
              {requestsTimeline.length ? (
                <div style={{ width: '100%', height: 260 }}>
                  <ResponsiveContainer>
                    <AreaChart data={requestsTimeline} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickFormatter={(date) => date.slice(5)} />
                      <YAxis allowDecimals={false} />
                      <Tooltip labelFormatter={(date) => `Date: ${date}`} />
                      <Area type="monotone" dataKey="count" name="Requests" stroke="#2563eb" fill="#60a5fa" fillOpacity={0.22} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="text-secondary mb-0">No assistance requests were recorded in the last 30 days.</p>}
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card">
            <div className="card-header"><FaMapMarkerAlt /> Incident districts</div>
            <div className="card-body">
              {topAreas.length ? (
                <div className="list-group list-group-flush">
                  {topAreas.map((area) => (
                    <div key={area._id || 'unspecified'} className="list-group-item d-flex justify-content-between">
                      <span>{area._id || 'Unspecified district'}</span>
                      <span className="small">{area.count} incidents</span>
                    </div>
                  ))}
                </div>
              ) : <p className="text-secondary mb-0">No incident locations have been recorded.</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
