import { APPLE_COLOR_HEX } from '../../data/appleCatalog.js';

export default function ColorSwatch({ color, size = 11 }) {
  return <span className="inline-block rounded-full border border-white/25 shrink-0" style={{ width: size, height: size, backgroundColor: APPLE_COLOR_HEX[color] || '#888' }} title={color} />;
}
