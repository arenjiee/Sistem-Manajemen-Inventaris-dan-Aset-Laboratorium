import { createDamage } from '@/app/damages/actions'
import SubmitButton from '@/components/SubmitButton'
import { inputClass } from '@/components/ui'


export default function DamageForm({ assets, defaultAssetId = '' }) {
  return (
    <form action={createDamage} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Aset *</label>
        <select name="asset_id" defaultValue={defaultAssetId} className={inputClass} required>
          <option value="">-- Pilih Aset --</option>
          {assets.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.asset_code} — {asset.name} ({asset.condition})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Tingkat Kerusakan *</label>
        <select name="severity" className={inputClass} required>
          <option value="ringan">Ringan</option>
          <option value="sedang">Sedang</option>
          <option value="berat">Berat</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Deskripsi Kerusakan *</label>
        <textarea name="description" rows={4} className={inputClass} required />
      </div>
      <SubmitButton pendingText="Mengirim...">Laporkan Kerusakan</SubmitButton>
    </form>
  )
}
