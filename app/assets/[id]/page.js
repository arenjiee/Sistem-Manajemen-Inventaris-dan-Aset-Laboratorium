import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import AssetQR from '@/components/AssetQR'
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton'
import SubmitButton from '@/components/SubmitButton'
import { deleteAsset, moveAsset } from '@/app/assets/actions'
import { formatDate, formatDateTime } from '@/lib/format'
import StatusBadge from '@/components/StatusBadge'
import { inputClass, labelClass } from '@/components/ui'
import { getLabScope } from '@/lib/scope'


export default async function AssetDetailPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const sp = await searchParams

  const result = await pool.query(`
    SELECT a.*, c.name as category_name, l.name as location_name
    FROM assets a
    LEFT JOIN categories c ON a.category_id = c.id
    LEFT JOIN locations l ON a.location_id = l.id
    WHERE a.id = $1
  `, [id])

  if (result.rows.length === 0) return notFound()

  const asset = result.rows[0]

  // Kepala lab / laboran hanya boleh membuka aset di lab-nya.
  const labId = getLabScope(session.user)
  if (labId && asset.location_id !== labId) return notFound()

  const [historyResult, activeLoanResult, locationsResult] = await Promise.all([
    pool.query(`
      SELECT h.moved_at, h.reason, fl.name AS from_name, tl.name AS to_name, u.name AS moved_by_name
      FROM asset_location_history h
      LEFT JOIN locations fl ON h.from_location_id = fl.id
      LEFT JOIN locations tl ON h.to_location_id = tl.id
      LEFT JOIN users u ON h.moved_by = u.id
      WHERE h.asset_id = $1
      ORDER BY h.moved_at DESC
      LIMIT 10
    `, [id]),
    pool.query(`
      SELECT l.expected_return_date, u.name AS borrower_name
      FROM loans l
      JOIN users u ON l.borrower_id = u.id
      WHERE l.asset_id = $1 AND l.status IN ('disetujui', 'dipinjam', 'terlambat')
      ORDER BY l.created_at DESC
      LIMIT 1
    `, [id]),
    pool.query('SELECT id, name FROM locations ORDER BY name'),
  ])

  const activeLoan = activeLoanResult.rows[0]
  const locations = locationsResult.rows

  const yearsOwned = asset.acquisition_date
    ? (Date.now() - new Date(asset.acquisition_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
    : 0
  const annualDepreciation = asset.useful_life_years > 0
    ? (parseFloat(asset.acquisition_cost) - parseFloat(asset.residual_value)) / asset.useful_life_years
    : 0
  const accumulatedDepreciation = Math.min(
    annualDepreciation * yearsOwned,
    parseFloat(asset.acquisition_cost) - parseFloat(asset.residual_value)
  )
  const bookValue = parseFloat(asset.acquisition_cost) - accumulatedDepreciation

  const canBorrow = asset.is_available && ['baik', 'rusak_ringan'].includes(asset.condition)

  // URL yang ditanam di QR. Bisa dioverride lewat NEXT_PUBLIC_APP_URL,
  // misalnya saat aplikasi diakses dari HP di jaringan yang sama.
  const headerList = await headers()
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host')
  const protocol = headerList.get('x-forwarded-proto') ?? 'http'
  const configuredBase = (process.env.NEXT_PUBLIC_APP_URL || '').replace(/\/+$/, '')
  const baseUrl = configuredBase || (host ? `${protocol}://${host}` : '')
  const scanUrl = `${baseUrl}/scan?token=${encodeURIComponent(asset.qr_token)}`

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">{asset.name}</h1>
          <Link href="/assets" className="text-brand-blue hover:underline">
            ← Kembali
          </Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <div className="flex flex-wrap gap-2 mb-6">
          {canBorrow && session.user.role !== 'admin' && (
            <Link
              href={`/loans/new?asset=${asset.id}`}
              className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700"
            >
              Ajukan Peminjaman
            </Link>
          )}
          {['admin', 'laboran'].includes(session.user.role) && (
            <Link
              href={`/assets/${asset.id}/edit`}
              className="bg-brand-blue text-white px-4 py-2 rounded-xl hover:bg-brand-navy"
            >
              Edit Aset
            </Link>
          )}
          {session.user.role === 'admin' && (
            <form action={deleteAsset.bind(null, asset.id)} className="flex items-center">
              <ConfirmSubmitButton
                message={`Hapus aset "${asset.name}"? Tindakan ini tidak dapat dibatalkan.`}
                className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 disabled:opacity-50"
              >
                Hapus Aset
              </ConfirmSubmitButton>
            </form>
          )}
        </div>

        {activeLoan && (
          <div className="mb-6 rounded-xl border border-yellow-200 bg-yellow-50 p-4 text-sm text-yellow-800">
            Sedang dipinjam oleh <strong>{activeLoan.borrower_name}</strong> — rencana kembali{' '}
            {formatDate(activeLoan.expected_return_date)}.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <h2 className="font-semibold text-lg mb-4">Informasi Aset</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Kode Aset</dt>
                <dd className="font-mono">{asset.asset_code}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Kategori</dt>
                <dd>{asset.category_name || '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Lokasi</dt>
                <dd>{asset.location_name || '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Merk / Model</dt>
                <dd>{asset.brand || '-'} / {asset.model || '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Serial Number</dt>
                <dd className="font-mono">{asset.serial_number || '-'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Kondisi</dt>
                <dd><StatusBadge type="condition" value={asset.condition} /></dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Ketersediaan</dt>
                <dd>{asset.is_available ? 'Tersedia' : 'Tidak Tersedia'}</dd>
              </div>
              <div className="pt-2 border-t">
                <dt className="text-gray-500 mb-1">Spesifikasi</dt>
                <dd className="whitespace-pre-line">{asset.specifications || '-'}</dd>
              </div>
              {asset.notes && (
                <div>
                  <dt className="text-gray-500 mb-1">Catatan</dt>
                  <dd className="whitespace-pre-line">{asset.notes}</dd>
                </div>
              )}
            </dl>
          </div>

          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
              <h2 className="font-semibold text-lg mb-4">Nilai & Penyusutan</h2>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Tanggal Perolehan</dt>
                  <dd>{formatDate(asset.acquisition_date)}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Harga Perolehan</dt>
                  <dd>Rp {parseFloat(asset.acquisition_cost).toLocaleString('id-ID')}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Nilai Residu</dt>
                  <dd>Rp {parseFloat(asset.residual_value).toLocaleString('id-ID')}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Umur Manfaat</dt>
                  <dd>{asset.useful_life_years} tahun</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-gray-500">Penyusutan/Tahun</dt>
                  <dd>Rp {annualDepreciation.toLocaleString('id-ID', { maximumFractionDigits: 0 })}</dd>
                </div>
                <div className="flex justify-between gap-4 font-semibold">
                  <dt>Nilai Buku Saat Ini</dt>
                  <dd>Rp {bookValue.toLocaleString('id-ID', { maximumFractionDigits: 0 })}</dd>
                </div>
              </dl>
            </div>

            <AssetQR
              token={asset.qr_token}
              url={scanUrl}
              assetCode={asset.asset_code}
              name={asset.name}
            />
          </div>
        </div>

        {['admin', 'laboran'].includes(session.user.role) && (
          <div className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <h2 className="font-semibold text-lg text-brand-navy mb-1">Pindah Lokasi Aset</h2>
            <p className="text-sm text-gray-500 mb-4">
              Lokasi saat ini: <strong>{asset.location_name || 'Belum ditentukan'}</strong>.
              Perpindahan akan tercatat pada riwayat lokasi.
            </p>
            {locations.length === 0 ? (
              <p className="text-sm text-gray-500">
                Belum ada data lokasi. Tambahkan lokasi terlebih dahulu.
              </p>
            ) : (
              <form action={moveAsset.bind(null, asset.id)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="location_id" className={labelClass}>
                    Lokasi Tujuan *
                  </label>
                  <select id="location_id" name="location_id" required defaultValue="" className={inputClass}>
                    <option value="" disabled>-- Pilih Lokasi --</option>
                    {locations
                      .filter((location) => location.id !== asset.location_id)
                      .map((location) => (
                        <option key={location.id} value={location.id}>{location.name}</option>
                      ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="reason" className={labelClass}>
                    Alasan Perpindahan *
                  </label>
                  <input
                    id="reason"
                    name="reason"
                    required
                    maxLength={500}
                    placeholder="Misalnya: dipindah ke lab jaringan"
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-2">
                  <SubmitButton pendingText="Memindahkan...">Pindahkan Aset</SubmitButton>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
          <h2 className="font-semibold text-lg mb-4">Riwayat Perpindahan Lokasi</h2>
          {historyResult.rows.length === 0 ? (
            <p className="text-sm text-gray-500">Belum ada riwayat perpindahan lokasi.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-brand-ice/20 border-b border-brand-ice/60 text-brand-navy">
                  <tr>
                    <th className="text-left px-3 py-2">Waktu</th>
                    <th className="text-left px-3 py-2">Dari</th>
                    <th className="text-left px-3 py-2">Ke</th>
                    <th className="text-left px-3 py-2">Oleh</th>
                    <th className="text-left px-3 py-2">Alasan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-ice/40">
                  {historyResult.rows.map((row, index) => (
                    <tr key={index}>
                      <td className="px-3 py-2">{formatDateTime(row.moved_at)}</td>
                      <td className="px-3 py-2">{row.from_name || '-'}</td>
                      <td className="px-3 py-2">{row.to_name || '-'}</td>
                      <td className="px-3 py-2">{row.moved_by_name || '-'}</td>
                      <td className="px-3 py-2">{row.reason || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
