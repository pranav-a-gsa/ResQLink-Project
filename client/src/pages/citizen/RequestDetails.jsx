import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../../services/api';
import CategoryLabel from '../../components/CategoryLabel';

export default function RequestDetails() {
  const { id } = useParams();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        const { data } = await api.get(`/api/requests/${id}`);
        setRequest(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchRequest();
  }, [id]);

  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (!request) return <div className="card"><div className="empty-state"><h4>Request not found</h4></div></div>;

  const statusSteps = ['Pending', 'Verified', 'Assigned', 'In Progress', 'Completed'];
  const currentStep = statusSteps.indexOf(request.status);
  const referenceId = `RQL-${request._id.slice(-6).toUpperCase()}`;

  return (
    <div style={{ maxWidth: 700 }}>
      <Link to="/citizen/my-requests" style={{ fontSize: '0.9rem', color: 'var(--primary-light)' }}>← Back to My Requests</Link>
      <h2 style={{ margin: '12px 0' }}>Request Details</h2>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="detail-field">
          <div className="field-label">Reference</div>
          <div className="field-value">{referenceId}</div>
        </div>
        <div className="detail-header">
          <div>
            <CategoryLabel category={request.requestType} className="badge badge-info" />
            <span className={`badge badge-${request.priority === 'Critical' ? 'critical' : request.priority === 'Urgent' ? 'warning' : 'secondary'}`} style={{ marginLeft: 8 }}>
              {request.priority}
            </span>
          </div>
          <span className={`badge badge-${request.status === 'Completed' ? 'success' : request.status === 'Rejected' ? 'danger' : 'info'}`} style={{ fontSize: '0.9rem' }}>
            {request.status}
          </span>
        </div>

        {/* Status Tracker */}
        <div style={{ margin: '20px 0', display: 'flex', alignItems: 'center', gap: 4 }}>
          {statusSteps.map((step, i) => (
            <div key={step} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{
                width: 30, height: 30, borderRadius: '50%', margin: '0 auto',
                background: i <= currentStep ? 'var(--success)' : '#e0e0e0',
                color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '0.8rem', fontWeight: 600
              }}>
                {i <= currentStep ? '✓' : i + 1}
              </div>
              <div style={{ fontSize: '0.7rem', marginTop: 4, color: i <= currentStep ? 'var(--success)' : 'var(--text-secondary)' }}>{step}</div>
            </div>
          ))}
        </div>

        <section aria-labelledby="request-history-title" style={{ margin: '20px 0' }}>
          <h3 id="request-history-title" style={{ fontSize: '1rem', marginBottom: 10 }}>Status history</h3>
          {request.statusHistory?.length ? (
            <ol style={{ margin: 0, paddingLeft: 22 }}>
              {request.statusHistory.map((event, index) => (
                <li key={`${event.status}-${event.changedAt}-${index}`} style={{ marginBottom: 10 }}>
                  <strong>{event.status}</strong>
                  <span className="text-secondary"> · {new Date(event.changedAt).toLocaleString()}</span>
                  {event.note && <div className="text-secondary">{event.note}</div>}
                  {event.changedBy?.name && <div className="text-secondary">Updated by {event.changedBy.name}</div>}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-secondary mb-0">Earlier status history is not available for this request. Current status: {request.status}.</p>
          )}
        </section>

        <div className="detail-field">
          <div className="field-label">Description</div>
          <div className="field-value">{request.description}</div>
        </div>
        <div className="detail-field">
          <div className="field-label">Location</div>
          <div className="field-value">{request.location}</div>
        </div>
        <div className="detail-field">
          <div className="field-label">People Count</div>
          <div className="field-value">{request.peopleCount}</div>
        </div>
        <div className="detail-field">
          <div className="field-label">Contact</div>
          <div className="field-value">{request.contactNumber}</div>
        </div>
        <div className="detail-field">
          <div className="field-label">Assigned Volunteer</div>
          <div className="field-value">{request.assignedVolunteer?.name || 'Not yet assigned'}</div>
        </div>
        <div className="detail-field">
          <div className="field-label">Created</div>
          <div className="field-value">{new Date(request.createdAt).toLocaleString()}</div>
        </div>
        <div className="detail-field">
          <div className="field-label">Last Updated</div>
          <div className="field-value">{new Date(request.updatedAt).toLocaleString()}</div>
        </div>
        {request.notes && (
          <div className="detail-field">
            <div className="field-label">Notes</div>
            <div className="field-value">{request.notes}</div>
          </div>
        )}
      </div>
    </div>
  );
}
