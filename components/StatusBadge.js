import { badgeTypes, labelOf } from '@/lib/labels'

/**
 * <StatusBadge type="condition" value="rusak_ringan" />
 * type: condition | loan | maintenance | maintenanceType | severity | damage | role
 */
export default function StatusBadge({ type, value, className = '' }) {
  const def = badgeTypes[type]
  const color = (def && def.colors[value]) || 'bg-gray-100 text-gray-700'
  return (
    <span
      className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${color} ${className}`}
    >
      {labelOf(type, value)}
    </span>
  )
}
