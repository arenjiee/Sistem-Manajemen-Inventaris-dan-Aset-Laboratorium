import { redirect } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import MaintenanceForm from '@/components/MaintenanceForm'
import { todayString } from '@/lib/format'
import { getLabScope } from '@/lib/scope'

export default async function NewMaintenancePage({ searchParams }) {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  if (!['admin', 'laboran'].includes(session.user.role)) redirect('/maintenance')

  const sp = await searchParams
  const labId = getLabScope(session.user)

  const [assets, officers] = await Promise.all([
    labId
      ? pool.query(
          'SELECT id, asset_code, name, condition FROM assets WHERE location_id = $1 ORDER BY name',
          [labId]
        )
      : pool.query('SELECT id, asset_code, name, condition FROM assets ORDER BY name'),
    pool.query(
      "SELECT id, name, role FROM users WHERE is_active = TRUE AND role IN ('admin', 'laboran') ORDER BY name"
    ),
  ])

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Tambah Jadwal Pemeliharaan</h1>
          <Link href="/maintenance" className="text-brand-blue hover:underline">← Kembali</Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <MaintenanceForm
          assets={assets.rows}
          officers={officers.rows}
          defaultDate={todayString()}
        />
      </main>
    </div>
  )
}
