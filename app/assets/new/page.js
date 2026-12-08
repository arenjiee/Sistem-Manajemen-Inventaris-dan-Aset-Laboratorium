import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import AssetForm from '@/components/AssetForm'
import { getLabScope } from '@/lib/scope'

export default async function NewAssetPage() {
  const session = await getServerSession(authOptions)

  if (!['admin', 'laboran'].includes(session.user.role)) {
    redirect('/dashboard')
  }

  const labId = getLabScope(session.user)
  const [categories, locations] = await Promise.all([
    pool.query('SELECT id, name FROM categories ORDER BY name'),
    labId
      ? pool.query('SELECT id, name FROM locations WHERE id = $1 ORDER BY name', [labId])
      : pool.query('SELECT id, name FROM locations ORDER BY name'),
  ])

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Tambah Aset Baru</h1>
        <AssetForm
          categories={categories.rows}
          locations={locations.rows}
        />
      </main>
    </div>
  )
}
