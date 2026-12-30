const rp = (v: unknown) => `Rp ${Number(v ?? 0).toLocaleString("id-ID")}`;

export const unitLabel = (d: any) => `${d.model} (${d.imei_1})`;
export const saleLabel = (d: any) => `${d.invoice ?? d.invoice_number ?? d.id}`;
export const userLabel = (d: any) => `${d.name} (@${d.username})`;
export const nameLabel = (d: any) => `${d.name}`;
export const codeLabel = (d: any) => `${d.code ?? d.id}`;
export const installmentLabel = (d: any) =>
  `Cicilan ke-${d.month} ${rp(d.amount)}`;
export const cashLabel = (d: any) => `${d.type ?? ""} ${rp(d.amount)}`.trim();
export const bulkLabel = (_: any, req: any) => {
  const ids = req.body.ids ?? req.body.unit_ids ?? [];
  const changes = Object.entries(req.body.data ?? {})
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  return `${ids.length} unit → ${changes}`;
};
