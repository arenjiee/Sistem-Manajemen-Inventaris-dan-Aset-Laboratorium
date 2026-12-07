import { createAsset, updateAsset } from '@/app/assets/actions'
import SubmitButton from '@/components/SubmitButton'
import { formatDateInput } from '@/lib/format'
import { inputClass } from '@/components/ui'


export default function AssetForm({ categories, locations, asset }) {
  const action = asset ? updateAsset.bind(null, asset.id) : createAsset

  return (
    <form action={action} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Kode Aset *</label>
          <input name="asset_code" defaultValue={asset?.asset_code || ''} className={inputClass} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Nama Aset *</label>
          <input name="name" defaultValue={asset?.name || ''} className={inputClass} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Kategori</label>
          <select name="category_id" defaultValue={asset?.category_id || ''} className={inputClass}>
            <option value="">-- Pilih Kategori --</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Lokasi</label>
          <select name="location_id" defaultValue={asset?.location_id || ''} className={inputClass}>
            <option value="">-- Pilih Lokasi --</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Merk</label>
          <input name="brand" defaultValue={asset?.brand || ''} className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Model</label>
          <input name="model" defaultValue={asset?.model || ''} className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Serial Number</label>
          <input name="serial_number" defaultValue={asset?.serial_number || ''} className={inputClass} />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Kondisi</label>
          <select name="condition" defaultValue={asset?.condition || 'baik'} className={inputClass}>
            <option value="baik">Baik</option>
            <option value="rusak_ringan">Rusak Ringan</option>
            <option value="rusak_berat">Rusak Berat</option>
            <option value="hilang">Hilang</option>
            <option value="dihapuskan">Dihapuskan</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Tanggal Perolehan</label>
          <input
            name="acquisition_date"
            type="date"
            defaultValue={formatDateInput(asset?.acquisition_date)}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Harga Perolehan (Rp)</label>
          <input
            name="acquisition_cost"
            type="number"
            min="0"
            step="0.01"
            defaultValue={asset?.acquisition_cost ?? 0}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Nilai Residu (Rp)</label>
          <input
            name="residual_value"
            type="number"
            min="0"
            step="0.01"
            defaultValue={asset?.residual_value ?? 0}
            className={inputClass}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Umur Manfaat (Tahun)</label>
          <input
            name="useful_life_years"
            type="number"
            min="1"
            max="100"
            defaultValue={asset?.useful_life_years ?? 5}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Spesifikasi</label>
        <textarea name="specifications" rows={3} defaultValue={asset?.specifications || ''} className={inputClass} />
      </div>
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Catatan</label>
        <textarea name="notes" rows={2} defaultValue={asset?.notes || ''} className={inputClass} />
      </div>
      <SubmitButton pendingText="Menyimpan...">
        {asset ? 'Simpan Perubahan' : 'Simpan'}
      </SubmitButton>
    </form>
  )
}
