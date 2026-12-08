import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import SubmitButton from '@/components/SubmitButton'
import { updateMaintenanceStatus } from '@/app/maintenance/actions'
import { formatDate } from '@/lib/format'
import { inputClass } from '@/components/ui'
import StatusBadge from '@/components/StatusBadge'
import { getLabScope } from '@/lib/scope'


export default async function MaintenanceDetailPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const sp = await searchParams

  const result = await pool.query(`
    SELECT m.*, a.name as asset_name, a.asset_code,
           a.location_id as asset_location_id, u.name as assigned_name
    FROM maintenances m
    JOIN assets a ON m.asset_id = a.id
    LEFT JOIN users u ON m.assigned_to = u.id
    WHERE m.id = $1
  `, [id])

  if (result.rows.length === 0) return notFound()
  const m = result.rows[0]

  // Kepala lab / laboran hanya boleh membuka pemeliharaan di lab-nya.
  const labId = getLabScope(session.user)
  if (labId && m.asset_location_id !== labId) return notFound()

  const canEdit = ['admin', 'laboran'].includes(session.user.role)
  const isClosed = ['selesai', 'dibatalkan'].includes(m.status)

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Detail Pemeliharaan</h1>
          <Link href="/maintenance" className="text-brand-blue hover:underline">← Kembali</Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-3 text-sm">
          <p><span className="text-gray-500">Aset:</span> {m.asset_name} ({m.asset_code})</p>
          <p><span className="text-gray-500">Tipe:</span> <StatusBadge type="maintenanceType" value={m.type} /></p>
          <p><span className="text-gray-500">Petugas:</span> {m.assigned_name || '-'}</p>
          <p><span className="text-gray-500">Jadwal:</span> {formatDate(m.scheduled_date)}</p>
          <p><span className="text-gray-500">Status:</span> <StatusBadge type="maintenance" value={m.status} /></p>
          <p><span className="text-gray-500">Deskripsi:</span> {m.description || '-'}</p>
          {m.completed_date && <p><span className="text-gray-500">Selesai:</span> {formatDate(m.completed_date)}</p>}
          {m.cost !== null && <p><span className="text-gray-500">Biaya:</span> Rp {parseFloat(m.cost || 0).toLocaleString('id-ID')}</p>}
          {m.notes && <p><span className="text-gray-500">Catatan:</span> {m.notes}</p>}
        </div>

        {canEdit && (
          <form
            action={updateMaintenanceStatus.bind(null, id)}
            className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4"
          >
            <h2 className="font-semibold text-lg">Perbarui Status</h2>

            {isClosed && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-600">
                Pemeliharaan sudah ditutup. Mengubah status akan membuka kembali data ini.
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Status *</label>
              <select name="status" defaultValue={m.status} className={inputClass} required>
                <option value="dijadwalkan">Dijadwalkan</option>
                <option value="dalam_proses">Dalam Proses</option>
                <option value="selesai">Selesai</option>
                <option value="dibatalkan">Dibatalkan</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Biaya (Rp)</label>
              <input
                name="cost"
                type="number"
                min="0"
                step="0.01"
                defaultValue={m.cost ?? ''}
                className={inputClass}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Catatan</label>
              <textarea name="notes" rows={3} defaultValue={m.notes || ''} className={inputClass} />
            </div>
            <SubmitButton pendingText="Menyimpan...">Simpan Perubahan</SubmitButton>
          </form>
        )}
      </main>
    </div>
  )
}
