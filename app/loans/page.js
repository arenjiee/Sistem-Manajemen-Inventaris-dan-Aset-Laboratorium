import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import FilterBar from '@/components/FilterBar'
import Pagination from '@/components/Pagination'
import StatusBadge from '@/components/StatusBadge'
import { effectiveLoanStatus } from '@/lib/loans'
import { loanStatusLabels } from '@/lib/labels'
import { getLabScope } from '@/lib/scope'
import { formatDate } from '@/lib/format'
import {
  PageHeader,
  TableWrap,
  theadClass,
  thClass,
  tbodyClass,
  trClass,
  tdClass,
  emptyClass,
  primaryBtn,
  linkClass,
} from '@/components/ui'

const PAGE_SIZE = 10

// Filter status. "terlambat" dan "dipinjam" dihitung dari tanggal (sama dengan badge di tabel).
// "aktif" dipakai tautan dashboard: diajukan + dipinjam.
const STATUS_SQL = {
  aktif: `l.status IN ('diajukan', 'dipinjam')`,
  terlambat: `(l.status = 'dipinjam' AND l.expected_return_date < CURRENT_DATE)`,
  dipinjam: `(l.status = 'dipinjam' AND l.expected_return_date >= CURRENT_DATE)`,
}

export default async function LoansPage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const page = Math.max(parseInt(String(sp?.page ?? '1')) || 1, 1)
  const q = (sp?.q || '').trim()
  const rawStatus = String(sp?.status || '')
  const status =
    Object.hasOwn(STATUS_SQL, rawStatus) || Object.hasOwn(loanStatusLabels, rawStatus)
      ? rawStatus
      : ''
  const offset = (page - 1) * PAGE_SIZE

  const isBorrower = session.user.role === 'peminjam'
  const labId = getLabScope(session.user)
  const params = []

  const baseQuery = `
    FROM loans l
    JOIN assets a ON l.asset_id = a.id
    JOIN users u ON l.borrower_id = u.id
    LEFT JOIN users ap ON l.approved_by = ap.id
  `

  const conds = []
  if (isBorrower) {
    params.push(session.user.id)
    conds.push(`l.borrower_id = $${params.length}`)
  }
  if (labId) {
    params.push(labId)
    conds.push(`a.location_id = $${params.length}`)
  }
  if (q) {
    params.push(`%${q}%`)
    const n = params.length
    conds.push(`(a.asset_code ILIKE $${n} OR a.name ILIKE $${n} OR u.name ILIKE $${n})`)
  }
  if (status) {
    if (STATUS_SQL[status]) {
      conds.push(STATUS_SQL[status])
    } else {
      params.push(status)
      conds.push(`l.status = $${params.length}`)
    }
  }
  const whereClause = conds.length ? `WHERE ${conds.join(' AND ')}` : ''

  const [countRes, result] = await Promise.all([
    pool.query(`SELECT COUNT(*) ${baseQuery} ${whereClause}`, params),
    pool.query(
      `SELECT l.*, a.name as asset_name, a.asset_code,
             u.name as borrower_name, ap.name as approver_name
       ${baseQuery}
       ${whereClause}
       ORDER BY l.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, PAGE_SIZE, offset]
    ),
  ])

  const total = parseInt(countRes.rows[0].count)
  const totalPages = Math.ceil(total / PAGE_SIZE)

  const statusOptions = [
    { value: 'aktif', label: 'Aktif (diajukan & dipinjam)' },
    ...Object.entries(loanStatusLabels).map(([value, label]) => ({ value, label })),
  ]

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <PageHeader title="Peminjaman">
          {session.user.role !== 'admin' && (
            <Link href="/loans/new" className={primaryBtn}>
              + Ajukan Peminjaman
            </Link>
          )}
        </PageHeader>

        <FilterBar
          basePath="/loans"
          q={q}
          placeholder="Aset atau nama peminjam..."
          filters={[{ name: 'status', label: 'Status', value: status, options: statusOptions }]}
        />

        <Flash error={sp?.error} success={sp?.success} />

        <TableWrap>
          <thead className={theadClass}>
            <tr>
              <th className={thClass}>Aset</th>
              <th className={thClass}>Peminjam</th>
              <th className={thClass}>Tgl Pinjam</th>
              <th className={thClass}>Tgl Kembali</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Aksi</th>
            </tr>
          </thead>
          <tbody className={tbodyClass}>
            {result.rows.length === 0 && (
              <tr>
                <td colSpan={6} className={emptyClass}>
                  Belum ada data peminjaman yang cocok dengan pencarian atau filter ini.
                </td>
              </tr>
            )}
            {result.rows.map((loan) => {
              const effective = effectiveLoanStatus(loan)
              return (
                <tr key={loan.id} className={trClass}>
                  <td className={tdClass}>
                    {loan.asset_name}
                    <span className="block text-xs text-gray-500 font-mono">{loan.asset_code}</span>
                  </td>
                  <td className={tdClass}>{loan.borrower_name}</td>
                  <td className={tdClass}>{formatDate(loan.loan_date)}</td>
                  <td className={`${tdClass} ${effective === 'terlambat' ? 'text-red-600 font-medium' : ''}`}>
                    {formatDate(loan.expected_return_date)}
                  </td>
                  <td className={tdClass}>
                    <StatusBadge type="loan" value={effective} />
                  </td>
                  <td className={tdClass}>
                    <Link href={`/loans/${loan.id}`} className={linkClass}>
                      Detail
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </TableWrap>

        <Pagination
          basePath="/loans"
          params={{ q, status }}
          page={page}
          totalPages={totalPages}
          total={total}
          shown={result.rows.length}
        />
      </main>
    </div>
  )
}
