import { APPLE_COLOR_HEX } from '../../data/appleCatalog.js';

export default function PhoneColorPreview({ color, size = 38 }) {
  const hex = APPLE_COLOR_HEX[color] || '#2C2C2E';
  const isLight = ['#F5F5F7', '#F0ECE3', '#E3E4E5', '#E8E6E1', '#F7F8FA', '#F9F9F6', '#DCEEF2', '#EDE0C8'].includes(hex);
  const stroke = isLight ? '#9CA3AF' : 'rgba(255,255,255,0.22)';
  return (
    <svg width={size} height={size * 1.35} viewBox="0 0 40 54" className="shrink-0">
      <rect x="3" y="2" width="34" height="50" rx="8" fill={hex} stroke={stroke} strokeWidth="1.5" />
      <rect x="6" y="5" width="14" height="14" rx="4" fill="rgba(0,0,0,0.18)" stroke={stroke} strokeWidth="0.6" />
      <circle cx="10" cy="9" r="2.6" fill="#111" /><circle cx="10" cy="15" r="2.6" fill="#111" /><circle cx="16" cy="12" r="2.6" fill="#111" />
      <circle cx="20" cy="29" r="2.8" fill={isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.2)'} />
    </svg>
  );
}
