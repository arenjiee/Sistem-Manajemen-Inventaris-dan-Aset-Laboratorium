import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import FilterBar from '@/components/FilterBar'
import Pagination from '@/components/Pagination'
import StatusBadge from '@/components/StatusBadge'
import { damageStatusLabels, severityLabels } from '@/lib/labels'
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

export default async function DamagesPage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const page = Math.max(parseInt(String(sp?.page ?? '1')) || 1, 1)
  const q = (sp?.q || '').trim()
  const status = Object.hasOwn(damageStatusLabels, sp?.status) ? sp.status : ''
  const severity = Object.hasOwn(severityLabels, sp?.severity) ? sp.severity : ''
  const offset = (page - 1) * PAGE_SIZE

  const labId = getLabScope(session.user)
  const params = []
  const conds = []
  if (labId) {
    params.push(labId)
    conds.push(`a.location_id = $${params.length}`)
  }
  if (q) {
    params.push(`%${q}%`)
    const n = params.length
    conds.push(`(a.asset_code ILIKE $${n} OR a.name ILIKE $${n} OR u.name ILIKE $${n})`)
  }
  if (status) conds.push(`d.is_resolved = ${status === 'selesai' ? 'TRUE' : 'FALSE'}`)
  if (severity) {
    params.push(severity)
    conds.push(`d.severity = $${params.length}`)
  }
  const whereClause = conds.length ? `WHERE ${conds.join(' AND ')}` : ''

  const [countRes, result] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) FROM damages d
       JOIN assets a ON d.asset_id = a.id
       LEFT JOIN users u ON d.reported_by = u.id
       ${whereClause}`,
      params
    ),
    pool.query(
      `SELECT d.*, a.name as asset_name, a.asset_code, u.name as reporter_name
       FROM damages d
       JOIN assets a ON d.asset_id = a.id
       LEFT JOIN users u ON d.reported_by = u.id
       ${whereClause}
       ORDER BY d.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, PAGE_SIZE, offset]
    ),
  ])

  const total = parseInt(countRes.rows[0].count)
  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <PageHeader title="Pencatatan Kerusakan">
          {['peminjam', 'kepala_lab'].includes(session.user.role) && (
            <Link href="/damages/new" className={primaryBtn}>
              + Laporkan Kerusakan
            </Link>
          )}
        </PageHeader>

        <FilterBar
          basePath="/damages"
          q={q}
          placeholder="Aset atau nama pelapor..."
          filters={[
            {
              name: 'status',
              label: 'Status',
              value: status,
              options: Object.entries(damageStatusLabels).map(([value, label]) => ({ value, label })),
            },
            {
              name: 'severity',
              label: 'Tingkat',
              value: severity,
              options: Object.entries(severityLabels).map(([value, label]) => ({ value, label })),
            },
          ]}
        />

        <Flash error={sp?.error} success={sp?.success} />

        <TableWrap>
          <thead className={theadClass}>
            <tr>
              <th className={thClass}>Aset</th>
              <th className={thClass}>Pelapor</th>
              <th className={thClass}>Tingkat</th>
              <th className={thClass}>Tanggal</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Aksi</th>
            </tr>
          </thead>
          <tbody className={tbodyClass}>
            {result.rows.length === 0 && (
              <tr>
                <td colSpan={6} className={emptyClass}>
                  Belum ada laporan kerusakan yang cocok dengan pencarian atau filter ini.
                </td>
              </tr>
            )}
            {result.rows.map((d) => (
              <tr key={d.id} className={trClass}>
                <td className={tdClass}>
                  {d.asset_name}
                  <span className="block text-xs text-gray-500 font-mono">{d.asset_code}</span>
                </td>
                <td className={tdClass}>{d.reporter_name || '-'}</td>
                <td className={tdClass}>
                  <StatusBadge type="severity" value={d.severity} />
                </td>
                <td className={tdClass}>{formatDate(d.reported_date)}</td>
                <td className={tdClass}>
                  <StatusBadge type="damage" value={d.is_resolved ? 'selesai' : 'belum'} />
                </td>
                <td className={tdClass}>
                  <Link href={`/damages/${d.id}`} className={linkClass}>
                    Detail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>

        <Pagination
          basePath="/damages"
          params={{ q, status, severity }}
          page={page}
          totalPages={totalPages}
          total={total}
          shown={result.rows.length}
        />
      </main>
    </div>
  )
}
