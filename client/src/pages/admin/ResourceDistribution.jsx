import { useEffect, useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { FaPlus, FaTimes, FaSearch, FaEye } from 'react-icons/fa';
import CategoryLabel from '../../components/CategoryLabel';

const blankDistribution = () => ({ resourceId: '', quantityDistributed: 1, destination: '', emergencyArea: '', notes: '' });

export default function ResourceDistribution() {
  const [distributions, setDistributions] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);

  useEffect(() => { fetchDistributions(); }, [pagination.page, search]);
  useEffect(() => { fetchResources(); }, []);

  const fetchDistributions = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page, limit: 20 });
      if (search.trim()) params.set('search', search.trim());
      const { data } = await api.get('/api/distributions?' + params);
      setDistributions(data.distributions || []);
      setPagination(current => ({ ...current, page: data.page, pages: data.pages, total: data.total }));
      setError('');
    } catch (err) {
      console.error('Failed to load distributions:', err);
      setError(err.response?.data?.message || 'Distribution history could not be loaded.');
    } finally { setLoading(false); }
  };

  const fetchResources = async () => {
    try {
      const { data } = await api.get('/api/resources?limit=100');
      setResources((data.resources || []).filter(resource => resource.quantity > 0));
    } catch (err) { console.error('Failed to load resources for distribution:', err); }
  };

  const create = async () => {
    const amount = Number(modal?.quantityDistributed);
    if (!modal?.resourceId || !modal.destination.trim() || !Number.isFinite(amount) || amount < 1) {
      toast.error('Choose a resource and enter a quantity of at least 1 and a destination.');
      return;
    }
    const resource = resources.find(item => item._id === modal.resourceId);
    if (!resource || amount > resource.quantity) {
      toast.error('Quantity exceeds the available stock.');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/distributions', {
        resourceId: modal.resourceId,
        quantityDistributed: amount,
        destination: modal.destination.trim(),
        emergencyArea: modal.emergencyArea.trim(),
        notes: modal.notes.trim()
      });
      toast.success('Distribution recorded and inventory updated');
      setModal(null);
      await Promise.all([fetchDistributions(), fetchResources()]);
    } catch (err) { toast.error(err.response?.data?.message || 'Could not record distribution'); }
    finally { setSaving(false); }
  };

  const selectedResource = resources.find(item => item._id === modal?.resourceId);

  return (
    <div>
      <div className="page-header"><div><h1 className="mb-0">Resource Distribution</h1><p className="text-muted">Record deliveries and review persisted distribution history</p></div><button type="button" className="btn btn-primary" onClick={() => setModal(blankDistribution())} disabled={!resources.length}><FaPlus /> New Distribution</button></div>
      {!resources.length && <div className="alert alert-info">No stock is currently available to distribute.</div>}
      <div className="card mb-3"><div className="card-body"><div className="input-group"><FaSearch /><input className="form-control" aria-label="Search distribution history" placeholder="Search resource or destination" value={search} onChange={e => { setSearch(e.target.value); setPagination(p => ({ ...p, page: 1 })); }} /></div></div></div>
      {error && <div className="alert alert-danger" role="alert">{error} <button type="button" className="btn btn-sm btn-outline" onClick={fetchDistributions}>Retry</button></div>}
      {loading ? <div className="loading"><div className="spinner"></div><p>Loading distribution history...</p></div> : distributions.length === 0 ? <div className="card"><div className="empty-state"><div className="empty-icon">📦</div><h3>No distributions found</h3><p>{search ? 'Try a different search.' : 'Record a distribution to begin the history.'}</p></div></div> : (
        <div className="card"><div className="table-container"><table><thead><tr><th>Resource</th><th>Quantity</th><th>Remaining after</th><th>Destination</th><th>Emergency area</th><th>Date</th><th>Details</th></tr></thead><tbody>
          {distributions.map(item => <tr key={item._id}><td><div>{item.resource?.name || 'Resource unavailable'}</div>{item.resource?.category && <CategoryLabel category={item.resource.category} className="text-muted small" />}</td><td>{item.quantityDistributed} {item.resource?.unit || ''}</td><td>{item.remainingQuantity ?? '—'} {item.remainingQuantity != null ? item.resource?.unit || '' : ''}</td><td>{item.destination}</td><td>{item.emergencyArea || item.reliefCamp?.name || '—'}</td><td>{new Date(item.distributionDate).toLocaleDateString()}</td><td><button type="button" className="btn btn-sm btn-outline" onClick={() => setSelected(item)} aria-label={'View distribution to ' + item.destination}><FaEye /> View</button></td></tr>)}
        </tbody></table></div>
        {pagination.pages > 1 && <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top"><button type="button" className="btn btn-sm btn-outline" disabled={pagination.page <= 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>← Previous</button><span>Page {pagination.page} of {pagination.pages} · {pagination.total} distributions</span><button type="button" className="btn btn-sm btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>Next →</button></div>}</div>
      )}

      {modal && <div className="modal-overlay" onClick={() => !saving && setModal(null)}><div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="distribution-modal-title" onClick={e => e.stopPropagation()}><div className="modal-header"><h3 id="distribution-modal-title">New Distribution</h3><button type="button" aria-label="Close" className="btn btn-sm btn-outline" onClick={() => setModal(null)}><FaTimes /></button></div>
        <div className="modal-body"><div className="form-group"><label htmlFor="distribution-resource">Resource</label><select id="distribution-resource" className="form-control" value={modal.resourceId} onChange={e => setModal({ ...modal, resourceId: e.target.value })}><option value="">Choose available stock</option>{resources.map(resource => <option key={resource._id} value={resource._id}>{resource.name} · {resource.category} · {resource.quantity} {resource.unit}</option>)}</select></div>
          {selectedResource && <p className="small text-muted"><CategoryLabel category={selectedResource.category} /> · {selectedResource.quantity} {selectedResource.unit} available</p>}
          <div className="form-group"><label htmlFor="distribution-quantity">Quantity</label><input id="distribution-quantity" className="form-control" type="number" min="1" step="any" max={selectedResource?.quantity} required value={modal.quantityDistributed} onChange={e => setModal({ ...modal, quantityDistributed: e.target.value })} /></div>
          <div className="form-group"><label htmlFor="distribution-destination">Destination / recipient</label><input id="distribution-destination" className="form-control" required value={modal.destination} onChange={e => setModal({ ...modal, destination: e.target.value })} placeholder="Relief camp or recipient" /></div>
          <div className="form-group"><label htmlFor="distribution-area">Emergency area</label><input id="distribution-area" className="form-control" value={modal.emergencyArea} onChange={e => setModal({ ...modal, emergencyArea: e.target.value })} placeholder="Optional district or area" /></div>
          <div className="form-group"><label htmlFor="distribution-notes">Notes</label><textarea id="distribution-notes" className="form-control" rows="2" maxLength="500" value={modal.notes} onChange={e => setModal({ ...modal, notes: e.target.value })} /></div>
        </div><div className="modal-footer"><button type="button" className="btn btn-outline" disabled={saving} onClick={() => setModal(null)}>Cancel</button><button type="button" className="btn btn-success" disabled={saving || !resources.length} onClick={create}>{saving ? 'Saving…' : 'Record Distribution'}</button></div></div></div>}
      {selected && <div className="modal-overlay" onClick={() => setSelected(null)}><div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="distribution-detail-title" onClick={e => e.stopPropagation()}><div className="modal-header"><h3 id="distribution-detail-title">Distribution details</h3><button type="button" aria-label="Close" className="btn btn-sm btn-outline" onClick={() => setSelected(null)}><FaTimes /></button></div><div className="modal-body"><p><strong>Resource:</strong> {selected.resource?.name || 'Resource unavailable'} {selected.resource?.category && <CategoryLabel category={selected.resource.category} />}</p><p><strong>Quantity:</strong> {selected.quantityDistributed} {selected.resource?.unit || ''}</p><p><strong>Remaining after:</strong> {selected.remainingQuantity ?? '—'} {selected.remainingQuantity != null ? selected.resource?.unit || '' : ''}</p><p><strong>Destination:</strong> {selected.destination}</p><p><strong>Emergency area:</strong> {selected.emergencyArea || '—'}</p><p><strong>Distributed:</strong> {new Date(selected.distributionDate).toLocaleString()}</p><p><strong>Recorded by:</strong> {selected.distributedBy?.name || '—'}</p><p><strong>Notes:</strong> {selected.notes || '—'}</p></div></div></div>}
    </div>
  );
}
