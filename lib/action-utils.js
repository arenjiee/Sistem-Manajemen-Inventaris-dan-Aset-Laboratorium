import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { ZodError } from 'zod'

/**
 * Ambil session, redirect ke login bila belum masuk.
 */
export async function requireSession() {
  const session = await getServerSession(authOptions)
  if (!session) redirect('/login')
  return session
}

/**
 * Ambil session dan pastikan role diizinkan.
 */
export async function requireRole(roles) {
  const session = await requireSession()
  if (roles && !roles.includes(session.user.role)) {
    redirect('/dashboard?error=' + encodeURIComponent('Anda tidak memiliki akses untuk aksi tersebut.'))
  }
  return session
}

/**
 * Bangun URL dengan pesan flash (error/success).
 */
export function flash(path, type, message) {
  const params = new URLSearchParams()
  params.set(type, message)
  return `${path}?${params.toString()}`
}

/**
 * Ubah FormData menjadi objek biasa.
 * String kosong dijadikan null agar mudah divalidasi zod.
 */
export function formToObject(formData) {
  const data = {}
  for (const [key, value] of formData.entries()) {
    if (typeof value === 'string') {
      const trimmed = value.trim()
      if (trimmed === '') {
        data[key] = null
      } else if (key.toLowerCase().includes('password')) {
        // Jangan ubah password yang diketik pengguna
        data[key] = value
      } else {
        data[key] = trimmed
      }
    } else {
      data[key] = value
    }
  }
  return data
}

/**
 * Pesan error yang ramah untuk pengguna.
 */
export function errorMessage(error) {
  if (error instanceof ZodError) {
    return error.issues[0]?.message || 'Data tidak valid.'
  }

  const code = error?.code
  const constraint = error?.constraint || ''

  if (code === '23505') {
    if (constraint.includes('email')) return 'Email sudah terdaftar.'
    if (constraint.includes('asset_code')) return 'Kode aset sudah digunakan.'
    if (constraint.includes('qr_token')) return 'Token QR sudah digunakan.'
    if (constraint.includes('categories')) return 'Nama kategori sudah ada.'
    if (constraint.includes('locations')) return 'Nama lokasi sudah ada.'
    return 'Data sudah ada (duplikat).'
  }

  if (code === '23503') return 'Data terkait tidak ditemukan atau masih digunakan.'
  if (code === '22P02') return 'Format data tidak valid.'
  if (code === '23514') return 'Nilai data tidak valid.'

  return error?.message || 'Terjadi kesalahan. Silakan coba lagi.'
}
