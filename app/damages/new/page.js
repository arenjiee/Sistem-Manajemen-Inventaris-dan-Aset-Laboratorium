import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import DamageForm from '@/components/DamageForm'
import { redirect } from 'next/navigation'
import { requireSession, flash } from '@/lib/action-utils'
import { getLabScope } from '@/lib/scope'

export default async function NewDamagePage({ searchParams }) {
  const session = await requireSession()

  if (!['peminjam', 'kepala_lab'].includes(session.user.role)) {
    redirect(flash('/damages', 'error', 'Hanya peminjam dan kepala lab yang dapat melaporkan kerusakan.'))
  }

  const sp = await searchParams
  const labId = getLabScope(session.user)

  const assets = labId
    ? await pool.query(
        'SELECT id, asset_code, name, condition FROM assets WHERE location_id = $1 ORDER BY name',
        [labId]
      )
    : await pool.query('SELECT id, asset_code, name, condition FROM assets ORDER BY name')
  const defaultAssetId = sp?.asset || sp?.asset_id || ''

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Laporkan Kerusakan</h1>
          <Link href="/damages" className="text-brand-blue hover:underline">← Kembali</Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <DamageForm assets={assets.rows} defaultAssetId={defaultAssetId} />
      </main>
    </div>
  )
}
