import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import {
  FaTasks, FaCheckCircle, FaClock, FaBullhorn, FaArrowRight,
  FaMapMarkerAlt, FaUsers
} from 'react-icons/fa';

export default function VolunteerDashboard() {
  const [stats, setStats] = useState({ assigned: 0, inProgress: 0, completed: 0, total: 0 });
  const [assignments, setAssignments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, assignRes, annRes] = await Promise.all([
          api.get('/api/assignments/stats'),
          api.get('/api/assignments?limit=5'),
          api.get('/api/announcements/public')
        ]);
        setStats(statsRes.data);
        setAssignments(assignRes.data.assignments || []);
        setAnnouncements((annRes.data.announcements || annRes.data).slice(0, 3));
      } catch (err) { console.error(err); }
    };
    fetchData();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-0">Volunteer Dashboard</h1>
          <p className="text-muted">Manage your assignments and help those in need</p>
        </div>
        <Link to="/volunteer/available-tasks" className="btn btn-info">
          <FaTasks /> Available Tasks
        </Link>
      </div>

      {/* Announcements */}
      {announcements.filter(a => a.priority === 'Emergency').map(ann => (
        <div key={ann._id} className="alert alert-danger mb-3">
          <FaBullhorn />
          <div>
            <strong>{ann.title}</strong>
            <p style={{ margin: '4px 0 0', marginTop: 4 }}>{ann.message}</p>
          </div>
        </div>
      ))}

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card success">
          <div className="kpi-icon"><FaTasks /></div>
          <div>
            <div className="kpi-value">{stats.assigned}</div>
            <div className="kpi-label">Assigned Tasks</div>
          </div>
        </div>
        <div className="kpi-card warning">
          <div className="kpi-icon"><FaClock /></div>
          <div>
            <div className="kpi-value">{stats.inProgress}</div>
            <div className="kpi-label">In Progress</div>
          </div>
        </div>
        <div className="kpi-card success">
          <div className="kpi-icon"><FaCheckCircle /></div>
          <div>
            <div className="kpi-value">{stats.completed}</div>
            <div className="kpi-label">Completed</div>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon"><FaUsers /></div>
          <div>
            <div className="kpi-value">{stats.total}</div>
            <div className="kpi-label">Total Assignments</div>
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="row g-3">
        <div className="col-12 col-md-6">
          <Link to="/volunteer/available-tasks" className="card">
            <div className="card-body">
              <div className="d-flex align-items-center gap-3">
                <div className="flex-shrink-0" style={{ fontSize: '1.4rem' }}><FaTasks /></div>
                <div className="flex-grow-1 min-width-0">
                  <h5 className="mb-1">Available Tasks</h5>
                  <p className="text-secondary mb-0 small">Find tasks that need your skills</p>
                </div>
                <FaArrowRight />
              </div>
            </div>
          </Link>
        </div>
        <div className="col-12 col-md-6">
          <Link to="/volunteer/my-assignments" className="card">
            <div className="card-body">
              <div className="d-flex align-items-center gap-3">
                <div className="flex-shrink-0" style={{ fontSize: '1.4rem' }}><FaCheckCircle /></div>
                <div className="flex-grow-1 min-width-0">
                  <h5 className="mb-1">My Assignments</h5>
                  <p className="text-secondary mb-0 small">Manage your current tasks</p>
                </div>
                <FaArrowRight />
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Current Assignments */}
      <div className="card mb-3">
        <div className="card-header">
          <h3><FaTasks /> Current Assignments</h3>
          <Link to="/volunteer/my-assignments" className="btn btn-sm btn-outline">View All</Link>
        </div>
        {assignments.length === 0 ? (
          <div className="empty-state">
            <FaTasks />
            <h3>No assignments yet</h3>
            <p>Check available tasks to find work in your area.</p>
            <Link to="/volunteer/available-tasks" className="btn btn-primary mt-2">
              <FaTasks /> Find Available Tasks
            </Link>
          </div>
        ) : (
          <div className="table-container">
            <table className="mb-0">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(a => (
                  <tr key={a._id}>
                    <td className="fw-semibold text-sm" style={{ maxWidth: 220 }} title={a.taskDescription}>{a.taskDescription}</td>
                    <td><span className="badge bg-info">{a.request?.requestType || 'N/A'}</span></td>
                    <td>
                      <span className={`badge bg-${a.priority === 'Critical' ? 'critical' : a.priority === 'High' ? 'warning' : 'secondary'}`}>
                        {a.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge bg-${a.status === 'Completed' ? 'success' : a.status === 'In Progress' ? 'warning' : 'info'}`}>
                        {a.status}
                      </span>
                    </td>
                    <td className="text-sm text-muted">{a.request?.location || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
