import { useEffect, useState } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { FaPlus, FaTimes, FaSearch, FaDownload, FaTrash, FaEdit, FaEye } from 'react-icons/fa';
import CategoryLabel from '../../components/CategoryLabel';

const CATEGORIES = ['Food', 'Water', 'Medicine', 'Clothing', 'Blankets', 'Rescue Equipment', 'Hygiene Kits', 'Fuel', 'Other'];
const STATUSES = ['Available', 'Low Stock', 'Out of Stock'];
const emptyResource = () => ({ name: '', category: 'Food', quantity: 1, unit: 'kg', storageLocation: '', minimumStockLevel: 0 });
const statusColor = status => status === 'Available' ? 'success' : status === 'Low Stock' ? 'warning' : 'danger';
const csvCell = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';

export default function ResourceInventory() {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ category: '', status: '', search: '' });
  const [modal, setModal] = useState(null);
  const [viewing, setViewing] = useState(null);

  useEffect(() => { fetchResources(); }, [pagination.page, filters.category, filters.status, filters.search]);

  const fetchResources = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page, limit: 15 });
      if (filters.category) params.set('category', filters.category);
      if (filters.status) params.set('status', filters.status);
      if (filters.search.trim()) params.set('search', filters.search.trim());
      const { data } = await api.get('/api/resources?' + params);
      setResources(data.resources || []);
      setPagination(current => ({ ...current, page: data.page, pages: data.pages, total: data.total }));
      setError('');
    } catch (err) {
      console.error('Failed to load inventory:', err);
      setError(err.response?.data?.message || 'Inventory could not be loaded. Please try again.');
    } finally { setLoading(false); }
  };

  const saveResource = async () => {
    if (!modal) return;
    const payload = {
      name: modal.name.trim(),
      category: modal.category,
      quantity: Number(modal.quantity),
      unit: modal.unit.trim(),
      storageLocation: (modal.storageLocation || '').trim(),
      minimumStockLevel: Number(modal.minimumStockLevel)
    };
    if (!payload.name || !payload.unit || !Number.isFinite(payload.quantity) || payload.quantity < 0 || !Number.isFinite(payload.minimumStockLevel) || payload.minimumStockLevel < 0) {
      toast.error('Enter a name, unit, and valid non-negative quantities.');
      return;
    }
    setSaving(true);
    try {
      if (modal._id) await api.put('/api/resources/' + modal._id, payload);
      else await api.post('/api/resources', payload);
      toast.success(modal._id ? 'Inventory updated' : 'Resource added');
      setModal(null);
      await fetchResources();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not save this resource'); }
    finally { setSaving(false); }
  };

  const remove = async id => {
    if (!window.confirm('Delete this resource? Existing distribution history will remain.')) return;
    try {
      await api.delete('/api/resources/' + id);
      toast.success('Resource removed');
      await fetchResources();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not remove this resource'); }
  };

  const exportCsv = () => {
    const rows = [
      ['Name', 'Category', 'Quantity', 'Unit', 'Storage location', 'Status'],
      ...resources.map(r => [r.name, r.category, r.quantity, r.unit, r.storageLocation, r.status])
    ];
    const blob = new Blob([rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resqlink-inventory.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="mb-0">Resource Inventory</h1><p className="text-muted">Track available stock and low-stock levels</p></div>
        <button type="button" className="btn btn-primary" onClick={() => setModal(emptyResource())}><FaPlus /> Add Resource</button>
      </div>

      <div className="card mb-3"><div className="card-body d-flex align-items-center gap-2 flex-wrap">
        <div className="input-group" style={{ flex: 1 }}><FaSearch /><input className="form-control" aria-label="Search resources" placeholder="Search name or storage location" value={filters.search} onChange={e => { setFilters({ ...filters, search: e.target.value }); setPagination(p => ({ ...p, page: 1 })); }} /></div>
        <select className="form-control" aria-label="Filter by category" value={filters.category} onChange={e => { setFilters({ ...filters, category: e.target.value }); setPagination(p => ({ ...p, page: 1 })); }}><option value="">All categories</option>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select>
        <select className="form-control" aria-label="Filter by stock status" value={filters.status} onChange={e => { setFilters({ ...filters, status: e.target.value }); setPagination(p => ({ ...p, page: 1 })); }}><option value="">All stock statuses</option>{STATUSES.map(status => <option key={status}>{status}</option>)}</select>
        <button type="button" className="btn btn-outline" onClick={exportCsv} disabled={!resources.length}><FaDownload /> Export current page</button>
      </div></div>

      {error && <div className="alert alert-danger" role="alert">{error} <button type="button" className="btn btn-sm btn-outline" onClick={fetchResources}>Retry</button></div>}
      {loading ? <div className="loading"><div className="spinner"></div><p>Loading inventory...</p></div> : resources.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="empty-icon">📦</div><h3>No resources found</h3><p>{filters.search || filters.category || filters.status ? 'Try changing your filters.' : 'Add a resource to start tracking relief stock.'}</p></div></div>
      ) : (
        <div className="card"><div className="table-container"><table><thead><tr><th>Name</th><th>Category</th><th>Quantity</th><th>Storage location</th><th>Stock status</th><th>Actions</th></tr></thead>
          <tbody>{resources.map(resource => <tr key={resource._id}>
            <td className="fw-semibold">{resource.name}</td><td><CategoryLabel category={resource.category} /></td>
            <td>{resource.quantity} {resource.unit}{resource.minimumStockLevel > 0 && <small className="d-block text-muted">Minimum {resource.minimumStockLevel}</small>}</td>
            <td>{resource.storageLocation || '—'}</td>
            <td><span className={'badge bg-' + statusColor(resource.status)}>{resource.status}</span></td>
            <td><div className="d-flex gap-1"><button type="button" className="btn btn-sm btn-outline" aria-label={'View ' + resource.name} onClick={() => setViewing(resource)}><FaEye /> View</button><button type="button" className="btn btn-sm btn-outline" aria-label={'Edit ' + resource.name} onClick={() => setModal({ ...resource, minimumStockLevel: resource.minimumStockLevel || 0 })}><FaEdit /> Edit</button><button type="button" className="btn btn-sm btn-outline text-danger" aria-label={'Delete ' + resource.name} onClick={() => remove(resource._id)}><FaTrash /> Delete</button></div></td>
          </tr>)}</tbody>
        </table></div>
        {pagination.pages > 1 && <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top"><button type="button" className="btn btn-sm btn-outline" disabled={pagination.page <= 1} onClick={() => setPagination(p => ({ ...p, page: p.page - 1 }))}>← Previous</button><span>Page {pagination.page} of {pagination.pages} · {pagination.total} resources</span><button type="button" className="btn btn-sm btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => setPagination(p => ({ ...p, page: p.page + 1 }))}>Next →</button></div>}
        </div>
      )}

      {modal && <div className="modal-overlay" onClick={() => !saving && setModal(null)}><div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="resource-modal-title" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h3 id="resource-modal-title">{modal._id ? 'Edit Resource' : 'Add Resource'}</h3><button type="button" aria-label="Close" onClick={() => setModal(null)} className="btn btn-sm btn-outline"><FaTimes /></button></div>
        <div className="modal-body">
          <div className="form-group"><label htmlFor="resource-name">Name</label><input id="resource-name" required className="form-control" value={modal.name} onChange={e => setModal({ ...modal, name: e.target.value })} /></div>
          <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="resource-category">Category</label><select id="resource-category" className="form-control" value={modal.category} onChange={e => setModal({ ...modal, category: e.target.value })}>{CATEGORIES.map(category => <option key={category}>{category}</option>)}</select></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="resource-quantity">Quantity</label><input id="resource-quantity" className="form-control" type="number" min="0" step="any" required value={modal.quantity} onChange={e => setModal({ ...modal, quantity: e.target.value })} /></div></div></div>
          <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="resource-unit">Unit</label><input id="resource-unit" required className="form-control" value={modal.unit} placeholder="kg, box, bottle" onChange={e => setModal({ ...modal, unit: e.target.value })} /></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="resource-minimum">Low-stock threshold</label><input id="resource-minimum" className="form-control" type="number" min="0" step="any" value={modal.minimumStockLevel} onChange={e => setModal({ ...modal, minimumStockLevel: e.target.value })} /></div></div></div>
          <div className="form-group"><label htmlFor="resource-location">Storage location</label><input id="resource-location" className="form-control" value={modal.storageLocation || ''} onChange={e => setModal({ ...modal, storageLocation: e.target.value })} /></div>
          <p className="text-muted small mb-0">Stock status is calculated from quantity and the low-stock threshold.</p>
        </div><div className="modal-footer"><button type="button" className="btn btn-outline" disabled={saving} onClick={() => setModal(null)}>Cancel</button><button type="button" className="btn btn-success" disabled={saving} onClick={saveResource}>{saving ? 'Saving…' : modal._id ? 'Save Changes' : 'Add Resource'}</button></div>
      </div></div>}

      {viewing && <div className="modal-overlay" onClick={() => setViewing(null)}><section className="modal-content" role="dialog" aria-modal="true" aria-labelledby="resource-view-title" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h3 id="resource-view-title">{viewing.name}</h3><button type="button" aria-label="Close resource details" className="btn btn-sm btn-outline" onClick={() => setViewing(null)}><FaTimes /></button></div>
        <div className="modal-body"><p><strong>Category:</strong> <CategoryLabel category={viewing.category} /></p><p><strong>Quantity:</strong> {viewing.quantity} {viewing.unit}</p><p><strong>Low-stock threshold:</strong> {viewing.minimumStockLevel || 0} {viewing.unit}</p><p><strong>Status:</strong> <span className={'badge bg-' + statusColor(viewing.status)}>{viewing.status}</span></p><p><strong>Storage location:</strong> {viewing.storageLocation || 'Not listed'}</p><p><strong>Last updated:</strong> {viewing.updatedAt ? new Date(viewing.updatedAt).toLocaleString() : 'Date unavailable'}</p></div>
        <div className="modal-footer"><button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button></div>
      </section></div>}
    </div>
  );
}
