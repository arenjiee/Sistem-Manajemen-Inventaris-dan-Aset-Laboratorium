export function toCSV(rows, columns) {
  const escape = (value) => {
    if (value === null || value === undefined) return ''
    const text = String(value)
    if (text.includes(',') || text.includes('"') || text.includes('\n')) {
      return '"' + text.replace(/"/g, '""') + '"'
    }
    return text
  }

  const header = columns.map((c) => escape(c.label)).join(',')
  const lines = rows.map((row) =>
    columns.map((c) => escape(row[c.key])).join(',')
  )
  return [header, ...lines].join('\n')
}

export function downloadCSV(content, filename) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
