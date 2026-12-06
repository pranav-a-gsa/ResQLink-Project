import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import CategoryLabel from '../../components/CategoryLabel';
import { toast } from 'react-toastify';
import { FaTasks, FaCheckCircle } from 'react-icons/fa';

export default function AvailableTasks() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('All');
  const [acceptingRequest, setAcceptingRequest] = useState(null);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const { data } = await api.get('/api/requests?limit=50');
      setRequests(data.requests || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const acceptTask = async request => {
    setAcceptingRequest(request._id);
    try {
      await api.post('/api/assignments/accept', { requestId: request._id });
      toast.success('Task accepted. It is now listed in your assignments.');
      fetchRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not accept this task');
    } finally {
      setAcceptingRequest(null);
    }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading available tasks...</p>
      </div>
    );
  }

  const filtered = filter === 'All' ? requests : requests.filter(r => r.status === filter);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-0">Available Tasks</h1>
          <p className="text-muted">Find tasks that need your skills and make an impact</p>
        </div>
        <button className="btn btn-primary" onClick={() => setFilter('All')}>
          <FaTasks /> View All
        </button>
      </div>

      <div className="card mb-3">
        <div className="card-body d-flex align-items-center gap-2 flex-wrap">
          {['All', 'Pending', 'Verified'].map(f => (
            <button
              key={f}
              className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-outline'}`}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No tasks available</h3>
            <p>Check back later for new emergency tasks.</p>
            <Link to="/volunteer/my-assignments" className="btn btn-outline mt-2">View My Assignments</Link>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Type</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Location</th>
                  <th>People</th>
                  <th>Posted</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(req => (
                  <tr key={req._id}>
                    <td style={{ maxWidth: 220 }}>
                      <div className="truncate">{req.description}</div>
                    </td>
                    <td><CategoryLabel category={req.requestType} className="badge bg-info" /></td>
                    <td>
                      <span className={`badge bg-${req.priority === 'Critical' ? 'critical' : req.priority === 'Urgent' ? 'warning' : 'secondary'}`}>
                        {req.priority}
                      </span>
                    </td>
                    <td>
                      <span className={`badge bg-${req.status === 'Verified' ? 'success' : req.status === 'In Progress' ? 'warning' : req.status === 'Assigned' ? 'info' : 'secondary'}`}>
                        {req.status}
                      </span>
                    </td>
                    <td className="text-sm">{req.location}</td>
                    <td className="text-sm">{req.peopleCount} people</td>
                    <td className="text-sm">{new Date(req.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="d-flex gap-2 flex-wrap">
                        {['Pending', 'Verified'].includes(req.status) && (
                          <button
                            className="btn btn-sm btn-success"
                            onClick={() => acceptTask(req)}
                            disabled={acceptingRequest !== null}
                          >
                            <FaCheckCircle /> {acceptingRequest === req._id ? 'Accepting…' : 'Accept task'}
                          </button>
                        )}
                        <Link to={`/volunteer/my-assignments`} className="btn btn-sm btn-outline">
                          View
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
}
