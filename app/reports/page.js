import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import ExportButton from '@/components/ExportButton'
import StatusBadge from '@/components/StatusBadge'
import { getLabScope } from '@/lib/scope'

export default async function ReportsPage() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')

  if (!['admin', 'kepala_lab'].includes(session.user.role)) {
    redirect('/dashboard?error=' + encodeURIComponent('Anda tidak memiliki akses ke laporan.'))
  }

  const labId = getLabScope(session.user)
  const params = labId ? [labId] : []

  const conditionResult = await pool.query(
    `SELECT a.condition, COUNT(*) as count
     FROM assets a
     ${labId ? 'WHERE a.location_id = $1' : ''}
     GROUP BY a.condition`,
    params
  )

  const depreciationResult = await pool.query(
    `SELECT a.asset_code, a.name, a.acquisition_cost, a.residual_value,
            a.useful_life_years, a.acquisition_date
     FROM assets a
     WHERE a.acquisition_date IS NOT NULL${labId ? ' AND a.location_id = $1' : ''}
     ORDER BY a.acquisition_cost DESC`,
    params
  )

  const depreciationRows = depreciationResult.rows.map((asset) => {
    const cost = parseFloat(asset.acquisition_cost)
    const residual = parseFloat(asset.residual_value)
    const years = asset.useful_life_years || 5
    const yearsOwned = asset.acquisition_date
      ? (Date.now() - new Date(asset.acquisition_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000)
      : 0
    const annualDep = (cost - residual) / years
    const accDep = Math.min(annualDep * yearsOwned, cost - residual)
    const bookValue = cost - accDep
    return {
      name: asset.name,
      acquisition_cost: cost,
      book_value: bookValue,
    }
  })

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-6">Laporan</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <div className="flex justify-between items-end mb-4">
              <h2 className="font-semibold text-lg text-brand-navy">Kondisi Aset</h2>
              <ExportButton
                rows={conditionResult.rows}
                columns={[
                  { label: 'Kondisi', key: 'condition' },
                  { label: 'Jumlah', key: 'count' },
                ]}
                filename="laporan-kondisi-aset.csv"
              />
            </div>
            <div className="space-y-2">
              {conditionResult.rows.map((row) => (
                <div key={row.condition} className="flex justify-between text-sm">
                  <StatusBadge type="condition" value={row.condition} />
                  <span className="font-medium">{row.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <div className="flex justify-between items-end mb-4">
              <h2 className="font-semibold text-lg text-brand-navy">Penyusutan Aset (Straight-Line)</h2>
              <ExportButton
                rows={depreciationRows}
                columns={[
                  { label: 'Nama Aset', key: 'name' },
                  { label: 'Harga Perolehan', key: 'acquisition_cost' },
                  { label: 'Nilai Buku', key: 'book_value' },
                ]}
                filename="laporan-penyusutan-aset.csv"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Aset</th>
                    <th className="text-right py-2">Harga Perolehan</th>
                    <th className="text-right py-2">Nilai Buku</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-ice/40">
                  {depreciationRows.map((asset) => (
                    <tr key={asset.name}>
                      <td className="py-2">{asset.name}</td>
                      <td className="text-right py-2">Rp {asset.acquisition_cost.toLocaleString('id-ID')}</td>
                      <td className="text-right py-2">Rp {asset.book_value.toLocaleString('id-ID', { maximumFractionDigits: 0 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
