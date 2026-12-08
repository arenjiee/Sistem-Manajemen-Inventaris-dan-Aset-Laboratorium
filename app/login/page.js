'use client'

import { signIn } from 'next-auth/react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { QRCodeSVG } from 'qrcode.react'

const fitur = [
  { judul: 'Aset', isi: 'Kode, lokasi, kondisi, nilai, dan penyusutan tiap aset.' },
  { judul: 'Peminjaman', isi: 'Ajukan, setujui, serahkan, dan kembalikan dengan jejak lengkap.' },
  { judul: 'Kerusakan', isi: 'Laporkan kerusakan dan catat biaya perbaikannya.' },
  { judul: 'Pemeliharaan', isi: 'Jadwalkan perawatan dan tugaskan petugas.' },
]

function Logo({ className = '' }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z"
      />
    </svg>
  )
}

// Contoh label aset. Data ini hanya ilustrasi, bukan hasil query.
function LabelAset() {
  return (
    <div className="relative w-full max-w-sm">
      <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl bg-brand-blue/70" aria-hidden="true" />
      <div className="relative rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex gap-4">
          <div className="shrink-0 rounded-lg border border-brand-ice/70 p-2">
            <QRCodeSVG value="QR-AST-ELK-001" size={96} level="M" fgColor="#1B365D" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-sm font-bold text-brand-navy">AST-ELK-001</p>
            <p className="mt-1 text-sm font-medium leading-snug text-brand-navy">
              Komputer Desktop Lab RPL #1
            </p>
            <p className="mt-1 text-xs text-brand-blue/80">Dell OptiPlex 7090</p>
          </div>
        </div>
        <dl className="mt-4 space-y-1.5 border-t border-brand-ice/60 pt-3 text-xs">
          <div className="flex justify-between gap-4">
            <dt className="text-brand-blue/70">Lokasi</dt>
            <dd className="text-right font-medium text-brand-navy">Lab Rekayasa Perangkat Lunak</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-brand-blue/70">Kondisi</dt>
            <dd className="flex items-center gap-1.5 font-medium text-brand-navy">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              Baik
            </dd>
          </div>
        </dl>
      </div>
    </div>
  )
}

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    })

    if (result?.error) {
      setError('Email atau password salah')
      setLoading(false)
    } else {
      router.push('/dashboard')
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[5fr_6fr]">
      {/* Panel kiri: hanya tampil di layar lebar */}
      <aside className="hidden flex-col justify-between bg-brand-navy p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
            <Logo className="h-6 w-6 text-brand-ice" />
          </div>
          <span className="text-lg font-semibold">Sistem Inventaris Lab</span>
        </div>

        <div>
          <h2 className="max-w-md text-3xl font-bold leading-tight">
            Setiap aset lab punya kode, lokasi, dan riwayatnya sendiri.
          </h2>
          <div className="mt-10">
            <LabelAset />
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-8 gap-y-5">
          {fitur.map((f) => (
            <div key={f.judul}>
              <dt className="text-sm font-semibold text-white">{f.judul}</dt>
              <dd className="mt-0.5 text-sm leading-snug text-brand-ice/80">{f.isi}</dd>
            </div>
          ))}
        </dl>
      </aside>

      {/* Panel kanan: form */}
      <main className="flex min-h-screen items-center justify-center bg-white px-6 py-12 lg:min-h-0">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-navy">
              <Logo className="h-6 w-6 text-brand-ice" />
            </div>
            <span className="text-lg font-semibold text-brand-navy">Sistem Inventaris Lab</span>
          </div>

          <h1 className="text-2xl font-bold text-brand-navy">Masuk</h1>
          <p className="mt-1 text-sm text-brand-blue/80">
            Gunakan akun lab Anda untuk mengelola aset laboratorium.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
              >
                {error}. Periksa lagi lalu coba masuk.
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-1 block text-sm font-medium text-brand-navy">
                Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                placeholder="nama@lab.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-brand-ice px-3.5 py-2.5 placeholder:text-brand-blue/40 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-sky"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-1 block text-sm font-medium text-brand-navy">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-brand-ice py-2.5 pl-3.5 pr-24 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-sky"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 rounded-r-xl px-3.5 text-sm font-medium text-brand-blue hover:text-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky"
                >
                  {showPassword ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-brand-blue py-2.5 font-semibold text-white shadow-sm transition-colors hover:bg-brand-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky focus-visible:ring-offset-2 disabled:opacity-50"
            >
              {loading ? 'Memproses...' : 'Masuk'}
            </button>
          </form>

          <p className="mt-8 text-sm text-brand-blue/80">
            Belum punya akun atau lupa password? Hubungi admin lab.
          </p>
        </div>
      </main>
    </div>
  )
}