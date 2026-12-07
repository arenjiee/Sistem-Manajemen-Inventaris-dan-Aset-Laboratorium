import Link from 'next/link'
import { Card, inputClass, primaryBtn } from '@/components/ui'

/**
 * Form GET: pencarian + dropdown filter. Tidak membawa `page`, jadi setiap
 * pencarian/filter baru otomatis kembali ke halaman 1.
 *
 * <FilterBar basePath="/loans" q={q} placeholder="Cari..."
 *   filters={[{ name:'status', label:'Status', value: status, options:[{value:'dipinjam', label:'Dipinjam'}] }]} />
 */
export default function FilterBar({ basePath, q, placeholder, searchLabel = 'Cari', filters = [] }) {
  const active = Boolean(q) || filters.some((f) => f.value)

  return (
    <Card className="p-4 mb-6">
      <form className="flex flex-wrap items-end gap-3">
        <div className="w-full md:w-72">
          <label htmlFor="filter-q" className="block text-xs font-medium text-brand-blue/80 mb-1">
            {searchLabel}
          </label>
          <input
            id="filter-q"
            name="q"
            defaultValue={q || ''}
            placeholder={placeholder}
            className={inputClass}
          />
        </div>
        {filters.map((f) => (
          <div key={f.name} className="w-full sm:w-44">
            <label htmlFor={`filter-${f.name}`} className="block text-xs font-medium text-brand-blue/80 mb-1">
              {f.label}
            </label>
            <select
              id={`filter-${f.name}`}
              name={f.name}
              defaultValue={f.value || ''}
              className={inputClass}
            >
              <option value="">Semua</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
        ))}
        <button type="submit" className={primaryBtn}>Terapkan</button>
        {active && (
          <Link href={basePath} className="text-sm font-medium text-red-600 hover:underline py-2">
            Reset filter
          </Link>
        )}
      </form>
    </Card>
  )
}
