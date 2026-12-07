import { createMaintenance } from '@/app/maintenance/actions'
import SubmitButton from '@/components/SubmitButton'
import { labelOf } from '@/lib/labels'
import { inputClass } from '@/components/ui'


export default function MaintenanceForm({ assets, officers, defaultDate }) {
  return (
    <form action={createMaintenance} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Aset *</label>
        <select name="asset_id" className={inputClass} required>
          <option value="">-- Pilih Aset --</option>
          {assets.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.asset_code} — {asset.name} ({labelOf('condition', asset.condition)})
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Tipe *</label>
          <select name="type" className={inputClass} required>
            <option value="preventive">Preventive</option>
            <option value="corrective">Corrective</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Petugas</label>
          <select name="assigned_to" className={inputClass}>
            <option value="">-- Belum ditentukan --</option>
            {officers.map((officer) => (
              <option key={officer.id} value={officer.id}>
                {officer.name} ({officer.role})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Tanggal Jadwal *</label>
          <input name="scheduled_date" type="date" defaultValue={defaultDate} className={inputClass} required />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Deskripsi</label>
        <textarea name="description" rows={3} className={inputClass} />
      </div>
      <SubmitButton pendingText="Menyimpan...">Simpan Jadwal</SubmitButton>
    </form>
  )
}
