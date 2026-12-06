import {
  FaBed,
  FaBolt,
  FaBoxOpen,
  FaBriefcaseMedical,
  FaCampground,
  FaGasPump,
  FaLifeRing,
  FaTint,
  FaTshirt,
  FaUtensils
} from 'react-icons/fa';

const categoryIcons = {
  food: FaUtensils,
  groceries: FaUtensils,
  water: FaTint,
  'drinking water': FaTint,
  medicine: FaBriefcaseMedical,
  'medical supplies': FaBriefcaseMedical,
  'medical assistance': FaBriefcaseMedical,
  clothing: FaTshirt,
  blankets: FaBed,
  bedding: FaBed,
  shelter: FaCampground,
  'relief camp': FaCampground,
  rescue: FaLifeRing,
  'rescue equipment': FaLifeRing,
  fuel: FaGasPump,
  electricity: FaBolt,
  other: FaBoxOpen
};

export default function CategoryLabel({ category, className = '' }) {
  const label = category || 'Other';
  const Icon = categoryIcons[label.toLowerCase()] || FaBoxOpen;
  return (
    <span className={'category-label ' + className.trim()} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
      <Icon aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
