'use client'

import { useEffect, useState } from 'react'

/**
 * Pesan sukses/gagal. Bisa ditutup, dan parameter ?error / ?success dihapus dari
 * URL setelah tampil sehingga pesan tidak muncul lagi saat halaman di-refresh.
 */
export default function Flash({ error, success }) {
  const [visible, setVisible] = useState(true)
  const message = error || success

  useEffect(() => {
    setVisible(true)
    if (!message) return
    const url = new URL(window.location.href)
    if (url.searchParams.has('error') || url.searchParams.has('success')) {
      url.searchParams.delete('error')
      url.searchParams.delete('success')
      window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    }
  }, [message])

  if (!message || !visible) return null
  const isError = Boolean(error)

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`mb-4 rounded-xl border p-3 text-sm flex items-start gap-3 ${
        isError
          ? 'bg-red-50 border-red-200 text-red-700'
          : 'bg-green-50 border-green-200 text-green-700'
      }`}
    >
      <span aria-hidden="true" className="font-bold leading-5">{isError ? '!' : '✓'}</span>
      <p className="flex-1 leading-5">{message}</p>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Tutup pesan"
        className="leading-5 opacity-60 hover:opacity-100"
      >
        ✕
      </button>
    </div>
  )
}
