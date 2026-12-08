'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Nav from '@/components/Nav'
import StatusBadge from '@/components/StatusBadge'
import { useSession } from 'next-auth/react'
import { inputClass, primaryBtn, secondaryBtn } from '@/components/ui'

function extractToken(value) {
  const raw = (value || '').trim()
  if (!raw) return ''

  // QR baru berisi URL: http(s)://host/scan?token=...
  try {
    if (/^https?:\/\//i.test(raw)) {
      const url = new URL(raw)
      return url.searchParams.get('token') || raw
    }
  } catch {
    // bukan URL valid, lanjut sebagai token biasa
  }

  // Toleransi jika yang ter-scan hanya potongan query "token=..."
  if (raw.toLowerCase().includes('token=')) {
    const after = raw.split(/token=/i)[1]
    if (after) return decodeURIComponent(after.split('&')[0])
  }

  return raw
}

export default function ScanPage() {
  const { data: session } = useSession()
  const [token, setToken] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [cameraSupported, setCameraSupported] = useState(false)
  const [cameraError, setCameraError] = useState('')

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const timerRef = useRef(null)

  const search = useCallback(async (rawToken) => {
    const value = extractToken(rawToken)
    if (!value) return

    setToken(value)
    setLoading(true)
    setResult(null)

    try {
      const res = await fetch(`/api/assets/scan?token=${encodeURIComponent(value)}`)
      const data = await res.json()
      setResult(data)
    } catch {
      setResult({ error: 'Gagal memindai. Silakan coba lagi.' })
    } finally {
      setLoading(false)
    }
  }, [])

  // Jika halaman dibuka dari QR (?token=...), langsung cari otomatis.
  useEffect(() => {
    const initial = new URLSearchParams(window.location.search).get('token')
    if (initial) search(initial)
  }, [search])

  const stopCamera = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
    setScanning(false)
  }, [])

  useEffect(() => {
    setMounted(true)
    setCameraSupported(typeof window !== 'undefined' && 'BarcodeDetector' in window)
    return () => stopCamera()
  }, [stopCamera])

  async function startCamera() {
    setCameraError('')

    if (typeof window === 'undefined' || !('BarcodeDetector' in window)) {
      setCameraError('Browser ini tidak mendukung pemindaian kamera. Gunakan input token manual.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })

      streamRef.current = stream
      setScanning(true)

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
    } catch {
      stopCamera()
      setCameraError('Tidak dapat mengakses kamera. Pastikan izin kamera sudah diberikan.')
      return
    }

    let detector
    try {
      detector = new window.BarcodeDetector({ formats: ['qr_code'] })
    } catch {
      stopCamera()
      setCameraError('Format QR tidak didukung browser ini. Gunakan input token manual.')
      return
    }

    const tick = async () => {
      if (!streamRef.current) return
      const video = videoRef.current

      try {
        if (video && video.readyState >= 2) {
          const codes = await detector.detect(video)
          if (codes.length > 0 && codes[0].rawValue) {
            const text = codes[0].rawValue
            stopCamera()
            search(text)
            return
          }
        }
      } catch {
        // Abaikan frame yang gagal, coba frame berikutnya.
      }

      timerRef.current = setTimeout(tick, 250)
    }

    tick()
  }

  const canLoan =
    result &&
    !result.error &&
    session?.user?.role !== 'admin' &&
    result.is_available &&
    ['baik', 'rusak_ringan'].includes(result.condition)

  return (
    <div className={`min-h-screen bg-[#F4F9FC] ${session ? 'lg:pl-64' : ''}`}>
      {session && <Nav user={session.user} />}
      <main className="max-w-xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <h1 className="text-2xl font-bold text-brand-navy mb-2">Scan QR Code</h1>
        <p className="text-sm text-brand-blue/80 mb-6">
          Scan label QR pada aset, atau tempel URL/token QR secara manual untuk melihat datanya.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            search(token)
          }}
          className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-brand-navy mb-1">
              Token / URL QR
            </label>
            <input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Contoh: QR-AST-ELK-001 atau http://.../scan?token=..."
              className={inputClass}
              required
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={loading} className={primaryBtn}>
              {loading ? 'Mencari...' : 'Cari Aset'}
            </button>

            {mounted && cameraSupported && (
              <button
                type="button"
                onClick={scanning ? stopCamera : startCamera}
                className={secondaryBtn}
              >
                {scanning ? 'Hentikan Kamera' : 'Scan dengan Kamera'}
              </button>
            )}
          </div>

          <video
            ref={videoRef}
            muted
            playsInline
            className={`w-full rounded-xl border border-brand-ice bg-black ${scanning ? 'block' : 'hidden'}`}
          />

          {mounted && !cameraSupported && (
            <p className="text-xs text-brand-blue/70">
              Pemindaian kamera tidak didukung browser ini. Gunakan input token manual.
            </p>
          )}
          {cameraError && <p className="text-sm text-red-600">{cameraError}</p>}
        </form>

        {result && (
          <div className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            {result.error ? (
              <p className="text-red-600">{result.error}</p>
            ) : (
              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-semibold text-lg text-brand-navy">{result.name}</p>
                  <p className="font-mono text-xs text-gray-500">{result.asset_code}</p>
                </div>
                <p>
                  <span className="text-gray-500">Kategori:</span> {result.category_name || '-'}
                </p>
                <p>
                  <span className="text-gray-500">Kondisi:</span>{' '}
                  <StatusBadge type="condition" value={result.condition} />
                </p>
                <p>
                  <span className="text-gray-500">Lokasi:</span> {result.location_name || '-'}
                </p>
                <p>
                  <span className="text-gray-500">Ketersediaan:</span>{' '}
                  {result.is_available ? 'Tersedia' : 'Sedang dipinjam / tidak tersedia'}
                </p>

                {!result.is_available && (
                  <p className="text-xs text-amber-600">
                    Aset ini tidak dapat diajukan pinjam sampai dikembalikan.
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-2">
                  <Link href={`/assets/${result.id}`} className={secondaryBtn}>
                    Lihat Detail Aset
                  </Link>
                  {canLoan && (
                    <Link href={`/loans/new?asset=${result.id}`} className={primaryBtn}>
                      Ajukan Pinjam
                    </Link>
                  )}
                  {session?.user?.role !== 'admin' && (
                    <Link
                      href={`/damages/new?asset=${result.id}`}
                      className="inline-flex items-center bg-red-50 text-red-700 font-medium px-4 py-2 rounded-xl hover:bg-red-100 transition-colors border border-red-200"
                    >
                      Laporkan Kerusakan
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  )
}
