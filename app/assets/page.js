import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import FilterBar from '@/components/FilterBar'
import Pagination from '@/components/Pagination'
import StatusBadge from '@/components/StatusBadge'
import { conditionLabels } from '@/lib/labels'
import { getLabScope } from '@/lib/scope'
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
  secondaryBtn,
  linkClass,
} from '@/components/ui'

const PAGE_SIZE = 10
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function AssetsPage({ searchParams }) {
  const session = await getServerSession(authOptions)
  const sp = await searchParams

  const page = Math.max(parseInt(String(sp?.page ?? '1')) || 1, 1)
  const q = (sp?.q || '').trim()
  const condition = Object.hasOwn(conditionLabels, sp?.condition) ? sp.condition : ''
  const categoryId = UUID_RE.test(String(sp?.category || '')) ? String(sp.category) : ''
  const locationId = UUID_RE.test(String(sp?.location || '')) ? String(sp.location) : ''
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
    conds.push(`(a.asset_code ILIKE $${params.length} OR a.name ILIKE $${params.length})`)
  }
  if (condition) {
    params.push(condition)
    conds.push(`a.condition = $${params.length}`)
  }
  if (categoryId) {
    params.push(categoryId)
    conds.push(`a.category_id = $${params.length}`)
  }
  if (locationId) {
    params.push(locationId)
    conds.push(`a.location_id = $${params.length}`)
  }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : ''

  const [countRes, result, categories, locations] = await Promise.all([
    pool.query(`SELECT COUNT(*) FROM assets a ${where}`, params),
    pool.query(
      `SELECT a.*, c.name as category_name, l.name as location_name
       FROM assets a
       LEFT JOIN categories c ON a.category_id = c.id
       LEFT JOIN locations l ON a.location_id = l.id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, PAGE_SIZE, offset]
    ),
    pool.query('SELECT id, name FROM categories ORDER BY name'),
    pool.query('SELECT id, name FROM locations ORDER BY name'),
  ])

  const total = parseInt(countRes.rows[0].count)
  const totalPages = Math.ceil(total / PAGE_SIZE)
  const activeParams = { q, condition, category: categoryId, location: locationId }

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8 lg:py-8">
        <PageHeader title="Daftar Aset">
          {session.user.role !== 'admin' && (
            <Link href="/loans/new" className={secondaryBtn}>
              Ajukan Peminjaman
            </Link>
          )}
          {['admin', 'laboran'].includes(session.user.role) && (
            <Link href="/assets/new" className={primaryBtn}>
              + Tambah Aset
            </Link>
          )}
        </PageHeader>

        <FilterBar
          basePath="/assets"
          q={q}
          placeholder="Kode atau nama aset..."
          filters={[
            {
              name: 'condition',
              label: 'Kondisi',
              value: condition,
              options: Object.entries(conditionLabels).map(([value, label]) => ({ value, label })),
            },
            {
              name: 'category',
              label: 'Kategori',
              value: categoryId,
              options: categories.rows.map((c) => ({ value: String(c.id), label: c.name })),
            },
            {
              name: 'location',
              label: 'Lokasi',
              value: locationId,
              options: locations.rows.map((l) => ({ value: String(l.id), label: l.name })),
            },
          ]}
        />

        <Flash error={sp?.error} success={sp?.success} />

        <TableWrap>
          <thead className={theadClass}>
            <tr>
              <th className={thClass}>Kode</th>
              <th className={thClass}>Nama</th>
              <th className={thClass}>Kategori</th>
              <th className={thClass}>Lokasi</th>
              <th className={thClass}>Kondisi</th>
              <th className={thClass}>Aksi</th>
            </tr>
          </thead>
          <tbody className={tbodyClass}>
            {result.rows.length === 0 && (
              <tr>
                <td colSpan={6} className={emptyClass}>
                  Belum ada aset yang cocok dengan pencarian atau filter ini.
                </td>
              </tr>
            )}
            {result.rows.map((asset) => (
              <tr key={asset.id} className={trClass}>
                <td className={`${tdClass} font-mono`}>{asset.asset_code}</td>
                <td className={tdClass}>{asset.name}</td>
                <td className={tdClass}>{asset.category_name || '-'}</td>
                <td className={tdClass}>{asset.location_name || '-'}</td>
                <td className={tdClass}>
                  <StatusBadge type="condition" value={asset.condition} />
                </td>
                <td className={tdClass}>
                  <Link href={`/assets/${asset.id}`} className={linkClass}>
                    Detail
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </TableWrap>

        <Pagination
          basePath="/assets"
          params={activeParams}
          page={page}
          totalPages={totalPages}
          total={total}
          shown={result.rows.length}
        />
      </main>
    </div>
  )
}
