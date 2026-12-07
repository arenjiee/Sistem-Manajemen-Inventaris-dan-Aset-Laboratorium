import Link from 'next/link'

function buildHref(basePath, params, page) {
  const sp = new URLSearchParams()
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== '' && k !== 'page') sp.set(k, String(v))
  }
  if (page > 1) sp.set('page', String(page))
  const qs = sp.toString()
  return qs ? `${basePath}?${qs}` : basePath
}

function pageList(page, totalPages) {
  const pages = new Set([1, totalPages, page - 1, page, page + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap-' + p)
    out.push(p)
  })
  return out
}

/**
 * <Pagination basePath="/loans" params={{ q, status }} page={page} totalPages={n} total={total} shown={rows.length} />
 * `params` = filter aktif yang harus ikut terbawa saat pindah halaman.
 */
export default function Pagination({ basePath, params, page, totalPages, total, shown }) {
  if (totalPages <= 1) return null
  const base = 'px-3 py-2 rounded-xl text-sm border transition-colors'
  const idle = 'border-brand-ice bg-white text-brand-navy hover:bg-brand-ice/30'

  return (
    <nav className="mt-4 flex flex-wrap items-center justify-between gap-3" aria-label="Pagination">
      <p className="text-sm text-brand-blue/80">
        Menampilkan {shown} dari {total} data — halaman {page} dari {totalPages}
      </p>
      <div className="flex flex-wrap gap-1">
        {page > 1 && (
          <Link href={buildHref(basePath, params, page - 1)} className={`${base} ${idle}`}>
            Sebelumnya
          </Link>
        )}
        {pageList(page, totalPages).map((p) =>
          typeof p === 'string' ? (
            <span key={p} className="px-2 py-2 text-brand-blue/60">…</span>
          ) : (
            <Link
              key={p}
              href={buildHref(basePath, params, p)}
              aria-current={p === page ? 'page' : undefined}
              className={`${base} ${p === page ? 'bg-brand-blue text-white border-brand-blue' : idle}`}
            >
              {p}
            </Link>
          )
        )}
        {page < totalPages && (
          <Link href={buildHref(basePath, params, page + 1)} className={`${base} ${idle}`}>
            Selanjutnya
          </Link>
        )}
      </div>
    </nav>
  )
}
