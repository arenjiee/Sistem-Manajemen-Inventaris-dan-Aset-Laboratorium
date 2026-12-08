import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import FilterBar from '@/components/FilterBar'
import Pagination from '@/components/Pagination'
import StatusBadge from '@/components/StatusBadge'
import { maintenanceStatusLabels, maintenanceTypeLabels } from '@/lib/labels'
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

export default async function MaintenancePage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const page = Math.max(parseInt(String(sp?.page ?? '1')) || 1, 1)
  const q = (sp?.q || '').trim()
  const status = Object.hasOwn(maintenanceStatusLabels, sp?.status) ? sp.status : ''
  const type = Object.hasOwn(maintenanceTypeLabels, sp?.type) ? sp.type : ''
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
  if (status) {
    params.push(status)
    conds.push(`m.status = $${params.length}`)
  }
  if (type) {
    params.push(type)
    conds.push(`m.type = $${params.length}`)
  }
  const whereClause = conds.length ? `WHERE ${conds.join(' AND ')}` : ''

  const [countRes, result] = await Promise.all([
    pool.query(
      `SELECT COUNT(*) FROM maintenances m
       JOIN assets a ON m.asset_id = a.id
       LEFT JOIN users u ON m.assigned_to = u.id
       ${whereClause}`,
      params
    ),
    pool.query(
      `SELECT m.*, a.name as asset_name, a.asset_code, u.name as assigned_name
       FROM maintenances m
       JOIN assets a ON m.asset_id = a.id
       LEFT JOIN users u ON m.assigned_to = u.id
       ${whereClause}
       ORDER BY m.scheduled_date DESC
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
        <PageHeader title="Jadwal Pemeliharaan">
          {['admin', 'laboran'].includes(session.user.role) && (
            <Link href="/maintenance/new" className={primaryBtn}>
              + Tambah Jadwal
            </Link>
          )}
        </PageHeader>

        <FilterBar
          basePath="/maintenance"
          q={q}
          placeholder="Aset atau nama petugas..."
          filters={[
            {
              name: 'status',
              label: 'Status',
              value: status,
              options: Object.entries(maintenanceStatusLabels).map(([value, label]) => ({ value, label })),
            },
            {
              name: 'type',
              label: 'Tipe',
              value: type,
              options: Object.entries(maintenanceTypeLabels).map(([value, label]) => ({ value, label })),
            },
          ]}
        />

        <Flash error={sp?.error} success={sp?.success} />

        <TableWrap>
          <thead className={theadClass}>
            <tr>
              <th className={thClass}>Aset</th>
              <th className={thClass}>Tipe</th>
              <th className={thClass}>Petugas</th>
              <th className={thClass}>Jadwal</th>
              <th className={thClass}>Status</th>
              <th className={thClass}>Aksi</th>
            </tr>
          </thead>
          <tbody className={tbodyClass}>
            {result.rows.length === 0 && (
              <tr>
                <td colSpan={6} className={emptyClass}>
                  Belum ada jadwal pemeliharaan yang cocok dengan pencarian atau filter ini.
                </td>
              </tr>
            )}
            {result.rows.map((m) => (
              <tr key={m.id} className={trClass}>
                <td className={tdClass}>
                  {m.asset_name}
                  <span className="block text-xs text-gray-500 font-mono">{m.asset_code}</span>
                </td>
                <td className={tdClass}>
                  <StatusBadge type="maintenanceType" value={m.type} />
                </td>
                <td className={tdClass}>{m.assigned_name || '-'}</td>
                <td className={tdClass}>{formatDate(m.scheduled_date)}</td>
                <td className={tdClass}>
                  <StatusBadge type="maintenance" value={m.status} />
                </td>
                <td className={tdClass}>
                  <Link href={`/maintenance/${m.id}`} className={linkClass}>
                    Detail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>

        <Pagination
          basePath="/maintenance"
          params={{ q, status, type }}
          page={page}
          totalPages={totalPages}
          total={total}
          shown={result.rows.length}
        />
      </main>
    </div>
  )
}
