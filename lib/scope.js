// Batas akses data berdasarkan role dan lokasi lab user.
//
// - admin            : melihat semua data (tidak dibatasi).
// - kepala_lab/laboran: dibatasi ke aset pada lokasi lab yang ditugaskan.
//   Bila belum punya lokasi (location_id null), kembali melihat semua data.
// - peminjam         : pembatasan dilakukan terpisah (hanya peminjaman miliknya).
//
// Nilai balik: UUID lokasi sebagai batas, atau null bila tidak dibatasi.
export function getLabScope(user) {
  const role = user?.role
  if (role === 'admin') return null
  if ((role === 'kepala_lab' || role === 'laboran') && user?.location_id) {
    return user.location_id
  }
  return null
}

// True bila user dibatasi lab dan lokasi data berada di luar lab-nya.
export function outsideLabScope(user, locationId) {
  const scope = getLabScope(user)
  return scope !== null && locationId !== scope
}
