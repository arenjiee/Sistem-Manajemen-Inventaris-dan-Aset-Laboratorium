import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound, redirect } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import AssetForm from '@/components/AssetForm'
import { getLabScope } from '@/lib/scope'

export default async function EditAssetPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const sp = await searchParams

  if (!['admin', 'laboran'].includes(session.user.role)) {
    redirect('/assets')
  }

  const [assetResult, categories, locations] = await Promise.all([
    pool.query('SELECT * FROM assets WHERE id = $1', [id]),
    pool.query('SELECT id, name FROM categories ORDER BY name'),
    pool.query('SELECT id, name FROM locations ORDER BY name'),
  ])

  if (assetResult.rows.length === 0) return notFound()

  // Laboran hanya boleh mengedit aset di lab-nya.
  const labId = getLabScope(session.user)
  if (labId && assetResult.rows[0].location_id !== labId) return notFound()

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Edit Aset</h1>
          <Link href={`/assets/${id}`} className="text-brand-blue hover:underline">
            ← Kembali ke Detail
          </Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <AssetForm
          categories={categories.rows}
          locations={locations.rows}
          asset={assetResult.rows[0]}
        />
      </main>
    </div>
  )
}
