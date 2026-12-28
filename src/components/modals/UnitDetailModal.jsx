import { X } from 'lucide-react';
import { formatRp } from '../../lib/format.js';
import { isSimLockedStatus, requiresSimAndActivation } from '../../lib/unitRules.js';

export default function UnitDetailModal({ detailUnit, onClose, card, isRegularSeller }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className={`w-full max-w-xl rounded-3xl p-6 ${card} space-y-3 max-h-[90vh] overflow-y-auto ag-scroll`}>
        <div className="flex justify-between items-start">
          <div><h3 className="font-black text-lg">{detailUnit.model}</h3><div className="text-xs opacity-70">{detailUnit.color} • {detailUnit.storage} • {detailUnit.category} ({detailUnit.region_code})</div></div>
          <button onClick={() => onClose()}><X size={20} /></button>
        </div>
        <div className="text-xs font-mono p-3 rounded-xl bg-black/40">IMEI 1: {detailUnit.imei_1} • BH: {detailUnit.battery_health}%</div>
        {!isRegularSeller && requiresSimAndActivation(detailUnit) && (
          <div className="p-3 rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-xs space-y-1">
            <div>SIM: <strong>{detailUnit.sim_status}</strong></div>
            {isSimLockedStatus(detailUnit.sim_status) && <div>Carrier: <strong>{detailUnit.locked_carrier}</strong> ({detailUnit.carrier_setting_status})</div>}
            <div>Operator: <strong>{(detailUnit.current_connectivity || []).join(', ') || '-'}</strong></div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-3 rounded-xl bg-black/40">Setor Resmi: <strong className="text-[#D4AF37] block">{formatRp(detailUnit.official_setor)}</strong></div>
          <div className="p-3 rounded-xl bg-black/40">Min / Posting: <strong className="block">{formatRp(detailUnit.minimum_price)} / {formatRp(detailUnit.posting_price)}</strong></div>
        </div>
      </div>
    </div>
  );
}
