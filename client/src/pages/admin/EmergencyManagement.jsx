import { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { FaInfoCircle, FaPlus, FaSearch, FaTimes } from 'react-icons/fa';

const CATEGORIES = ['Flood', 'Cyclone', 'Earthquake', 'Fire', 'Landslide', 'Medical Emergency', 'Building Collapse', 'Road Accident', 'Other'];
const STATUSES = ['Reported', 'Verified', 'In Progress', 'Resolved', 'Rejected'];
const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const emptyForm = () => ({ title: '', description: '', category: 'Fire', severity: 'High', location: '', latitude: '', longitude: '', peopleAffected: 0, contactNumber: '', district: '', state: '' });

export default function EmergencyManagement() {
  const [emergencies, setEmergencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ category: '', status: '', severity: '', search: '' });
  const [modal, setModal] = useState(false);
  const [selectedEmergency, setSelectedEmergency] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { fetchEmergencies(); }, [pagination.page, filters]);

  const fetchEmergencies = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page, limit: 15 });
      if (filters.category) params.set('category', filters.category);
      if (filters.status) params.set('status', filters.status);
      if (filters.severity) params.set('severity', filters.severity);
      if (filters.search.trim()) params.set('search', filters.search.trim());
      const { data } = await api.get(`/api/emergencies?${params}`);
      setEmergencies(data.emergencies || []);
      setPagination(current => ({ ...current, page: data.page || 1, pages: data.pages || 1, total: data.total || 0 }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load emergencies');
      setEmergencies([]);
    } finally { setLoading(false); }
  };

  const create = async event => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/api/emergencies', {
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        peopleAffected: Number(form.peopleAffected) || 0,
        status: 'Reported'
      });
      toast.success('Incident reported');
      setModal(false);
      setForm(emptyForm());
      setPagination(current => ({ ...current, page: 1 }));
      if (pagination.page === 1) fetchEmergencies();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to report incident'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (incident, status) => {
    try {
      await api.put(`/api/emergencies/${incident._id}`, { status });
      setEmergencies(current => current.map(item => item._id === incident._id ? { ...item, status } : item));
      toast.success('Status updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update status');
      fetchEmergencies();
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-0">Incident Management</h1>
          <p className="text-muted">Manage and coordinate emergency response incidents</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}><FaPlus /> New Incident</button>
      </div>

      <div className="card mb-3">
        <div className="card-body d-flex align-items-center gap-2 flex-wrap">
          <div className="input-group" style={{ flex: 1 }}>
            <FaSearch />
            <input className="form-control" placeholder="Search incidents..." value={filters.search}
              onChange={event => { setFilters(current => ({ ...current, search: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }} />
          </div>
          <select aria-label="Filter by category" className="form-control" value={filters.category} onChange={event => setFilters(current => ({ ...current, category: event.target.value }))}>
            <option value="">All Categories</option>{CATEGORIES.map(category => <option key={category}>{category}</option>)}
          </select>
          <select aria-label="Filter by severity" className="form-control" value={filters.severity} onChange={event => setFilters(current => ({ ...current, severity: event.target.value }))}>
            <option value="">All Severities</option>{SEVERITIES.map(severity => <option key={severity}>{severity}</option>)}
          </select>
          <select aria-label="Filter by status" className="form-control" value={filters.status} onChange={event => setFilters(current => ({ ...current, status: event.target.value }))}>
            <option value="">All Statuses</option>{STATUSES.map(status => <option key={status}>{status}</option>)}
          </select>
        </div>
      </div>

      {loading ? <div className="loading"><div className="spinner" /><p>Loading incidents...</p></div> : emergencies.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="empty-icon">🚨</div><h3>No incidents found</h3><p>Try another filter or report a new incident.</p></div></div>
      ) : (
        <div className="card">
          <div className="table-container">
            <table>
              <thead><tr><th>Category</th><th>Title</th><th>Location</th><th>Severity</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>{emergencies.map(incident => (
                <tr key={incident._id}>
                  <td><span className="badge bg-info">{incident.category}</span></td>
                  <td className="fw-semibold">{incident.title}</td>
                  <td className="text-sm">{incident.location}</td>
                  <td><span className={`badge bg-${incident.severity === 'Critical' ? 'critical' : incident.severity === 'High' ? 'warning' : 'secondary'}`}>{incident.severity}</span></td>
                  <td><select aria-label={`Status for ${incident.title}`} className="form-control form-control-sm" value={incident.status} onChange={event => updateStatus(incident, event.target.value)}>{STATUSES.map(status => <option key={status}>{status}</option>)}</select></td>
                  <td><button className="btn btn-sm btn-outline" onClick={() => setSelectedEmergency(incident)}><FaInfoCircle /> Details</button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          {pagination.pages > 1 && <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top">
            <button className="btn btn-sm btn-outline" disabled={pagination.page <= 1} onClick={() => setPagination(current => ({ ...current, page: current.page - 1 }))}>← Prev</button>
            <span>Page {pagination.page} of {pagination.pages} ({pagination.total} total)</span>
            <button className="btn btn-sm btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => setPagination(current => ({ ...current, page: current.page + 1 }))}>Next →</button>
          </div>}
        </div>
      )}

      {modal && <div className="modal-overlay" onClick={() => !saving && setModal(false)}>
        <form className="modal-content" onSubmit={create} onClick={event => event.stopPropagation()}>
          <div className="modal-header"><h3>New Incident</h3><button type="button" onClick={() => setModal(false)} className="btn btn-sm btn-outline" aria-label="Close"><FaTimes /></button></div>
          <div className="modal-body">
            <div className="form-group"><label htmlFor="incident-title">Title</label><input id="incident-title" className="form-control" required maxLength={200} value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="Incident title" /></div>
            <div className="form-group"><label htmlFor="incident-description">Description</label><textarea id="incident-description" className="form-control" rows={3} required maxLength={2000} value={form.description} onChange={event => setForm(current => ({ ...current, description: event.target.value }))} placeholder="Describe the incident" /></div>
            <div className="row">
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-category">Category</label><select id="incident-category" className="form-control" value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></div></div>
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-severity">Severity</label><select id="incident-severity" className="form-control" value={form.severity} onChange={event => setForm(current => ({ ...current, severity: event.target.value }))}>{SEVERITIES.map(severity => <option key={severity}>{severity}</option>)}</select></div></div>
            </div>
            <div className="form-group"><label htmlFor="incident-location">Location</label><input id="incident-location" className="form-control" required value={form.location} onChange={event => setForm(current => ({ ...current, location: event.target.value }))} placeholder="Village / district" /></div>
            <div className="row">
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-latitude">Latitude</label><input id="incident-latitude" className="form-control" type="number" required min={-90} max={90} step="any" value={form.latitude} onChange={event => setForm(current => ({ ...current, latitude: event.target.value }))} /></div></div>
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-longitude">Longitude</label><input id="incident-longitude" className="form-control" type="number" required min={-180} max={180} step="any" value={form.longitude} onChange={event => setForm(current => ({ ...current, longitude: event.target.value }))} /></div></div>
            </div>
            <div className="row">
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-people">People affected</label><input id="incident-people" className="form-control" type="number" min={0} value={form.peopleAffected} onChange={event => setForm(current => ({ ...current, peopleAffected: event.target.value }))} /></div></div>
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-contact">Contact number</label><input id="incident-contact" className="form-control" type="tel" value={form.contactNumber} onChange={event => setForm(current => ({ ...current, contactNumber: event.target.value }))} /></div></div>
            </div>
            <div className="row">
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-district">District</label><input id="incident-district" className="form-control" value={form.district} onChange={event => setForm(current => ({ ...current, district: event.target.value }))} /></div></div>
              <div className="col-md-6"><div className="form-group"><label htmlFor="incident-state">State</label><input id="incident-state" className="form-control" value={form.state} onChange={event => setForm(current => ({ ...current, state: event.target.value }))} /></div></div>
            </div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-outline" disabled={saving} onClick={() => setModal(false)}>Cancel</button><button type="submit" className="btn btn-success" disabled={saving}>{saving ? 'Reporting…' : 'Report Incident'}</button></div>
        </form>
      </div>}

      {selectedEmergency && <div className="modal-overlay" onClick={() => setSelectedEmergency(null)}>
        <section className="modal-content" role="dialog" aria-modal="true" aria-labelledby="incident-details-title" onClick={event => event.stopPropagation()}>
          <div className="modal-header"><h3 id="incident-details-title">Incident details</h3><button onClick={() => setSelectedEmergency(null)} className="btn btn-sm btn-outline" aria-label="Close"><FaTimes /></button></div>
          <div className="modal-body"><p><strong>{selectedEmergency.title}</strong></p><p>{selectedEmergency.description}</p><p>{selectedEmergency.category} · {selectedEmergency.severity} · {selectedEmergency.status}</p><p>{selectedEmergency.location}{selectedEmergency.district ? `, ${selectedEmergency.district}` : ''}{selectedEmergency.state ? `, ${selectedEmergency.state}` : ''}</p><p>Coordinates: {selectedEmergency.latitude}, {selectedEmergency.longitude}</p><p>People affected: {selectedEmergency.peopleAffected ?? 'Not reported'}</p><p>Reported: {new Date(selectedEmergency.createdAt).toLocaleString()}</p></div>
          <div className="modal-footer"><button className="btn btn-outline" onClick={() => setSelectedEmergency(null)}>Close</button></div>
        </section>
      </div>}
    </div>
  );
}
