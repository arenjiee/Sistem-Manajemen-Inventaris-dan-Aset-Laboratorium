import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="max-w-md w-full bg-white rounded-xl border border-brand-ice/60 shadow-sm p-8 text-center">
        <h1 className="text-xl font-bold text-gray-800 mb-2">Data tidak ditemukan</h1>
        <p className="text-sm text-gray-600 mb-6">
          Halaman atau data yang Anda cari tidak tersedia.
        </p>
        <Link
          href="/dashboard"
          className="inline-block bg-brand-blue text-white px-4 py-2 rounded-xl hover:bg-brand-navy"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  )
}
