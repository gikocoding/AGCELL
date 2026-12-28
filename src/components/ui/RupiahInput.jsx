export default function RupiahInput({ value, onChange, placeholder = '0', className = '', disabled = false, dark = true }) {
  const numVal = value === '' || value === null || value === undefined ? '' : Math.max(0, Math.round(Number(value) || 0));
  const display = numVal === '' ? '' : numVal.toLocaleString('id-ID');
  return (
    <div className="relative flex items-center w-full">
      <span className={`absolute left-3 text-xs font-bold select-none pointer-events-none ${dark ? 'text-[#D4AF37]' : 'text-[#8A6D1B]'}`}>Rp</span>
      <input
        type="text" inputMode="numeric" value={display} disabled={disabled} placeholder={placeholder}
        onChange={e => {
          const raw = e.target.value.replace(/\D/g, '');
          onChange(raw ? parseInt(raw, 10) : 0);
        }}
        className={`w-full pl-9 pr-3 py-2 rounded-xl text-xs font-mono font-semibold outline-none transition disabled:opacity-50 ${className}`}
      />
    </div>
  );
}
