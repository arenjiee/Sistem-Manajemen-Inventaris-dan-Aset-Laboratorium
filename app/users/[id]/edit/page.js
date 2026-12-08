import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound, redirect } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import SubmitButton from '@/components/SubmitButton'
import { updateUser } from '@/app/users/actions'
import { inputClass } from '@/components/ui'


export default async function EditUserPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  if (session.user.role !== 'admin') redirect('/dashboard')

  const { id } = await params
  const sp = await searchParams

  const [result, locations] = await Promise.all([
    pool.query(
      'SELECT id, name, email, role, phone, is_active, location_id FROM users WHERE id = $1',
      [id]
    ),
    pool.query('SELECT id, name FROM locations ORDER BY name'),
  ])

  if (result.rows.length === 0) return notFound()
  const user = result.rows[0]

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Edit User</h1>
          <Link href="/users" className="text-brand-blue hover:underline">← Kembali</Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <form action={updateUser.bind(null, id)} className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1">Email</label>
            <input value={user.email} className={`${inputClass} bg-gray-100`} disabled />
            <p className="mt-1 text-xs text-gray-500">Email tidak dapat diubah.</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1">Nama *</label>
            <input name="name" defaultValue={user.name} className={inputClass} required />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Role *</label>
              <select name="role" defaultValue={user.role} className={inputClass} required>
                <option value="admin">Admin</option>
                <option value="kepala_lab">Kepala Lab</option>
                <option value="laboran">Laboran</option>
                <option value="peminjam">Peminjam</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Telepon</label>
              <input name="phone" defaultValue={user.phone || ''} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-brand-navy mb-1">Lokasi Lab</label>
              <select name="location_id" defaultValue={user.location_id || ''} className={inputClass}>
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
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1">Password Baru</label>
            <input name="password" type="password" minLength={6} className={inputClass} />
            <p className="mt-1 text-xs text-gray-500">
              Kosongkan jika tidak ingin mengganti password (minimal 6 karakter).
            </p>
          </div>
          <SubmitButton pendingText="Menyimpan...">Simpan Perubahan</SubmitButton>
        </form>
      </main>
    </div>
  )
}
