import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import { FaArrowLeft, FaEye, FaEyeSlash, FaExclamationTriangle } from 'react-icons/fa';
import ThemeToggle from '../../components/ThemeToggle';
import ResQLinkLogo from '../../components/ResQLinkLogo';

export default function RegisterPage() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '', confirmPassword: '', phone: '', role: 'citizen', location: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setFormData(current => ({ ...current, [e.target.name]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) return toast.error('Passwords do not match');
    if (formData.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      const { confirmPassword, ...registration } = formData;
      const user = await register(registration);
      toast.success('Registration successful!');
      navigate(`/${user.role}`, { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed. Please check your details and try again.');
    } finally { setLoading(false); }
  };

  return (
    <main className="register-page">
      <div className="auth-theme-control"><ThemeToggle /></div>
      <section className="register-shell">
        <aside className="register-aside">
          <Link to="/" className="register-back"><FaArrowLeft /> Back to ResQLink</Link>
          <ResQLinkLogo className="register-brandmark" markOnly />
          <span className="eyebrow">Connected response network</span>
          <h1>Help your community respond together.</h1>
          <p>Create a Citizen or Volunteer account. Administrators are provisioned through the existing secure process.</p>
          <div className="register-role-list"><span><b>01</b> Citizen — report and track requests</span><span><b>02</b> Volunteer — receive response assignments</span><span><b>03</b> Administrator — coordinate the network</span></div>
        </aside>
        <div className="register-form-panel">
          <div className="register-heading"><span className="eyebrow">Get started</span><h2>Create your account</h2><p>Register with your email and choose how you’ll participate.</p></div>
          <form onSubmit={handleSubmit}>
            <div className="form-group"><label htmlFor="register-name">Full name</label><input id="register-name" type="text" className="form-control" name="name" value={formData.name} onChange={handleChange} placeholder="Your name" autoComplete="name" required maxLength={100} /></div>
            <div className="form-group"><label htmlFor="register-email">Email address</label><input id="register-email" type="email" className="form-control" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" required /></div>
            <div className="form-row">
              <div className="form-group"><label htmlFor="register-password">Password</label><div className="register-password-wrap"><input id="register-password" type={showPassword ? 'text' : 'password'} className="form-control" name="password" value={formData.password} onChange={handleChange} placeholder="At least 6 characters" autoComplete="new-password" minLength={6} required /><button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <FaEyeSlash /> : <FaEye />}</button></div></div>
              <div className="form-group"><label htmlFor="register-confirm">Confirm password</label><div className="register-password-wrap"><input id="register-confirm" type={showConfirmPassword ? 'text' : 'password'} className="form-control" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="Re-enter password" autoComplete="new-password" required /><button type="button" className="password-toggle" onClick={() => setShowConfirmPassword(value => !value)} aria-label={showConfirmPassword ? 'Hide confirmation' : 'Show confirmation'}>{showConfirmPassword ? <FaEyeSlash /> : <FaEye />}</button></div></div>
            </div>
            <div className="form-row">
              <div className="form-group"><label htmlFor="register-phone">Phone number <span className="optional-label">Optional</span></label><input id="register-phone" type="tel" className="form-control" name="phone" value={formData.phone} onChange={handleChange} placeholder="Phone number" autoComplete="tel" /></div>
              <div className="form-group"><label htmlFor="register-role">Account type</label><select id="register-role" className="form-control" name="role" value={formData.role} onChange={handleChange}><option value="citizen">Citizen</option><option value="volunteer">Volunteer</option></select></div>
            </div>
            <div className="form-group"><label htmlFor="register-location">City or area <span className="optional-label">Optional</span></label><input id="register-location" type="text" className="form-control" name="location" value={formData.location} onChange={handleChange} placeholder="e.g. Patna, Bihar" autoComplete="address-level2" /></div>
            <p className="registration-note"><FaExclamationTriangle /> Administrator accounts cannot be created through public registration.</p>
            <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={loading}>{loading ? <><span className="btn-spinner" /> Creating account…</> : 'Create account'}</button>
          </form>
          <p className="register-signin">Already have an account? <Link to="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}
