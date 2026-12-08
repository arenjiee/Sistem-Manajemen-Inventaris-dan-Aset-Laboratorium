import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton'
import { resolveDamage } from '@/app/damages/actions'
import { formatDate } from '@/lib/format'
import { inputClass } from '@/components/ui'
import StatusBadge from '@/components/StatusBadge'
import { getLabScope } from '@/lib/scope'


export default async function DamageDetailPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const sp = await searchParams

  const result = await pool.query(`
    SELECT d.*, a.name as asset_name, a.asset_code, a.location_id as asset_location_id,
           u.name as reporter_name
    FROM damages d
    JOIN assets a ON d.asset_id = a.id
    LEFT JOIN users u ON d.reported_by = u.id
    WHERE d.id = $1
  `, [id])

  if (result.rows.length === 0) return notFound()
  const damage = result.rows[0]

  // Kepala lab / laboran hanya boleh membuka kerusakan di lab-nya.
  const labId = getLabScope(session.user)
  if (labId && damage.asset_location_id !== labId) return notFound()

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Detail Kerusakan</h1>
          <Link href="/damages" className="text-brand-blue hover:underline">← Kembali</Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-3 text-sm">
          <p><span className="text-gray-500">Aset:</span> {damage.asset_name} ({damage.asset_code})</p>
          <p><span className="text-gray-500">Pelapor:</span> {damage.reporter_name || '-'}</p>
          <p><span className="text-gray-500">Tingkat Kerusakan:</span> <StatusBadge type="severity" value={damage.severity} /></p>
          <p><span className="text-gray-500">Deskripsi:</span> {damage.description}</p>
          <p><span className="text-gray-500">Tanggal Lapor:</span> {formatDate(damage.reported_date)}</p>
          <p><span className="text-gray-500">Status:</span> {damage.is_resolved ? 'Selesai' : 'Belum Ditangani'}</p>
          {damage.is_resolved && (
            <>
              <p><span className="text-gray-500">Tanggal Selesai:</span> {formatDate(damage.resolved_date)}</p>
              <p><span className="text-gray-500">Biaya Perbaikan:</span> Rp {parseFloat(damage.repair_cost || 0).toLocaleString('id-ID')}</p>
              <p><span className="text-gray-500">Catatan:</span> {damage.resolution_notes || '-'}</p>
            </>
          )}
        </div>

        {!damage.is_resolved && ['admin', 'laboran'].includes(session.user.role) && (
          <form
            action={resolveDamage.bind(null, id)}
            className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4"
          >
            <h2 className="font-semibold text-lg">Selesaikan Kerusakan</h2>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Biaya Perbaikan (Rp)</label>
              <input name="repair_cost" type="number" min="0" step="0.01" className={inputClass} defaultValue={0} />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Catatan Penyelesaian</label>
              <textarea name="resolution_notes" rows={3} className={inputClass} />
            </div>
            <ConfirmSubmitButton
              message="Tandai kerusakan ini sebagai selesai?"
              confirmText="Ya, selesaikan"
              className="bg-brand-blue text-white px-4 py-2 rounded-xl hover:bg-brand-navy disabled:opacity-50"
              pendingText="Menyimpan..."
            >
              Tandai Selesai
            </ConfirmSubmitButton>
          </form>
        )}
      </main>
    </div>
  )
}
