function pad(value) {
  return String(value).padStart(2, '0')
}

/**
 * Format tanggal menjadi YYYY-MM-DD tanpa pergeseran zona waktu.
 * Menerima Date (dari driver pg) maupun string.
 */
export function formatDate(value) {
  if (!value) return '-'

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }

  const text = String(value)
  return text.length >= 10 ? text.slice(0, 10) : text
}

export function formatDateInput(value) {
  return value ? formatDate(value) : ''
}

export function formatDateTime(value) {
  if (!value) return '-'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return date.toLocaleString('id-ID')
}

export function todayString() {
  return formatDate(new Date())
}

export function addDaysString(days) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return formatDate(date)
}
