// Label tampilan (Bahasa Indonesia) dan warna badge untuk nilai enum database.
// Nilai di database tetap snake_case; hanya tampilan yang diubah.

export const conditionLabels = {
  baik: 'Baik',
  rusak_ringan: 'Rusak Ringan',
  rusak_berat: 'Rusak Berat',
  hilang: 'Hilang',
  dihapuskan: 'Dihapuskan',
}

export const loanStatusLabels = {
  diajukan: 'Diajukan',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  dipinjam: 'Dipinjam',
  dikembalikan: 'Dikembalikan',
  terlambat: 'Terlambat',
}

export const maintenanceStatusLabels = {
  dijadwalkan: 'Dijadwalkan',
  dalam_proses: 'Dalam Proses',
  selesai: 'Selesai',
  dibatalkan: 'Dibatalkan',
}

export const maintenanceTypeLabels = {
  preventive: 'Preventif',
  corrective: 'Korektif',
}

export const severityLabels = {
  ringan: 'Ringan',
  sedang: 'Sedang',
  berat: 'Berat',
}

export const damageStatusLabels = {
  belum: 'Belum Ditangani',
  selesai: 'Selesai',
}

export const roleLabels = {
  admin: 'Admin',
  kepala_lab: 'Kepala Lab',
  laboran: 'Laboran',
  peminjam: 'Peminjam',
}

const GREEN = 'bg-green-100 text-green-700'
const YELLOW = 'bg-yellow-100 text-yellow-800'
const RED = 'bg-red-100 text-red-700'
const BLUE = 'bg-brand-ice/50 text-brand-navy'
const GRAY = 'bg-gray-100 text-gray-700'
const PURPLE = 'bg-purple-100 text-purple-700'

export const badgeTypes = {
  condition: {
    labels: conditionLabels,
    colors: { baik: GREEN, rusak_ringan: YELLOW, rusak_berat: RED, hilang: RED, dihapuskan: GRAY },
  },
  loan: {
    labels: loanStatusLabels,
    colors: {
      diajukan: BLUE,
      disetujui: GREEN,
      ditolak: RED,
      dibatalkan: GRAY,
      dipinjam: YELLOW,
      dikembalikan: GRAY,
      terlambat: RED,
    },
  },
  maintenance: {
    labels: maintenanceStatusLabels,
    colors: { dijadwalkan: BLUE, dalam_proses: YELLOW, selesai: GREEN, dibatalkan: GRAY },
  },
  maintenanceType: {
    labels: maintenanceTypeLabels,
    colors: { preventive: BLUE, corrective: YELLOW },
  },
  severity: {
    labels: severityLabels,
    colors: { ringan: YELLOW, sedang: 'bg-orange-100 text-orange-700', berat: RED },
  },
  damage: {
    labels: damageStatusLabels,
    colors: { belum: RED, selesai: GREEN },
  },
  role: {
    labels: roleLabels,
    colors: { admin: PURPLE, kepala_lab: BLUE, laboran: GREEN, peminjam: GRAY },
  },
}

export function labelOf(type, value) {
  const def = badgeTypes[type]
  if (!def || value == null || value === '') return '-'
  return def.labels[value] || String(value).replace(/_/g, ' ')
}
