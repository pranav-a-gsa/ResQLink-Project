import { useEffect, useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { FaEye, FaEdit, FaPlus, FaTimes } from 'react-icons/fa';

const FACILITIES = ['Food', 'Water', 'Beds', 'Toilets', 'Medical Support', 'Electricity', 'Women & Children Area', 'Accessibility Support'];
const emptyCamp = () => ({ name: '', address: '', district: '', state: '', latitude: '', longitude: '', maxCapacity: 100, currentOccupancy: 0, contactPerson: '', phone: '', facilities: [], status: 'Active' });

export default function CampManagement() {
  const [camps, setCamps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ status: '', search: '' });
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => { fetchCamps(); }, [pagination.page, filters]);

  const fetchCamps = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page, limit: 15 });
      if (filters.status) params.set('status', filters.status);
      if (filters.search.trim()) params.set('search', filters.search.trim());
      const { data } = await api.get(`/api/camps?${params}`);
      setCamps(data.camps || []);
      setPagination(current => ({ ...current, page: data.page || 1, pages: data.pages || 1, total: data.total || 0 }));
    } catch (err) { toast.error(err.response?.data?.message || 'Could not load relief camps'); setCamps([]); }
    finally { setLoading(false); }
  };

  const saveCamp = async event => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    const payload = {
      name: editing.name.trim(), address: editing.address.trim(), district: editing.district.trim(), state: editing.state.trim(),
      latitude: Number(editing.latitude), longitude: Number(editing.longitude), maxCapacity: Number(editing.maxCapacity),
      currentOccupancy: Number(editing.currentOccupancy), contactPerson: editing.contactPerson.trim(), phone: editing.phone.trim(),
      facilities: editing.facilities, status: editing.status
    };
    try {
      if (editing._id) await api.put(`/api/camps/${editing._id}`, payload);
      else await api.post('/api/camps', payload);
      toast.success(editing._id ? 'Relief camp updated' : 'Relief camp created');
      setEditing(null);
      setPagination(current => ({ ...current, page: 1 }));
      if (pagination.page === 1) fetchCamps();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not save relief camp'); }
    finally { setSaving(false); }
  };

  const updateStatus = async (camp, status) => {
    try {
      const { data } = await api.put(`/api/camps/${camp._id}`, { status });
      setCamps(current => current.map(item => item._id === camp._id ? data : item));
      toast.success('Camp status updated');
    } catch (err) { toast.error(err.response?.data?.message || 'Could not update camp status'); fetchCamps(); }
  };

  const startEdit = camp => setEditing({
    ...camp,
    district: camp.district || '', state: camp.state || '', latitude: camp.latitude ?? '', longitude: camp.longitude ?? '',
    maxCapacity: camp.maxCapacity ?? 1, currentOccupancy: camp.currentOccupancy ?? 0, contactPerson: camp.contactPerson || '',
    phone: camp.phone || '', facilities: camp.facilities || []
  });

  return (
    <div>
      <div className="page-header"><div><h1 className="mb-0">Relief Camps</h1><p className="text-muted">Manage camp capacity, occupancy and available services</p></div><button className="btn btn-primary" onClick={() => setEditing(emptyCamp())}><FaPlus /> New Camp</button></div>

      <div className="card mb-3"><div className="card-body d-flex align-items-center gap-2 flex-wrap">
        <input aria-label="Search camps" type="search" className="form-control" placeholder="Search name, address or district..." value={filters.search} onChange={event => { setFilters(current => ({ ...current, search: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }} />
        <select aria-label="Filter camps by status" className="form-control" value={filters.status} onChange={event => { setFilters(current => ({ ...current, status: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }}><option value="">All statuses</option>{['Active', 'Nearly Full', 'Full', 'Closed'].map(status => <option key={status}>{status}</option>)}</select>
      </div></div>

      {loading ? <div className="loading"><div className="spinner" /><p>Loading camps...</p></div> : camps.length === 0 ? <div className="card"><div className="empty-state"><div className="empty-icon">🏕️</div><h3>No camps found</h3><p>Try another search or add a relief camp with verified capacity and services.</p></div></div> : <div className="card">
        <div className="table-container"><table><thead><tr><th>Name</th><th>Location</th><th>Occupancy</th><th>Available</th><th>Facilities</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{camps.map(camp => <tr key={camp._id}>
            <td className="fw-semibold">{camp.name}</td>
            <td className="text-sm">{[camp.district, camp.state].filter(Boolean).join(', ') || camp.address}</td>
            <td>{camp.currentOccupancy} / {camp.maxCapacity}</td>
            <td>{camp.availableSpace ?? Math.max(0, camp.maxCapacity - camp.currentOccupancy)}</td>
            <td className="text-sm">{camp.facilities?.join(', ') || 'Not listed'}</td>
            <td><select aria-label={`Status for ${camp.name}`} className="form-control form-control-sm" value={camp.status} onChange={event => updateStatus(camp, event.target.value)}>{!['Active', 'Closed'].includes(camp.status) && <option value={camp.status} disabled>{camp.status} · occupancy</option>}<option value="Active">Active</option><option value="Closed">Closed</option></select></td>
            <td><div className="d-flex gap-2"><button className="btn btn-sm btn-outline" onClick={() => setViewing(camp)}><FaEye /> View</button><button className="btn btn-sm btn-outline" onClick={() => startEdit(camp)}><FaEdit /> Edit</button></div></td>
          </tr>)}</tbody>
        </table></div>
        {pagination.pages > 1 && <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top"><button className="btn btn-sm btn-outline" disabled={pagination.page <= 1} onClick={() => setPagination(current => ({ ...current, page: current.page - 1 }))}>← Prev</button><span>Page {pagination.page} of {pagination.pages} ({pagination.total} total)</span><button className="btn btn-sm btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => setPagination(current => ({ ...current, page: current.page + 1 }))}>Next →</button></div>}
      </div>}

      {editing && <div className="modal-overlay" onClick={() => !saving && setEditing(null)}>
        <form className="modal-content" onSubmit={saveCamp} onClick={event => event.stopPropagation()}>
          <div className="modal-header"><h3>{editing._id ? `Edit ${editing.name}` : 'New Relief Camp'}</h3><button type="button" aria-label="Close" className="btn btn-sm btn-outline" onClick={() => setEditing(null)}><FaTimes /></button></div>
          <div className="modal-body">
            <div className="form-group"><label htmlFor="camp-name">Camp name</label><input id="camp-name" required maxLength={200} className="form-control" value={editing.name} onChange={event => setEditing(current => ({ ...current, name: event.target.value }))} /></div>
            <div className="form-group"><label htmlFor="camp-address">Address</label><input id="camp-address" required className="form-control" value={editing.address} onChange={event => setEditing(current => ({ ...current, address: event.target.value }))} /></div>
            <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="camp-district">District</label><input id="camp-district" required className="form-control" value={editing.district} onChange={event => setEditing(current => ({ ...current, district: event.target.value }))} /></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="camp-state">State</label><input id="camp-state" className="form-control" value={editing.state} onChange={event => setEditing(current => ({ ...current, state: event.target.value }))} /></div></div></div>
            <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="camp-lat">Latitude</label><input id="camp-lat" required type="number" min={-90} max={90} step="any" className="form-control" value={editing.latitude} onChange={event => setEditing(current => ({ ...current, latitude: event.target.value }))} /></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="camp-lng">Longitude</label><input id="camp-lng" required type="number" min={-180} max={180} step="any" className="form-control" value={editing.longitude} onChange={event => setEditing(current => ({ ...current, longitude: event.target.value }))} /></div></div></div>
            <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="camp-capacity">Maximum capacity</label><input id="camp-capacity" required type="number" min={1} className="form-control" value={editing.maxCapacity} onChange={event => setEditing(current => ({ ...current, maxCapacity: event.target.value }))} /></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="camp-occupancy">Current occupancy</label><input id="camp-occupancy" required type="number" min={0} max={editing.maxCapacity} className="form-control" value={editing.currentOccupancy} onChange={event => setEditing(current => ({ ...current, currentOccupancy: event.target.value }))} /></div></div></div>
            <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="camp-contact">Contact person</label><input id="camp-contact" className="form-control" value={editing.contactPerson} onChange={event => setEditing(current => ({ ...current, contactPerson: event.target.value }))} /></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="camp-phone">Phone</label><input id="camp-phone" type="tel" className="form-control" value={editing.phone} onChange={event => setEditing(current => ({ ...current, phone: event.target.value }))} /></div></div></div>
            <fieldset className="form-group"><legend>Facilities</legend><div className="d-flex flex-wrap gap-2">{FACILITIES.map(facility => <label key={facility} className="d-flex align-items-center gap-1"><input type="checkbox" checked={editing.facilities.includes(facility)} onChange={event => setEditing(current => ({ ...current, facilities: event.target.checked ? [...current.facilities, facility] : current.facilities.filter(item => item !== facility) }))} />{facility}</label>)}</div></fieldset>
            <div className="form-group"><label htmlFor="camp-status">Operational status</label><select id="camp-status" className="form-control" value={editing.status} onChange={event => setEditing(current => ({ ...current, status: event.target.value }))}><option value="Active">Active</option><option value="Closed">Closed</option></select><small className="text-secondary">Nearly Full and Full are calculated from occupancy.</small></div>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-outline" disabled={saving} onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="btn btn-success" disabled={saving}>{saving ? 'Saving…' : editing._id ? 'Save Changes' : 'Create Camp'}</button></div>
        </form>
      </div>}

      {viewing && <div className="modal-overlay" onClick={() => setViewing(null)}><section className="modal-content" role="dialog" aria-modal="true" aria-labelledby="camp-view-title" onClick={event => event.stopPropagation()}><div className="modal-header"><h3 id="camp-view-title">{viewing.name}</h3><button aria-label="Close" className="btn btn-sm btn-outline" onClick={() => setViewing(null)}><FaTimes /></button></div><div className="modal-body"><p><strong>Status:</strong> {viewing.status}</p><p><strong>Address:</strong> {viewing.address}, {viewing.district}{viewing.state ? `, ${viewing.state}` : ''}</p><p><strong>Coordinates:</strong> {viewing.latitude}, {viewing.longitude}</p><p><strong>Occupancy:</strong> {viewing.currentOccupancy} / {viewing.maxCapacity} ({viewing.availableSpace ?? Math.max(0, viewing.maxCapacity - viewing.currentOccupancy)} available)</p><p><strong>Facilities:</strong> {viewing.facilities?.join(', ') || 'Not listed'}</p><p><strong>Contact:</strong> {[viewing.contactPerson, viewing.phone].filter(Boolean).join(' · ') || 'Not listed'}</p></div><div className="modal-footer"><button className="btn btn-outline" onClick={() => setViewing(null)}>Close</button></div></section></div>}
    </div>
  );
}
