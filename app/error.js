'use client'

import { useEffect } from 'react'

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl border border-brand-ice/60 shadow-sm p-8 text-center">
        <h1 className="text-xl font-bold text-gray-800 mb-2">Terjadi kesalahan</h1>
        <p className="text-sm text-gray-600 mb-6">
          Maaf, terjadi kesalahan saat memuat halaman. Silakan coba lagi.
        </p>
        <button
          onClick={() => reset()}
          className="bg-brand-blue text-white px-4 py-2 rounded-xl hover:bg-brand-navy"
        >
          Coba lagi
        </button>
      </div>
    </div>
  )
}
