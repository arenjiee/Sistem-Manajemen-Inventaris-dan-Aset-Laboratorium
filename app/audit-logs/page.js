import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import { redirect } from 'next/navigation'
import Nav from '@/components/Nav'
import Flash from '@/components/Flash'
import Link from 'next/link'

const actionLabels = {
  create: 'Tambah',
  update: 'Ubah',
  delete: 'Hapus',
  approve: 'Setujui',
  reject: 'Tolak',
  borrow: 'Serahkan Aset',
  return: 'Kembalikan Aset',
  cancel: 'Batalkan',
  report: 'Laporkan Kerusakan',
  resolve: 'Selesaikan Kerusakan',
  maintain: 'Jadwalkan Pemeliharaan',
  maintain_update: 'Perbarui Pemeliharaan',
  category: 'Kategori',
  location: 'Lokasi',
  user: 'User',
  user_activate: 'Aktifkan User',
  user_deactivate: 'Nonaktifkan User',
}

function formatJson(value) {
  if (value === null || value === undefined) return '-'
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > 80 ? `${text.slice(0, 80)}...` : text
}

export default async function AuditLogsPage({ searchParams }) {
  const session = await getServerSession(authOptions)

  if (session.user.role !== 'admin') {
    redirect('/dashboard')
  }

  const sp = await searchParams
  const page = Math.max(parseInt(String(sp?.page ?? '1')), 1)
  const limit = 20
  const offset = (page - 1) * limit

  const [countRes, rowsRes] = await Promise.all([
    pool.query('SELECT COUNT(*) FROM audit_logs'),
    pool.query(
      `SELECT al.*, u.name AS user_name, u.email AS user_email
       FROM audit_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    ),
  ])

  const total = parseInt(countRes.rows[0].count)
  const totalPages = Math.ceil(total / limit)

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Audit Log</h1>
          <Link href="/dashboard" className="text-brand-blue hover:text-brand-navy hover:underline font-medium">
            ← Kembali
          </Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-ice/30 text-brand-navy border-b border-brand-ice">
              <tr>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Waktu</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">User</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Aksi</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Entitas</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">ID Entitas</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Nilai Lama</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Nilai Baru</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-ice/40">
              {rowsRes.rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-gray-500">
                    Belum ada aktivitas tercatat.
                  </td>
                </tr>
              )}
              {rowsRes.rows.map((row) => (
                <tr key={row.id} className="hover:bg-brand-ice/10">
                  <td className="px-4 py-3">
                    {new Date(row.created_at).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3">
                    {row.user_name || '-'}
                    <span className="block text-xs text-gray-500">{row.user_email || '-'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-medium capitalize">
                      {actionLabels[row.action] || row.action}
                    </span>
                  </td>
                  <td className="px-4 py-3">{row.entity}</td>
                  <td className="px-4 py-3 font-mono text-xs">{row.entity_id || '-'}</td>
                  <td className="px-4 py-3 text-xs">{formatJson(row.old_values)}</td>
                  <td className="px-4 py-3 text-xs">{formatJson(row.new_values)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Halaman {page} dari {totalPages} ({total} data)
            </div>
            <div className="flex gap-1">
              {page > 1 && (
                <a
                  href={`/audit-logs?page=${page - 1}`}
                  className="px-3 py-2 border rounded-md text-sm hover:bg-gray-100"
                >
                  Sebelumnya
                </a>
              )}
              {page < totalPages && (
                <a
                  href={`/audit-logs?page=${page + 1}`}
                  className="px-3 py-2 border rounded-md text-sm hover:bg-gray-100"
                >
                  Selanjutnya
                </a>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
