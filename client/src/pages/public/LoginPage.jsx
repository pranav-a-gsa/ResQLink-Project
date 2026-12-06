import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';
import {
  FaLock, FaEnvelope, FaEye, FaEyeSlash, FaArrowRight, FaMapMarkerAlt,
  FaExclamationTriangle, FaShieldAlt, FaUsers
} from 'react-icons/fa';
import ThemeToggle from '../../components/ThemeToggle';
import ResQLinkLogo from '../../components/ResQLinkLogo';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@resqlink.demo', tone: 'admin' },
  { role: 'Citizen', email: 'citizen@resqlink.demo', tone: 'citizen' },
  { role: 'Volunteer', email: 'volunteer@resqlink.demo', tone: 'volunteer' },
];
const DEMO_PASSWORD = 'demo1234';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [selectedDemo, setSelectedDemo] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const errs = {};
    if (!email.trim()) errs.email = 'Email is required';
    else if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = 'Enter a valid email address';
    if (!password) errs.password = 'Password is required';
    else if (password.length < 6) errs.password = 'Password must be at least 6 characters';
    return errs;
  };

  // Clear error as soon as the user starts typing
  const handleEmailChange = (e) => {
    const val = e.target.value;
    setEmail(val);
    setSelectedDemo('');
    setErrors(prev => ({ ...prev, email: '' }));
  };

  const handlePasswordChange = (e) => {
    const val = e.target.value;
    setPassword(val);
    setSelectedDemo('');
    setErrors(prev => ({ ...prev, password: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setTimeout(() => {
        const focusTarget = Object.keys(errs)[0] === 'email' ? 'login-email' : 'login-password';
        const el = document.getElementById(focusTarget);
        if (el) el.focus();
      }, 10);
      return;
    }

    setLoading(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(`/${user.role}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  // Clear the submit error as soon as the user starts interacting
  const handleEmailBlur = () => {
    setErrors(prev => ({ ...prev, submit: '' }));
  };

  const handlePasswordBlur = () => {
    setErrors(prev => ({ ...prev, submit: '' }));
  };

  const useDemoAccount = (account) => {
    setEmail(account.email);
    setPassword(DEMO_PASSWORD);
    setShowPassword(false);
    setSelectedDemo(account.role);
    setErrors({});
  };

  return (
    <div className="login-page">
      <div className="auth-theme-control"><ThemeToggle /></div>
      <div className="login-wrapper">
        <div className="login-left">
          <div className="login-brand">
            <ResQLinkLogo className="login-logo" markOnly />
            <div>
              <h1>ResQLink</h1>
              <p className="tagline">Smart Emergency Response &amp; Relief Coordination</p>
            </div>
          </div>
          <p className="login-intro">
            In an emergency, every second counts. ResQLink connects you directly to
            rescuers, volunteers, and relief teams — fast, secure, and free.
          </p>
          <div className="role-intro"><strong>One secure sign in for every role</strong><span>Citizen · Volunteer · Administrator</span><small>Your account’s verified role determines the dashboard and access you receive.</small></div>
          <div className="login-trust">
            <div className="trust-item">
              <FaShieldAlt />
              <span>Verified response networks</span>
            </div>
            <div className="trust-item">
              <FaUsers />
              <span>Volunteers &amp; teams ready nearby</span>
            </div>
            <div className="trust-item">
              <FaMapMarkerAlt />
              <span>Location-aware emergency routing</span>
            </div>
          </div>
        </div>

        <div className="login-right">
          <div className="login-card">
            <div className="login-header">
              <ResQLinkLogo className="mobile-login-brand" />
              <h2 className="login-title">Sign in to ResQLink</h2>
              <p className="login-subtitle">Access your emergency response account</p>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-group">
                <label htmlFor="login-email">Email Address</label>
                <div className="input-wrapper">
                  <FaEnvelope />
                  <input
                    id="login-email"
                    type="email"
                    className={`form-control ${errors.email ? 'input-error' : ''}`}
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="you@example.com"
                    autoComplete="email"
                    onBlur={handleEmailBlur}
                  />
                </div>
                {errors.email && <span className="input-error-msg">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="login-password">Password</label>
                <div className="input-wrapper">
                  <FaLock />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-control ${errors.password ? 'input-error' : ''}`}
                    value={password}
                    onChange={handlePasswordChange}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    onBlur={handlePasswordBlur}
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <FaEyeSlash /> : <FaEye />}
                  </button>
                </div>
                {errors.password && <span className="input-error-msg">{errors.password}</span>}
              </div>

              {errors.submit && (
                <div className="form-error">
                  <FaExclamationTriangle />
                  {errors.submit}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="btn-spinner" />
                    Signing in...
                  </>
                ) : (
                  <>Sign In <FaArrowRight /></>
                )}
              </button>
            </form>

            <div className="login-footer">
              <Link to="/register" className="login-link">
                <span>Don't have an account?</span> <span className="create-one">Create one</span>
              </Link>
            </div>

            <section className="demo-section" aria-labelledby="demo-accounts-title">
              <div className="demo-section-heading">
                <h3 id="demo-accounts-title">Demo Accounts</h3>
                <span>Local testing</span>
              </div>
              <div className="demo-account-grid">
                {DEMO_ACCOUNTS.map((account) => (
                  <div className={`demo-account-card ${account.tone}${selectedDemo === account.role ? ' selected' : ''}`} key={account.role}>
                    <strong>{account.role}</strong>
                    <span className="demo-account-email" title={account.email}>{account.email}</span>
                    <button
                      type="button"
                      className="demo-use-button"
                      onClick={() => useDemoAccount(account)}
                      aria-pressed={selectedDemo === account.role}
                      aria-label={`Use ${account.role} demo account`}
                    >
                      {selectedDemo === account.role ? 'Selected' : 'Use account'}
                    </button>
                  </div>
                ))}
              </div>
              <p className="demo-selection" aria-live="polite">{selectedDemo ? `${selectedDemo} account filled. Click Sign In to continue.` : 'Select an account to fill the form. You will not be signed in automatically.'}</p>
            </section>

          </div>
        </div>
      </div>
    </div>
  );
}
