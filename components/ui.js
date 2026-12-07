// Gaya & komponen UI bersama. Semua halaman/form memakai ini agar tampilan seragam.

export const inputClass =
  'w-full border border-brand-ice rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-sky focus:border-brand-blue bg-white'

export const labelClass = 'block text-sm font-medium text-brand-navy mb-1'

export const primaryBtn =
  'inline-flex items-center bg-brand-blue text-white font-medium px-4 py-2 rounded-xl hover:bg-brand-navy transition-colors shadow-sm disabled:opacity-50'

export const secondaryBtn =
  'inline-flex items-center bg-brand-sky text-brand-navy font-medium px-4 py-2 rounded-xl hover:bg-brand-ice transition-colors shadow-sm'

export const linkClass = 'text-brand-blue hover:underline font-medium'

export function Card({ children, className = '' }) {
  return (
    <div className={`bg-white rounded-xl border border-brand-ice/60 shadow-sm ${className}`}>
      {children}
    </div>
  )
}

export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-navy">{title}</h1>
        {description && <p className="text-sm text-brand-blue/80 mt-1">{description}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  )
}

export function TableWrap({ children }) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">{children}</table>
    </Card>
  )
}

export const theadClass = 'bg-brand-ice/20 border-b border-brand-ice/60 text-brand-navy'
export const thClass = 'text-left px-4 py-3 font-semibold whitespace-nowrap'
export const tbodyClass = 'divide-y divide-brand-ice/40'
export const trClass = 'hover:bg-brand-ice/10'
export const tdClass = 'px-4 py-3'
export const emptyClass = 'px-4 py-10 text-center text-brand-blue/70'
