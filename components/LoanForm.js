import { createLoan } from '@/app/loans/actions'
import SubmitButton from '@/components/SubmitButton'
import { inputClass } from '@/components/ui'


export default function LoanForm({ assets, defaultAssetId = '', today, defaultReturn }) {
  return (
    <form action={createLoan} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4">
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Aset *</label>
        <select name="asset_id" defaultValue={defaultAssetId} className={inputClass} required>
          <option value="">-- Pilih Aset Tersedia --</option>
          {assets.map((asset) => (
            <option key={asset.id} value={asset.id}>
              {asset.asset_code} — {asset.name}
              {asset.category_name ? ` (${asset.category_name})` : ''}
            </option>
          ))}
        </select>
        {assets.length === 0 && (
          <p className="mt-1 text-xs text-red-600">Tidak ada aset yang tersedia untuk dipinjam.</p>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Tanggal Pinjam *</label>
          <input name="loan_date" type="date" defaultValue={today} className={inputClass} required />
        </div>
        <div>
          <label className="block text-sm font-medium text-brand-navy mb-1">Rencana Tanggal Kembali *</label>
          <input
            name="expected_return_date"
            type="date"
            defaultValue={defaultReturn}
            min={today}
            className={inputClass}
            required
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-brand-navy mb-1">Keperluan</label>
        <textarea name="purpose" rows={3} className={inputClass} placeholder="Contoh: Praktikum Jaringan Komputer" />
      </div>
      <SubmitButton pendingText="Mengirim...">Ajukan Peminjaman</SubmitButton>
    </form>
  )
}
