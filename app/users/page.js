import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import StatusBadge from '@/components/StatusBadge'
import SubmitButton from '@/components/SubmitButton'
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton'
import { createUser, setUserActive } from '@/app/users/actions'
import { inputClass } from '@/components/ui'


export default async function UsersPage({ searchParams }) {
  const session = await getServerSession(authOptions)

  if (session.user.role !== 'admin') {
    redirect('/dashboard')
  }

  const sp = await searchParams
  const [result, locations] = await Promise.all([
    pool.query(`
      SELECT u.id, u.name, u.email, u.role, u.phone, u.is_active, u.created_at,
             u.location_id, l.name AS location_name
      FROM users u
      LEFT JOIN locations l ON u.location_id = l.id
      ORDER BY u.created_at
    `),
    pool.query('SELECT id, name FROM locations ORDER BY name'),
  ])

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Kelola User</h1>

        <Flash error={sp?.error} success={sp?.success} />

        <form action={createUser} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-5 mb-6 space-y-3">
          <h2 className="font-semibold text-brand-navy">Tambah User</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Nama *</label>
              <input name="name" className={inputClass} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Email *</label>
              <input name="email" type="email" className={inputClass} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Password *</label>
              <input name="password" type="password" minLength={6} className={inputClass} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Role *</label>
              <select name="role" className={inputClass} defaultValue="peminjam" required>
                <option value="admin">Admin</option>
                <option value="kepala_lab">Kepala Lab</option>
                <option value="laboran">Laboran</option>
                <option value="peminjam">Peminjam</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Telepon</label>
              <input name="phone" className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Lokasi Lab</label>
              <select name="location_id" className={inputClass} defaultValue="">
                <option value="">- Tidak ada -</option>
                {locations.rows.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Kepala lab/laboran hanya melihat data pada lab ini.
              </p>
            </div>
          </div>
          <SubmitButton pendingText="Menyimpan...">+ Tambah User</SubmitButton>
        </form>

        <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-brand-ice/20 border-b border-brand-ice/60 text-brand-navy">
              <tr>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Nama</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Email</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Role</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Lokasi Lab</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Telepon</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Status</th>
                <th className="text-left px-4 py-3 font-semibold whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-ice/40">
              {result.rows.map((user) => (
                <tr key={user.id} className="hover:bg-brand-ice/10">
                  <td className="px-4 py-3">
                    {user.name}
                    {user.id === session.user.id && (
                      <span className="ml-2 text-xs text-gray-500">(Anda)</span>
                    )}
                  </td>
                  <td className="px-4 py-3">{user.email}</td>
                  <td className="px-4 py-3">
                    <StatusBadge type="role" value={user.role} />
                  </td>
                  <td className="px-4 py-3">{user.location_name || '-'}</td>
                  <td className="px-4 py-3">{user.phone || '-'}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      user.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}>
                      {user.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Link href={`/users/${user.id}/edit`} className="text-brand-blue hover:underline">
                        Edit
                      </Link>
                      {user.id !== session.user.id && (
                        <form action={setUserActive.bind(null, user.id, !user.is_active)}>
                          <ConfirmSubmitButton
                            message={
                              user.is_active
                                ? `Nonaktifkan user "${user.name}"? User tidak akan bisa masuk.`
                                : `Aktifkan kembali user "${user.name}"?`
                            }
                            className={
                              user.is_active
                                ? 'text-red-600 hover:underline text-sm disabled:opacity-50'
                                : 'text-green-600 hover:underline text-sm disabled:opacity-50'
                            }
                          >
                            {user.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </ConfirmSubmitButton>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  )
}
