import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { toast } from 'react-toastify';
import { FaSearch, FaUserMd, FaEdit, FaTimes } from 'react-icons/fa';

const SKILLS = ['First Aid', 'Medical Support', 'Rescue', 'Food Distribution', 'Transportation', 'Communication', 'Shelter Management', 'Technical Support', 'General Volunteer'];
const AVAILABILITIES = ['Available', 'Assigned', 'Busy', 'Offline'];

export default function VolunteerManagement() {
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [filters, setFilters] = useState({ availability: '', skill: '', isActive: '', search: '' });
  const [editing, setEditing] = useState(null);

  useEffect(() => { fetchVolunteers(); }, [pagination.page, filters]);

  const fetchVolunteers = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: pagination.page, limit: 15 });
      if (filters.availability) params.set('availability', filters.availability);
      if (filters.skill) params.set('skill', filters.skill);
      if (filters.isActive) params.set('isActive', filters.isActive);
      if (filters.search.trim()) params.set('search', filters.search.trim());
      const { data } = await api.get(`/api/volunteers?${params}`);
      setVolunteers(data.volunteers || []);
      setPagination(current => ({ ...current, page: data.page || 1, pages: data.pages || 1, total: data.total || 0 }));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not load volunteer profiles');
      setVolunteers([]);
    } finally { setLoading(false); }
  };

  const saveProfile = async event => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.put(`/api/volunteers/${editing._id}`, {
        skills: editing.skills,
        location: editing.location,
        latitude: editing.latitude === '' ? undefined : Number(editing.latitude),
        longitude: editing.longitude === '' ? undefined : Number(editing.longitude),
        experience: editing.experience,
        isActive: editing.isActive
      });
      toast.success('Volunteer profile updated');
      setEditing(null);
      fetchVolunteers();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not update volunteer profile'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <div className="page-header">
        <div><h1 className="mb-0">Volunteer Coordination</h1><p className="text-muted">Manage volunteer skills, availability and active profiles</p></div>
        <Link className="btn btn-primary" to="/register"><FaUserMd /> Volunteer registration</Link>
      </div>

      <div className="card mb-3"><div className="card-body d-flex align-items-center gap-2 flex-wrap">
        <div className="input-group" style={{ flex: 1 }}><FaSearch /><input aria-label="Search volunteers" className="form-control" placeholder="Search name or location..." value={filters.search} onChange={event => { setFilters(current => ({ ...current, search: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }} /></div>
        <select aria-label="Filter by availability" className="form-control" value={filters.availability} onChange={event => { setFilters(current => ({ ...current, availability: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }}><option value="">All availability</option>{AVAILABILITIES.map(value => <option key={value}>{value}</option>)}</select>
        <select aria-label="Filter by profile status" className="form-control" value={filters.isActive} onChange={event => { setFilters(current => ({ ...current, isActive: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }}><option value="">All profile statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>
        <select aria-label="Filter by skill" className="form-control" value={filters.skill} onChange={event => { setFilters(current => ({ ...current, skill: event.target.value })); setPagination(current => ({ ...current, page: 1 })); }}><option value="">All skills</option>{SKILLS.map(value => <option key={value}>{value}</option>)}</select>
      </div></div>

      {loading ? <div className="loading"><div className="spinner" /><p>Loading volunteers...</p></div> : volunteers.length === 0 ? (
        <div className="card"><div className="empty-state"><div className="empty-icon">👥</div><h3>No volunteer profiles found</h3><p>Registered volunteers appear here after setting up their volunteer profile.</p><Link to="/register" className="btn btn-outline mt-2">Volunteer registration</Link></div></div>
      ) : <div className="card">
        <div className="table-container"><table><thead><tr><th>Name</th><th>Profile</th><th>Skills</th><th>Location</th><th>Availability</th><th>Completed</th><th>Actions</th></tr></thead>
          <tbody>{volunteers.map(profile => <tr key={profile._id}>
            <td className="fw-semibold">{profile.user?.name || '—'}</td>
            <td><span className={`badge bg-${profile.isActive ? 'success' : 'secondary'}`}>{profile.isActive ? 'Active' : 'Inactive'}</span></td>
            <td className="text-sm">{profile.skills?.join(', ') || '—'}</td>
            <td className="text-sm">{profile.location || '—'}</td>
            <td><span className="badge bg-secondary">{profile.availability}</span></td>
            <td>{profile.completedAssignments ?? 0}</td>
            <td><button className="btn btn-sm btn-outline" onClick={() => setEditing({ ...profile, skills: profile.skills || [], location: profile.location || '', latitude: profile.latitude ?? '', longitude: profile.longitude ?? '', experience: profile.experience || '', isActive: profile.isActive !== false })}><FaEdit /> Edit</button></td>
          </tr>)}</tbody>
        </table></div>
        {pagination.pages > 1 && <div className="d-flex justify-content-between align-items-center mt-3 pt-3 border-top"><button className="btn btn-sm btn-outline" disabled={pagination.page <= 1} onClick={() => setPagination(current => ({ ...current, page: current.page - 1 }))}>← Prev</button><span>Page {pagination.page} of {pagination.pages} ({pagination.total} total)</span><button className="btn btn-sm btn-outline" disabled={pagination.page >= pagination.pages} onClick={() => setPagination(current => ({ ...current, page: current.page + 1 }))}>Next →</button></div>}
      </div>}

      {editing && <div className="modal-overlay" onClick={() => !saving && setEditing(null)}>
        <form className="modal-content" onSubmit={saveProfile} onClick={event => event.stopPropagation()}>
          <div className="modal-header"><h3>Edit {editing.user?.name || 'volunteer'} profile</h3><button type="button" aria-label="Close" className="btn btn-sm btn-outline" onClick={() => setEditing(null)}><FaTimes /></button></div>
          <div className="modal-body">
            <fieldset className="form-group"><legend>Skills</legend><div className="d-flex flex-wrap gap-2">{SKILLS.map(skill => <label key={skill} className="d-flex align-items-center gap-1"><input type="checkbox" checked={editing.skills.includes(skill)} onChange={event => setEditing(current => ({ ...current, skills: event.target.checked ? [...current.skills, skill] : current.skills.filter(item => item !== skill) }))} />{skill}</label>)}</div></fieldset>
            <div className="form-group"><label htmlFor="volunteer-location">Location</label><input id="volunteer-location" className="form-control" value={editing.location} onChange={event => setEditing(current => ({ ...current, location: event.target.value }))} /></div>
            <div className="row"><div className="col-md-6"><div className="form-group"><label htmlFor="volunteer-latitude">Latitude</label><input id="volunteer-latitude" type="number" min={-90} max={90} step="any" className="form-control" value={editing.latitude} onChange={event => setEditing(current => ({ ...current, latitude: event.target.value }))} /></div></div><div className="col-md-6"><div className="form-group"><label htmlFor="volunteer-longitude">Longitude</label><input id="volunteer-longitude" type="number" min={-180} max={180} step="any" className="form-control" value={editing.longitude} onChange={event => setEditing(current => ({ ...current, longitude: event.target.value }))} /></div></div></div>
            <div className="form-group"><label htmlFor="volunteer-experience">Experience</label><textarea id="volunteer-experience" className="form-control" maxLength={500} rows={3} value={editing.experience} onChange={event => setEditing(current => ({ ...current, experience: event.target.value }))} /></div>
            <label className="d-flex align-items-center gap-2"><input type="checkbox" checked={editing.isActive} onChange={event => setEditing(current => ({ ...current, isActive: event.target.checked }))} />Active profile</label>
          </div>
          <div className="modal-footer"><button type="button" className="btn btn-outline" disabled={saving} onClick={() => setEditing(null)}>Cancel</button><button type="submit" className="btn btn-success" disabled={saving}>{saving ? 'Saving…' : 'Save Profile'}</button></div>
        </form>
      </div>}
    </div>
  );
}
