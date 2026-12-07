import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Flash from '@/components/Flash'
import Link from 'next/link'
import { labelOf } from '@/lib/labels'
import { ConditionPie, LoanStatusBar, CategoryBar } from '@/components/DashboardCharts'

export default async function DashboardPage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const [assetsRes, loansRes, damagesRes, maintenancesRes, overdueRes] = await Promise.all([
    pool.query('SELECT COUNT(*) FROM assets'),
    pool.query("SELECT COUNT(*) FROM loans WHERE status IN ('diajukan', 'dipinjam')"),
    pool.query('SELECT COUNT(*) FROM damages WHERE is_resolved = FALSE'),
    pool.query("SELECT COUNT(*) FROM maintenances WHERE status = 'dijadwalkan'"),
    pool.query(
      "SELECT COUNT(*) FROM loans WHERE status = 'dipinjam' AND expected_return_date < CURRENT_DATE"
    ),
  ])

  const stats = {
    totalAssets: parseInt(assetsRes.rows[0].count),
    activeLoans: parseInt(loansRes.rows[0].count),
    unresolvedDamages: parseInt(damagesRes.rows[0].count),
    scheduledMaintenance: parseInt(maintenancesRes.rows[0].count),
    overdueLoans: parseInt(overdueRes.rows[0].count),
  }

  const conditionRes = await pool.query(`
    SELECT condition, COUNT(*) as count FROM assets GROUP BY condition
  `)
  const conditionData = conditionRes.rows.map((row) => ({
    name: labelOf('condition', row.condition),
    value: parseInt(row.count),
  }))

  const categoryRes = await pool.query(`
    SELECT c.name, COUNT(a.id) as count
    FROM categories c
    LEFT JOIN assets a ON a.category_id = c.id
    GROUP BY c.id, c.name
    ORDER BY count DESC
  `)
  const categoryData = categoryRes.rows.map((row) => ({
    name: row.name,
    value: parseInt(row.count),
  }))

  const loanStatusRes = await pool.query(`
    SELECT status, COUNT(*) as count FROM loans GROUP BY status
  `)
  const loanStatusData = loanStatusRes.rows.map((row) => ({
    name: labelOf('loan', row.status),
    value: parseInt(row.count),
  }))

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Dashboard</h1>
          <p className="text-sm text-brand-blue/80 mt-1">Ringkasan inventaris dan aktivitas laboratorium</p>
        </div>
        <Flash error={sp?.error} success={sp?.success} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard title="Total Aset" value={stats.totalAssets} color="navy" href="/assets" />
          <StatCard title="Peminjaman Aktif" value={stats.activeLoans} color="blue" href="/loans?status=aktif" />
          <StatCard title="Kerusakan Belum Ditangani" value={stats.unresolvedDamages} color="red" href="/damages?status=belum" />
          <StatCard title="Jadwal Pemeliharaan" value={stats.scheduledMaintenance} color="sky" href="/maintenance?status=dijadwalkan" />
          <StatCard title="Peminjaman Terlambat" value={stats.overdueLoans} color="red" href="/loans?status=terlambat" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <h2 className="font-semibold text-lg text-brand-navy mb-4">Distribusi Kondisi Aset</h2>
            <ConditionPie data={conditionData} />
          </div>

          <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <h2 className="font-semibold text-lg text-brand-navy mb-4">Peminjaman per Status</h2>
            <LoanStatusBar data={loanStatusData} />
          </div>

          <div className="lg:col-span-3 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <h2 className="font-semibold text-lg text-brand-navy mb-4">Aset per Kategori</h2>
            <CategoryBar data={categoryData} />
          </div>
        </div>
      </main>
    </div>
  )
}

function StatCard({ title, value, color, href }) {
  const colors = {
    navy: 'bg-brand-navy text-white border-brand-navy',
    blue: 'bg-brand-blue text-white border-brand-blue',
    sky: 'bg-brand-ice/40 text-brand-navy border-brand-sky/50',
    red: 'bg-red-50 text-red-700 border-red-200',
  }

  return (
    <Link
      href={href}
      className={`block rounded-xl border p-5 shadow-sm transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-brand-sky ${colors[color]}`}
    >
      <p className="text-sm font-medium opacity-90">{title}</p>
      <p className="text-3xl font-bold mt-2">{value}</p>
    </Link>
  )
}
