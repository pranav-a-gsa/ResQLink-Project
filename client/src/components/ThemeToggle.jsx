import { FaMoon, FaSun } from 'react-icons/fa';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ compact = false }) {
  const { theme, toggleTheme } = useTheme();
  const next = theme === 'dark' ? 'light' : 'dark';
  return <button type="button" className={`theme-toggle${compact ? ' theme-toggle-compact' : ''}`} onClick={toggleTheme} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}><span aria-hidden="true">{theme === 'dark' ? <FaSun /> : <FaMoon />}</span>{!compact && <span>{theme === 'dark' ? 'Light' : 'Dark'} mode</span>}</button>;
}
