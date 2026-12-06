import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { FaArrowRight, FaBullhorn, FaCampground, FaExclamationTriangle, FaHandHoldingHeart, FaMapMarkedAlt, FaShieldAlt, FaUsers } from 'react-icons/fa';
import ThemeToggle from '../../components/ThemeToggle';
import ResQLinkLogo from '../../components/ResQLinkLogo';

const steps = [
  { icon: <FaExclamationTriangle />, title: 'Citizen reports', text: 'Share what happened and where help is needed.' },
  { icon: <FaShieldAlt />, title: 'Admin coordinates', text: 'Response teams review reports and coordinate available support.' },
  { icon: <FaHandHoldingHeart />, title: 'Volunteer responds', text: 'Volunteers take assignments and keep progress updated.' },
];

const features = [
  { icon: <FaExclamationTriangle />, title: 'Emergency reports', text: 'Submit an incident with its location and urgency.' },
  { icon: <FaUsers />, title: 'Volunteer coordination', text: 'Coordinate assignments and availability in one place.' },
  { icon: <FaCampground />, title: 'Relief resources', text: 'Manage camp capacity and relief inventory.' },
  { icon: <FaMapMarkedAlt />, title: 'Location information', text: 'Review incident and relief locations on the map.' },
];

export default function LandingPage() {
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    let active = true;
    api.get('/api/announcements/public')
      .then(({ data }) => {
        if (active) setAnnouncements((Array.isArray(data) ? data : data.announcements || []).slice(0, 3));
      })
      .catch((err) => console.error('Failed to load public announcements:', err));
    return () => { active = false; };
  }, []);

  return (
    <div className="public-site">
      <header className="public-nav-wrap">
        <nav className="public-nav" aria-label="Main navigation">
          <Link to="/" className="public-brand"><ResQLinkLogo subtitle="Response & Relief Coordination" /></Link>
          <div className="public-nav-links">
            <a href="#home">Home</a><a href="#updates">Emergency Information</a><a href="#about">About</a>
            <ThemeToggle />
            <Link className="nav-signin" to="/login">Sign In</Link><Link className="btn btn-primary" to="/register">Register</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="public-hero" id="home">
          <div className="public-hero-inner">
            <div className="hero-copy">
              <span className="eyebrow"><span className="eyebrow-dot" /> Preparedness starts with connection</span>
              <h1>When every second matters, <em>respond together.</em></h1>
              <p>ResQLink connects citizens, volunteers and administrators to coordinate emergency reports and relief efforts in one place.</p>
              <div className="hero-actions">
                <Link to="/register" className="btn btn-danger btn-lg"><FaExclamationTriangle /> Report an emergency</Link>
                <Link to="/register" className="btn btn-hero-secondary btn-lg">Join as a volunteer <FaArrowRight /></Link>
              </div>
              <div className="hero-note"><FaShieldAlt /> Role-based access keeps response tools in the right hands.</div>
            </div>
            <div className="hero-visual" aria-label="Emergency response coordination illustration" role="img">
              <div className="visual-sun" /><div className="visual-hill hill-back" /><div className="visual-hill hill-front" />
              <div className="response-card"><div className="response-icon"><FaHandHoldingHeart /></div><div><strong>Coordinated response</strong><span>Citizens · Volunteers · Admins</span></div><span className="response-pulse" /></div>
              <div className="visual-caption">One connected response network</div>
            </div>
          </div>
        </section>

        <section className="workflow-section" id="about">
          <div className="section-heading"><span className="eyebrow">A clearer path to help</span><h2>From first report to coordinated response</h2><p>Each role has a focused part to play, with progress visible to the people who need it.</p></div>
          <div className="workflow-grid">{steps.map((step, i) => <article className="workflow-card" key={step.title}><span className="step-number">0{i + 1}</span><div className="workflow-icon">{step.icon}</div><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
        </section>

        {announcements.length > 0 && <section className="updates-section" id="updates"><div className="section-heading section-heading-inline"><div><span className="eyebrow">Public information</span><h2><FaBullhorn /> Emergency announcements</h2><p>Updates published by ResQLink administrators.</p></div><span className="data-label">Published updates</span></div><div className="announcement-grid">{announcements.map((item) => <article key={item._id} className={`public-announcement priority-${String(item.priority || 'info').toLowerCase()}`}><div className="announcement-meta"><span>{item.priority || 'Information'}</span><span>Update</span></div><h3>{item.title}</h3><p>{item.message}</p></article>)}</div></section>}

        <section className="features-section"><div className="section-heading"><span className="eyebrow">Tools for the whole response</span><h2>One platform, three connected roles</h2><p>Purpose-built tools help teams coordinate information and action.</p></div><div className="feature-grid">{features.map((feature) => <article className="feature-card" key={feature.title}><div className="feature-icon">{feature.icon}</div><h3>{feature.title}</h3><p>{feature.text}</p></article>)}</div></section>

        <section className="camps-callout"><div className="camps-icon"><FaCampground /></div><div><span className="eyebrow">Relief camp information</span><h2>Find current camp details in your dashboard</h2><p>Sign in to view camp locations, capacity and available services from the existing camp records.</p></div><Link className="btn btn-primary" to="/login">Sign in to view camps <FaArrowRight /></Link></section>

        <section className="public-cta"><div><span className="eyebrow">Citizens · Volunteers · Administrators</span><h2>Be ready to coordinate when it counts.</h2></div><div><Link to="/register" className="btn btn-light btn-lg">Create an account <FaArrowRight /></Link><Link to="/login" className="public-cta-login">Administrator and member sign in</Link></div></section>
      </main>

      <footer className="public-footer"><div className="footer-main"><div><Link to="/" className="public-brand footer-brand"><ResQLinkLogo subtitle="Response & Relief Coordination" /></Link><p>Connecting people and response teams through shared emergency information.</p></div><div className="footer-links"><strong>Explore</strong><a href="#about">How it works</a><a href="#updates">Emergency information</a><Link to="/login">Sign in</Link><Link to="/register">Register</Link></div><div className="footer-emergency"><strong>Emergency contacts</strong><p>For immediate danger, contact your local emergency services.</p><p className="footer-disclaimer">Use verified local authorities for emergency assistance. ResQLink is a coordination platform.</p></div></div><div className="footer-bottom"><span>© {new Date().getFullYear()} ResQLink</span><span>Coordination information is provided by the platform and its users.</span></div></footer>
    </div>
  );
}
