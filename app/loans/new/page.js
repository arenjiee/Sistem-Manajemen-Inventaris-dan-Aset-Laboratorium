import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import Flash from '@/components/Flash'
import LoanForm from '@/components/LoanForm'
import { requireSession, flash } from '@/lib/action-utils'
import { todayString, addDaysString } from '@/lib/format'

export default async function NewLoanPage({ searchParams }) {
  const session = await requireSession()

  if (session.user.role === 'admin') {
    redirect(
      flash('/loans', 'error', 'Admin tidak dapat mengajukan peminjaman. Gunakan akun peminjam.')
    )
  }

  const sp = await searchParams

  const assets = await pool.query(`
    SELECT a.id, a.asset_code, a.name, a.condition, c.name AS category_name
    FROM assets a
    LEFT JOIN categories c ON a.category_id = c.id
    WHERE a.is_available = TRUE AND a.condition IN ('baik', 'rusak_ringan')
    ORDER BY a.name
  `)

  const defaultAssetId = sp?.asset || sp?.asset_id || ''
  let unavailableAsset = null
  if (defaultAssetId && !assets.rows.some((asset) => asset.id === defaultAssetId)) {
    const picked = await pool.query(
      'SELECT asset_code, name, condition, is_available FROM assets WHERE id = $1',
      [defaultAssetId]
    )
    unavailableAsset = picked.rows[0] ?? null
  }

  const today = todayString()
  const defaultReturn = addDaysString(7)

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Ajukan Peminjaman</h1>
          <Link href="/loans" className="text-brand-blue hover:underline">
            ← Kembali
          </Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        {unavailableAsset && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Aset <strong>{unavailableAsset.asset_code} — {unavailableAsset.name}</strong> sedang
            tidak tersedia untuk dipinjam (kondisi: {unavailableAsset.condition}). Silakan pilih
            aset lain dari daftar.
          </div>
        )}

        <LoanForm
          assets={assets.rows}
          defaultAssetId={defaultAssetId}
          today={today}
          defaultReturn={defaultReturn}
        />
      </main>
    </div>
  )
}
