export function formatRp(value) {
  const num = Math.round(Number(value || 0));
  if (!Number.isFinite(num)) return 'Rp0';
  return `${num < 0 ? '-' : ''}Rp${Math.abs(num).toLocaleString('id-ID')}`;
}

export function formatRpCompact(value) {
  const num = Number(value || 0);
  if (Math.abs(num) >= 1000000) return `Rp${(num / 1000000).toFixed(num % 1000000 === 0 ? 0 : 1)}jt`;
  return formatRp(num);
}

export function formatDate(iso) {
  if (!iso) return '-';
  try { return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }); }
  catch { return String(iso); }
}

export function formatDateTime(iso) {
  if (!iso) return '-';
  try { return new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  catch { return String(iso); }
}

export function addDaysIso(dateIso, days) {
  const d = dateIso ? new Date(dateIso) : new Date();
  d.setDate(d.getDate() + Number(days || 0));
  return d.toISOString();
}

export function daysRemaining(endIso) {
  if (!endIso) return 0;
  return Math.max(0, Math.ceil((new Date(endIso).getTime() - Date.now()) / 86400000));
}

export function ageDays(iso) {
  if (!iso) return 0;
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
}
