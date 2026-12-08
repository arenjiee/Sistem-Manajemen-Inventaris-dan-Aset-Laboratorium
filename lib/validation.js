import { z } from 'zod'

export const ROLE_VALUES = ['admin', 'kepala_lab', 'laboran', 'peminjam']
export const CONDITION_VALUES = ['baik', 'rusak_ringan', 'rusak_berat', 'hilang', 'dihapuskan']
export const SEVERITY_VALUES = ['ringan', 'sedang', 'berat']
export const MAINTENANCE_TYPE_VALUES = ['preventive', 'corrective']
export const MAINTENANCE_STATUS_VALUES = ['dijadwalkan', 'dalam_proses', 'selesai', 'dibatalkan']

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function emptyToUndefined(value) {
  return value === null || value === undefined || value === '' ? undefined : value
}

const optionalText = (max, label) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(max, `${label} maksimal ${max} karakter`).optional()
  )

const requiredText = (max, label) =>
  z.string({ required_error: `${label} wajib diisi` })
    .trim()
    .min(1, `${label} wajib diisi`)
    .max(max, `${label} maksimal ${max} karakter`)

const optionalUuid = (label) =>
  z.preprocess(emptyToUndefined, z.string().uuid(`${label} tidak valid`).optional())

const optionalNumber = (label) =>
  z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: `${label} harus berupa angka` })
      .finite(`${label} tidak valid`)
      .min(0, `${label} tidak boleh negatif`)
      .optional()
  )

const optionalDate = (label) =>
  z.preprocess(
    emptyToUndefined,
    z.string().regex(DATE_RE, `${label} tidak valid`).optional()
  )

const requiredDate = (label) =>
  z.string({ required_error: `${label} wajib diisi` })
    .regex(DATE_RE, `${label} tidak valid`)

export const assetSchema = z.object({
  asset_code: requiredText(50, 'Kode aset'),
  name: requiredText(200, 'Nama aset'),
  category_id: optionalUuid('Kategori'),
  location_id: optionalUuid('Lokasi'),
  brand: optionalText(100, 'Merk'),
  model: optionalText(100, 'Model'),
  serial_number: optionalText(100, 'Serial number'),
  specifications: optionalText(2000, 'Spesifikasi'),
  acquisition_date: optionalDate('Tanggal perolehan'),
  acquisition_cost: optionalNumber('Harga perolehan'),
  residual_value: optionalNumber('Nilai residu'),
  useful_life_years: z.preprocess(
    emptyToUndefined,
    z.coerce.number({ invalid_type_error: 'Umur manfaat harus berupa angka' })
      .int('Umur manfaat harus bilangan bulat')
      .min(1, 'Umur manfaat minimal 1 tahun')
      .max(100, 'Umur manfaat maksimal 100 tahun')
      .optional()
  ),
  condition: z.enum(CONDITION_VALUES, { message: 'Kondisi tidak valid' }).optional(),
  notes: optionalText(2000, 'Catatan'),
})

export const loanSchema = z
  .object({
    asset_id: z.string({ required_error: 'Aset wajib dipilih' }).uuid('Aset wajib dipilih'),
    loan_date: requiredDate('Tanggal pinjam'),
    expected_return_date: requiredDate('Tanggal kembali'),
    purpose: optionalText(1000, 'Keperluan'),
  })
  .refine((data) => data.expected_return_date >= data.loan_date, {
    message: 'Tanggal kembali tidak boleh sebelum tanggal pinjam',
    path: ['expected_return_date'],
  })

export const loanExtensionSchema = z.object({
  expected_return_date: requiredDate('Tanggal kembali baru'),
})

export const loanReturnSchema = z.object({
  condition: z.enum(CONDITION_VALUES, { message: 'Kondisi tidak valid' }).optional(),
  notes: optionalText(1000, 'Catatan pengembalian'),
})

export const assetMoveSchema = z.object({
  location_id: z.string({ required_error: 'Lokasi wajib dipilih' }).uuid('Lokasi wajib dipilih'),
  reason: requiredText(500, 'Alasan perpindahan'),
})

export const damageSchema = z.object({
  asset_id: z.string({ required_error: 'Aset wajib dipilih' }).uuid('Aset wajib dipilih'),
  severity: z.enum(SEVERITY_VALUES, { message: 'Tingkat kerusakan tidak valid' }),
  description: requiredText(2000, 'Deskripsi kerusakan'),
})

export const damageResolutionSchema = z.object({
  repair_cost: optionalNumber('Biaya perbaikan'),
  resolution_notes: optionalText(2000, 'Catatan penyelesaian'),
})

export const maintenanceSchema = z.object({
  asset_id: z.string({ required_error: 'Aset wajib dipilih' }).uuid('Aset wajib dipilih'),
  assigned_to: optionalUuid('Petugas'),
  type: z.enum(MAINTENANCE_TYPE_VALUES, { message: 'Tipe pemeliharaan tidak valid' }),
  scheduled_date: requiredDate('Tanggal jadwal'),
  description: optionalText(2000, 'Deskripsi'),
})

export const maintenanceUpdateSchema = z.object({
  status: z.enum(MAINTENANCE_STATUS_VALUES, { message: 'Status tidak valid' }),
  cost: optionalNumber('Biaya'),
  notes: optionalText(2000, 'Catatan'),
})

export const categorySchema = z.object({
  name: requiredText(100, 'Nama kategori'),
  description: optionalText(500, 'Deskripsi'),
})

export const locationSchema = z.object({
  name: requiredText(150, 'Nama lokasi'),
  building: optionalText(100, 'Gedung'),
  floor: optionalText(20, 'Lantai'),
  description: optionalText(500, 'Deskripsi'),
})

export const userCreateSchema = z.object({
  name: requiredText(100, 'Nama'),
  email: z.string({ required_error: 'Email wajib diisi' }).trim().email('Format email tidak valid').max(150),
  password: z.string({ required_error: 'Password wajib diisi' }).min(6, 'Password minimal 6 karakter').max(100),
  role: z.enum(ROLE_VALUES, { message: 'Role tidak valid' }),
  phone: optionalText(20, 'Telepon'),
  location_id: optionalUuid('Lokasi'),
})

export const userUpdateSchema = z.object({
  name: requiredText(100, 'Nama'),
  role: z.enum(ROLE_VALUES, { message: 'Role tidak valid' }),
  phone: optionalText(20, 'Telepon'),
  location_id: optionalUuid('Lokasi'),
  password: z.preprocess(
    emptyToUndefined,
    z.string().min(6, 'Password minimal 6 karakter').max(100).optional()
  ),
})
