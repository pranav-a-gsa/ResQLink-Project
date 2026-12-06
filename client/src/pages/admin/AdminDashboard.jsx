import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import {
  FaExclamationTriangle, FaHandHoldingHeart, FaUserFriends,
  FaCampground, FaBox, FaCheckCircle, FaBullhorn, FaMapMarkedAlt,
  FaArrowRight, FaClock, FaUsers, FaTruck, FaChartBar
} from 'react-icons/fa';

const COLORS = ['#e74c3c', '#f39c12', '#3498db', '#2ecc71', '#9b59b6', '#1abc9c', '#e67e22', '#34495e'];

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [categoryData, setCategoryData] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [severityData, setSeverityData] = useState([]);
  const [volunteerData, setVolunteerData] = useState([]);
  const [requestsByType, setRequestsByType] = useState([]);
  const [recentEmergencies, setRecentEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [overviewRes, catRes, statusRes, sevRes, volRes, typeRes, emerRes] = await Promise.all([
          api.get('/api/analytics/overview'),
          api.get('/api/analytics/emergencies-by-category'),
          api.get('/api/analytics/requests-by-status'),
          api.get('/api/analytics/severity-distribution'),
          api.get('/api/analytics/volunteer-deployment'),
          api.get('/api/analytics/requests-by-type'),
          api.get('/api/emergencies?limit=5')
        ]);
        setOverview(overviewRes.data);
        setCategoryData(catRes.data);
        setStatusData(statusRes.data);
        setSeverityData(sevRes.data);
        setVolunteerData(volRes.data);
        setRequestsByType(typeRes.data);
        setRecentEmergencies(emerRes.data.emergencies || emerRes.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }
  if (!overview) {
    return <div className="card"><p className="text-secondary">Failed to load dashboard data. Check your backend connection.</p></div>;
  }

  const statCards = [
    { icon: <FaExclamationTriangle />, value: overview.activeEmergencies, label: 'Active Emergencies', color: 'danger' },
    { icon: <FaHandHoldingHeart />, value: overview.pendingRequests, label: 'Pending Requests', color: 'warning' },
    { icon: <FaUsers />, value: overview.availableVolunteers, label: 'Available Volunteers', color: 'success' },
    { icon: <FaCampground />, value: overview.activeCamps, label: 'Active Relief Camps', color: 'info' },
    { icon: <FaBox />, value: overview.totalResources, label: 'Total Resources', color: 'primary' },
  ];

  const statCards2 = [
    { icon: <FaUsers />, value: overview.totalOccupied, label: 'People in Camps', color: 'info' },
    { icon: <FaCheckCircle />, value: overview.completedTasks, label: 'Completed Tasks', color: 'success' },
    { icon: <FaClock />, value: overview.delayedTasks, label: 'Delayed Tasks', color: 'warning' },
    { icon: <FaMapMarkedAlt />, value: overview.activeIncidents, label: 'Active Incidents', color: 'danger' },
  ];

  const priorityItems = [
    { icon: <FaExclamationTriangle />, severity: 'Critical', count: overview.criticalRequests },
    { icon: <FaClock />, severity: 'High', count: overview.highPriority },
    { icon: <FaUsers />, severity: 'Medium', count: overview.mediumPriority },
    { icon: <FaUsers />, severity: 'Low', count: overview.lowPriority },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-0">Command Center</h1>
          <p className="text-muted">Real-time overview of emergencies, requests, and resources</p>
        </div>
        <Link to="/admin/analytics" className="btn btn-primary">
          <FaBullhorn /> Full Analytics
        </Link>
      </div>

      {/* KPI Cards — responsive grid */}
      <div className="kpi-grid">
        {statCards.map((kpi, i) => (
          <div key={i} className={`kpi-card ${kpi.color}`}>
            <div className="kpi-icon">{kpi.icon}</div>
            <div>
              <div className="kpi-value">{kpi.value}</div>
              <div className="kpi-label">{kpi.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="kpi-grid">
        {statCards2.map((kpi, i) => (
          <div key={i} className={`kpi-card ${kpi.color}`}>
            <div className="kpi-icon">{kpi.icon}</div>
            <div>
              <div className="kpi-value">{kpi.value}</div>
              <div className="kpi-label">{kpi.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Priority / severity section */}
      <div className="card mb-3">
        <div className="card-header">
          <h3><FaExclamationTriangle /> Priority &amp; Severity Brief</h3>
          <span className="badge bg-info">Live</span>
        </div>
        <div className="card-body">
          <div className="row">
            {priorityItems.map((item, i) => (
              <div key={i} className="col-md-6 col-lg-3">
                <div className="d-flex align-items-center gap-3 p-3 rounded" style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}>
                  <div style={{ color: item.severity === 'Critical' ? 'var(--critical)' : item.severity === 'High' ? 'var(--warning)' : 'var(--text-muted)' }}>
                    {item.icon}
                  </div>
                  <div>
                    <div className="fw-semibold text-sm">{item.severity}</div>
                    <div className="text-muted text-sm">{item.count} incidents</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Emergencies */}
      {recentEmergencies.length > 0 && (
        <div className="card mb-3">
          <div className="card-header">
            <h3><FaMapMarkedAlt /> Recent Incidents</h3>
            <Link to="/admin/emergencies" className="btn btn-sm btn-outline">View All</Link>
          </div>
          <div className="card-body p-0">
            <div className="table-container">
              <table className="mb-0">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Location</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Reported</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEmergencies.map((e, i) => (
                    <tr key={i}>
                      <td className="fw-semibold">{e.type || e.category || '—'}</td>
                      <td className="text-sm">{e.location || e.title || '—'}</td>
                      <td>
                        <span className={`badge bg-${e.priority === 'Critical' ? 'critical' : e.priority === 'High' ? 'warning' : 'secondary'}`}>
                          {e.priority || 'Normal'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge bg-${e.status === 'Resolved' ? 'success' : e.status === 'In Progress' ? 'warning' : e.status === 'Verified' ? 'info' : 'danger'}`}>
                          {e.status || 'Reported'}
                        </span>
                      </td>
                      <td className="text-sm text-muted">{new Date(e.createdAt || e.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Charts row */}
      <div className="row">
        <div className="col-md-6">
          <div className="card mb-3">
            <div className="card-header">
              <h3><FaChartBar /> Emergencies by Category</h3>
            </div>
            <div className="card-body">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={categoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} height={60} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#3498db" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-secondary text-center py-3">No data</p>}
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card mb-3">
            <div className="card-header">
              <h3><FaChartBar /> Requests by Status</h3>
            </div>
            <div className="card-body">
              {statusData.length > 0 ? (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={statusData} dataKey="count" nameKey="status" cx="50%" cy="50%" outerRadius={100} label={({ status, count }) => `${status}: ${count}`}>
                      {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : <p className="text-secondary text-center py-3">No data</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
