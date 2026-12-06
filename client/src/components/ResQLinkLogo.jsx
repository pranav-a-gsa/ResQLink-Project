export default function ResQLinkLogo({ className = '', subtitle, markOnly = false }) {
  return (
    <span className={`resqlink-logo ${className}`.trim()} aria-label={markOnly ? 'ResQLink' : undefined}>
      <svg className="resqlink-mark" viewBox="0 0 40 40" role="img" aria-label="ResQLink logo">
        <path d="M20 3.5c-7.8 0-14 6.1-14 13.8 0 9.2 14 19.2 14 19.2s14-10 14-19.2C34 9.6 27.8 3.5 20 3.5Z" fill="#16758a" />
        <path d="M13 17.5h5.1l3.1-4.1 3.8 3.9h2" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="12.5" cy="17.5" r="2.2" fill="#fff" />
        <circle cx="27.5" cy="17.5" r="2.2" fill="#f4b942" />
        <path d="m17.1 25 2.2 2.2 4.3-4.7" fill="none" stroke="#fff" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {!markOnly && <span className="resqlink-wording"><span className="resqlink-word">ResQLink</span>{(subtitle || '').length > 0 && <small>{subtitle}</small>}</span>}
    </span>
  );
}
