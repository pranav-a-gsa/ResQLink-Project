import { useState, useEffect } from 'react';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { FaPlus, FaTimes, FaEdit, FaEye, FaTrash } from 'react-icons/fa';

const TYPES = ['Flood', 'Cyclone', 'Earthquake', 'Fire', 'Landslide', 'Medical Emergency', 'Building Collapse', 'Road Accident', 'General', 'Other'];

export default function AnnouncementManagement() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: '', message: '', category: 'General', status: 'Draft' });

  useEffect(() => { fetchAnnouncements(); }, []);

  const fetchAnnouncements = async () => {
    try {
      const { data } = await api.get('/api/announcements');
      setAnnouncements(data.announcements || []);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const create = async () => {
    if (!form.title.trim() || !form.message.trim()) {
      toast.error('Enter both a title and message before saving.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        message: form.message,
        category: form.category,
        status: form.status
      };
      if (editingId) await api.put(`/api/announcements/${editingId}`, payload);
      else await api.post('/api/announcements', payload);
      toast.success(editingId ? 'Announcement updated' : form.status === 'Draft' ? 'Draft saved' : 'Announcement published');
      setModal(false);
      setEditingId(null);
      setForm({ title: '', message: '', category: 'General', status: 'Draft' });
      fetchAnnouncements();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    finally { setSaving(false); }
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ title: '', message: '', category: 'General', status: 'Draft' });
    setModal(true);
  };

  const openEdit = announcement => {
    setEditingId(announcement._id);
    setForm({ title: announcement.title || '', message: announcement.message || '', category: announcement.category || 'General', status: announcement.status || (announcement.isActive === false ? 'Draft' : 'Published') });
    setModal(true);
  };

  const closeEditor = () => {
    if (saving) return;
    setModal(false);
    setEditingId(null);
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this announcement?')) return;
    try {
      await api.delete(`/api/announcements/${id}`);
      toast.success('Removed');
      fetchAnnouncements();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
        <p>Loading announcements...</p>
      </div>
    );
  }

  const draft = announcements.filter(a => a.status === 'Draft' || (!a.status && a.isActive === false));
  const published = announcements.filter(a => a.status === 'Published' || (!a.status && a.isActive !== false));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="mb-0">Announcements</h1>
          <p className="text-muted">Create and manage public announcements</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><FaPlus /> New Announcement</button>
      </div>

      <div className="row">
        <div className="col-md-6">
          <div className="card">
            <div className="card-body">
              <h3 className="mb-0 text-primary">Draft ({draft.length})</h3>
              <div className="list-group mt-2">
                {draft.map(a => (
                  <div className="list-group-item" key={a._id}>
                    <div className="d-flex w-100 justify-content-between">
                      <h6 className="mb-1">{a.title}</h6>
                      <span className="badge bg-secondary">Draft</span>
                    </div>
                    <p className="mb-1 small text-truncate">{(a.message || '').slice(0, 80)}...</p>
                    <div className="d-flex gap-1">
                      <button aria-label={`Edit ${a.title}`} title="Edit announcement" className="btn btn-sm btn-outline" onClick={() => openEdit(a)}><FaEdit /></button>
                      <button aria-label={`Delete ${a.title}`} title="Delete announcement" className="btn btn-sm btn-outline text-danger" onClick={() => remove(a._id)}><FaTrash /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <div className="card">
            <div className="card-body">
              <h3 className="mb-0 text-success">Published ({published.length})</h3>
              <div className="list-group mt-2">
                {published.map(a => (
                  <div className="list-group-item" key={a._id}>
                    <div className="d-flex w-100 justify-content-between">
                      <h6 className="mb-1">{a.title}</h6>
                      <span className="badge bg-success">Published</span>
                    </div>
                    <p className="mb-1 small text-truncate">{(a.message || '').slice(0, 80)}...</p>
                    <div className="d-flex gap-1">
                      <button aria-label={`View ${a.title}`} title="View announcement" className="btn btn-sm btn-outline" onClick={() => setViewing(a)}><FaEye /></button>
                      <button aria-label={`Delete ${a.title}`} title="Delete announcement" className="btn btn-sm btn-outline text-danger" onClick={() => remove(a._id)}><FaTrash /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={closeEditor}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Edit Announcement' : 'New Announcement'}</h3>
              <button type="button" aria-label="Close editor" onClick={closeEditor} className="btn btn-sm btn-outline"><FaTimes /></button>
            </div>
            <div className="modal-body">
              <div className="form-group"><label>Title</label><input className="form-control" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Announcement title" /></div>
              <div className="form-group"><label>Message</label><textarea className="form-control" rows={5} value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder="Write your announcement..." /></div>
              <div className="row">
                <div className="col-md-6"><div className="form-group"><label>Category</label><select className="form-control" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select></div></div>
                <div className="col-md-6"><div className="form-group"><label>Status</label><select className="form-control" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option>Draft</option><option>Published</option></select></div></div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" disabled={saving} onClick={closeEditor}>Cancel</button>
              <button type="button" className="btn btn-success" disabled={saving} onClick={create}>{saving ? 'Saving…' : editingId ? 'Save Changes' : form.status === 'Draft' ? 'Save Draft' : 'Publish'}</button>
            </div>
          </div>
        </div>
      )}

      {viewing && <div className="modal-overlay" onClick={() => setViewing(null)}><section className="modal-content" role="dialog" aria-modal="true" aria-labelledby="announcement-detail-title" onClick={e => e.stopPropagation()}>
        <div className="modal-header"><h3 id="announcement-detail-title">{viewing.title}</h3><button type="button" aria-label="Close announcement details" className="btn btn-sm btn-outline" onClick={() => setViewing(null)}><FaTimes /></button></div>
        <div className="modal-body"><p><strong>Status:</strong> {viewing.status || (viewing.isActive === false ? 'Draft' : 'Published')}</p><p><strong>Category:</strong> {viewing.category || 'General'}</p><p>{viewing.message}</p><p className="text-muted"><strong>Published:</strong> {viewing.publishedAt ? new Date(viewing.publishedAt).toLocaleString() : viewing.createdAt ? new Date(viewing.createdAt).toLocaleString() : 'Date unavailable'}</p></div>
        <div className="modal-footer"><button type="button" className="btn btn-outline" onClick={() => setViewing(null)}>Close</button></div>
      </section></div>}
    </div>
  );
}
