import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Flash from '@/components/Flash'
import Link from 'next/link'
import { labelOf } from '@/lib/labels'
import { getLabScope } from '@/lib/scope'
import { ConditionPie, LoanStatusBar, CategoryBar } from '@/components/DashboardCharts'

// Judul dan subjudul dashboard berbeda untuk tiap role.
const ROLE_HEADINGS = {
  admin: {
    title: 'Dashboard Admin',
    subtitle: 'Ringkasan seluruh inventaris dan aktivitas laboratorium',
  },
  kepala_lab: {
    title: 'Dashboard Kepala Lab',
    subtitle: 'Pantau peminjaman, kerusakan, dan aktivitas laboratorium',
  },
  laboran: {
    title: 'Dashboard Laboran',
    subtitle: 'Ringkasan operasional aset, peminjaman, dan pemeliharaan',
  },
  peminjam: {
    title: 'Dashboard Saya',
    subtitle: 'Ringkasan peminjaman Anda dan aset yang tersedia',
  },
}

const toInt = (res) => parseInt(res.rows[0].count)

// Hitung angka statistik sesuai role.
// - peminjam: hanya menghitung peminjaman miliknya sendiri.
// - admin: menghitung seluruh data laboratorium.
// - kepala_lab/laboran: hanya data pada lokasi lab yang ditugaskan.
async function getCounts(role, userId, labId) {
  if (role === 'peminjam') {
    const [total, pending, borrowed, overdue, returned] = await Promise.all([
      pool.query('SELECT COUNT(*) FROM loans WHERE borrower_id = $1', [userId]),
      pool.query(
        "SELECT COUNT(*) FROM loans WHERE borrower_id = $1 AND status = 'diajukan'",
        [userId]
      ),
      pool.query(
        "SELECT COUNT(*) FROM loans WHERE borrower_id = $1 AND status = 'dipinjam'",
        [userId]
      ),
      pool.query(
        "SELECT COUNT(*) FROM loans WHERE borrower_id = $1 AND status = 'dipinjam' AND expected_return_date < CURRENT_DATE",
        [userId]
      ),
      pool.query(
        "SELECT COUNT(*) FROM loans WHERE borrower_id = $1 AND status = 'dikembalikan'",
        [userId]
      ),
    ])
    return {
      total: toInt(total),
      pending: toInt(pending),
      borrowed: toInt(borrowed),
      overdue: toInt(overdue),
      returned: toInt(returned),
    }
  }

  const params = labId ? [labId] : []
  const lab = (alias) => (labId ? ` AND ${alias}.location_id = $1` : '')

  const [
    totalAssets,
    activeLoans,
    pendingLoans,
    overdueLoans,
    returnedLoans,
    unresolvedDamages,
    scheduledMaintenance,
    inProgressMaintenance,
  ] = await Promise.all([
    pool.query(`SELECT COUNT(*) FROM assets a WHERE 1=1${lab('a')}`, params),
    pool.query(
      `SELECT COUNT(*) FROM loans l JOIN assets a ON l.asset_id = a.id
       WHERE l.status IN ('diajukan', 'dipinjam')${lab('a')}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) FROM loans l JOIN assets a ON l.asset_id = a.id
       WHERE l.status = 'diajukan'${lab('a')}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) FROM loans l JOIN assets a ON l.asset_id = a.id
       WHERE l.status = 'dipinjam' AND l.expected_return_date < CURRENT_DATE${lab('a')}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) FROM loans l JOIN assets a ON l.asset_id = a.id
       WHERE l.status = 'dikembalikan'${lab('a')}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) FROM damages d JOIN assets a ON d.asset_id = a.id
       WHERE d.is_resolved = FALSE${lab('a')}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) FROM maintenances m JOIN assets a ON m.asset_id = a.id
       WHERE m.status = 'dijadwalkan'${lab('a')}`,
      params
    ),
    pool.query(
      `SELECT COUNT(*) FROM maintenances m JOIN assets a ON m.asset_id = a.id
       WHERE m.status = 'dalam_proses'${lab('a')}`,
      params
    ),
  ])

  return {
    totalAssets: toInt(totalAssets),
    activeLoans: toInt(activeLoans),
    pendingLoans: toInt(pendingLoans),
    overdueLoans: toInt(overdueLoans),
    returnedLoans: toInt(returnedLoans),
    unresolvedDamages: toInt(unresolvedDamages),
    scheduledMaintenance: toInt(scheduledMaintenance),
    inProgressMaintenance: toInt(inProgressMaintenance),
  }
}

// Susun daftar kartu statistik sesuai role.
function buildStats(role, c) {
  if (role === 'peminjam') {
    return [
      { title: 'Peminjaman Saya', value: c.total, color: 'navy', href: '/loans' },
      {
        title: 'Menunggu Persetujuan',
        value: c.pending,
        color: 'sky',
        href: '/loans?status=diajukan',
      },
      {
        title: 'Sedang Dipinjam',
        value: c.borrowed,
        color: 'blue',
        href: '/loans?status=dipinjam',
      },
      { title: 'Terlambat', value: c.overdue, color: 'red', href: '/loans?status=terlambat' },
      {
        title: 'Sudah Dikembalikan',
        value: c.returned,
        color: 'sky',
        href: '/loans?status=dikembalikan',
      },
    ]
  }

  if (role === 'kepala_lab') {
    return [
      {
        title: 'Peminjaman Aktif',
        value: c.activeLoans,
        color: 'navy',
        href: '/loans?status=aktif',
      },
      {
        title: 'Menunggu Persetujuan',
        value: c.pendingLoans,
        color: 'sky',
        href: '/loans?status=diajukan',
      },
      {
        title: 'Kerusakan Belum Ditangani',
        value: c.unresolvedDamages,
        color: 'red',
        href: '/damages?status=belum',
      },
      {
        title: 'Peminjaman Terlambat',
        value: c.overdueLoans,
        color: 'red',
        href: '/loans?status=terlambat',
      },
      {
        title: 'Peminjaman Selesai',
        value: c.returnedLoans,
        color: 'blue',
        href: '/loans?status=dikembalikan',
      },
    ]
  }

  if (role === 'laboran') {
    return [
      { title: 'Total Aset', value: c.totalAssets, color: 'navy', href: '/assets' },
      {
        title: 'Menunggu Persetujuan',
        value: c.pendingLoans,
        color: 'sky',
        href: '/loans?status=diajukan',
      },
      {
        title: 'Kerusakan Belum Ditangani',
        value: c.unresolvedDamages,
        color: 'red',
        href: '/damages?status=belum',
      },
      {
        title: 'Pemeliharaan Aktif',
        value: c.inProgressMaintenance,
        color: 'blue',
        href: '/maintenance?status=dalam_proses',
      },
      {
        title: 'Peminjaman Terlambat',
        value: c.overdueLoans,
        color: 'red',
        href: '/loans?status=terlambat',
      },
    ]
  }

  // admin (default)
  return [
    { title: 'Total Aset', value: c.totalAssets, color: 'navy', href: '/assets' },
    { title: 'Peminjaman Aktif', value: c.activeLoans, color: 'blue', href: '/loans?status=aktif' },
    {
      title: 'Kerusakan Belum Ditangani',
      value: c.unresolvedDamages,
      color: 'red',
      href: '/damages?status=belum',
    },
    {
      title: 'Jadwal Pemeliharaan',
      value: c.scheduledMaintenance,
      color: 'sky',
      href: '/maintenance?status=dijadwalkan',
    },
    {
      title: 'Peminjaman Terlambat',
      value: c.overdueLoans,
      color: 'red',
      href: '/loans?status=terlambat',
    },
  ]
}

async function getChartData(role, userId, labId) {
  const isBorrower = role === 'peminjam'
  const params = labId ? [labId] : []
  const lab = (alias) => (labId ? ` AND ${alias}.location_id = $1` : '')

  const [conditionRes, categoryRes, loanStatusRes] = await Promise.all([
    pool.query(
      `SELECT condition, COUNT(*) as count FROM assets a WHERE 1=1${lab('a')} GROUP BY condition`,
      params
    ),
    // Peminjam hanya melihat aset yang tersedia; role lain melihat aset pada labnya.
    isBorrower
      ? pool.query(`
          SELECT c.name, COUNT(a.id) as count
          FROM categories c
          LEFT JOIN assets a ON a.category_id = c.id AND a.is_available = TRUE
          GROUP BY c.id, c.name
          ORDER BY count DESC
        `)
      : pool.query(
          `
          SELECT c.name, COUNT(a.id) as count
          FROM categories c
          LEFT JOIN assets a ON a.category_id = c.id${labId ? ' AND a.location_id = $1' : ''}
          GROUP BY c.id, c.name
          ORDER BY count DESC
        `,
          params
        ),
    isBorrower
      ? pool.query('SELECT status, COUNT(*) as count FROM loans WHERE borrower_id = $1 GROUP BY status', [
          userId,
        ])
      : pool.query(
          `SELECT l.status, COUNT(*) as count FROM loans l
           JOIN assets a ON l.asset_id = a.id
           WHERE 1=1${lab('a')}
           GROUP BY l.status`,
          params
        ),
  ])

  return {
    conditionData: conditionRes.rows.map((row) => ({
      name: labelOf('condition', row.condition),
      value: parseInt(row.count),
    })),
    categoryData: categoryRes.rows.map((row) => ({
      name: row.name,
      value: parseInt(row.count),
    })),
    loanStatusData: loanStatusRes.rows.map((row) => ({
      name: labelOf('loan', row.status),
      value: parseInt(row.count),
    })),
  }
}

export default async function DashboardPage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const role = session.user.role ?? 'peminjam'
  const userId = session.user.id
  const labId = getLabScope(session.user)

  const counts = await getCounts(role, userId, labId)
  const stats = buildStats(role, counts)
  const { conditionData, categoryData, loanStatusData } = await getChartData(role, userId, labId)

  const heading = ROLE_HEADINGS[role] ?? ROLE_HEADINGS.peminjam
  const isBorrower = role === 'peminjam'

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">{heading.title}</h1>
          <p className="text-sm text-brand-blue/80 mt-1">{heading.subtitle}</p>
        </div>
        <Flash error={sp?.error} success={sp?.success} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {stats.map((stat) => (
            <StatCard
              key={stat.title}
              title={stat.title}
              value={stat.value}
              color={stat.color}
              href={stat.href}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {!isBorrower && (
            <div className="lg:col-span-2 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
              <h2 className="font-semibold text-lg text-brand-navy mb-4">Distribusi Kondisi Aset</h2>
              <ConditionPie data={conditionData} />
            </div>
          )}

          <div
            className={`${
              isBorrower ? 'lg:col-span-1' : ''
            } bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6`}
          >
            <h2 className="font-semibold text-lg text-brand-navy mb-4">
              {isBorrower ? 'Status Peminjaman Saya' : 'Peminjaman per Status'}
            </h2>
            <LoanStatusBar data={loanStatusData} />
          </div>

          <div
            className={`${
              isBorrower ? 'lg:col-span-2' : 'lg:col-span-3'
            } bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6`}
          >
            <h2 className="font-semibold text-lg text-brand-navy mb-4">
              {isBorrower ? 'Aset Tersedia per Kategori' : 'Aset per Kategori'}
            </h2>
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
