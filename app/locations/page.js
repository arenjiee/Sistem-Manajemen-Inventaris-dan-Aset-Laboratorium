import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Flash from '@/components/Flash'
import SubmitButton from '@/components/SubmitButton'
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton'
import { createLocation, deleteLocation } from '@/app/locations/actions'
import { inputClass } from '@/components/ui'


export default async function LocationsPage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const result = await pool.query(`
    SELECT l.*, COUNT(a.id) AS asset_count
    FROM locations l
    LEFT JOIN assets a ON a.location_id = l.id
    GROUP BY l.id
    ORDER BY l.name
  `)

  const canWrite = ['admin', 'laboran'].includes(session.user.role)

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Lokasi Aset</h1>

        <Flash error={sp?.error} success={sp?.success} />

        {canWrite && (
          <form action={createLocation} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-5 mb-6 space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-brand-navy mb-1">Nama Lokasi *</label>
                <input name="name" className={inputClass} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-navy mb-1">Gedung</label>
                <input name="building" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-navy mb-1">Lantai</label>
                <input name="floor" className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-brand-navy mb-1">Deskripsi</label>
                <input name="description" className={inputClass} />
              </div>
            </div>
            <SubmitButton pendingText="Menyimpan...">+ Tambah Lokasi</SubmitButton>
          </form>
        )}

        <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-ice/30 text-brand-navy border-b border-brand-ice">
              <tr>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Nama</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Gedung</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Lantai</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Jumlah Aset</th>
                {session.user.role === 'admin' && (
                  <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Aksi</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-ice/40">
              {result.rows.length === 0 && (
                <tr>
                  <td colSpan={session.user.role === 'admin' ? 5 : 4} className="px-4 py-6 text-center text-gray-500">
                    Belum ada lokasi.
                  </td>
                </tr>
              )}
              {result.rows.map((loc) => (
                <tr key={loc.id} className="hover:bg-brand-ice/10">
                  <td className="px-4 py-3 font-medium">{loc.name}</td>
                  <td className="px-4 py-3">{loc.building || '-'}</td>
                  <td className="px-4 py-3">{loc.floor || '-'}</td>
                  <td className="px-4 py-3">{loc.asset_count}</td>
                  {session.user.role === 'admin' && (
                    <td className="px-4 py-3">
                      <form action={deleteLocation.bind(null, loc.id)}>
                        <ConfirmSubmitButton
                          message={`Hapus lokasi "${loc.name}"? Aset pada lokasi ini akan menjadi tanpa lokasi.`}
                        >
                          Hapus
                        </ConfirmSubmitButton>
                      </form>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
