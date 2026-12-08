import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import SubmitButton from '@/components/SubmitButton'
import ConfirmSubmitButton from '@/components/ConfirmSubmitButton'
import { effectiveLoanStatus } from '@/lib/loans'
import { getLabScope } from '@/lib/scope'
import StatusBadge from '@/components/StatusBadge'
import { formatDate } from '@/lib/format'
import { inputClass, labelClass } from '@/components/ui'
import {
  approveLoan,
  rejectLoan,
  returnLoan,
  markLoanBorrowed,
  cancelLoan,
  extendLoan,
} from '@/app/loans/actions'

const CONDITION_OPTIONS = [
  ['baik', 'Baik'],
  ['rusak_ringan', 'Rusak Ringan'],
  ['rusak_berat', 'Rusak Berat'],
  ['hilang', 'Hilang'],
  ['dihapuskan', 'Dihapuskan'],
]

function addDays(value, days) {
  const base = new Date(`${formatDate(value)}T00:00:00`)
  base.setDate(base.getDate() + days)
  return formatDate(base)
}

export default async function LoanDetailPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const sp = await searchParams

  const result = await pool.query(`
    SELECT l.*, a.name as asset_name, a.asset_code, a.condition as asset_condition,
           a.location_id as asset_location_id,
           u.name as borrower_name, ap.name as approver_name
    FROM loans l
    JOIN assets a ON l.asset_id = a.id
    JOIN users u ON l.borrower_id = u.id
    LEFT JOIN users ap ON l.approved_by = ap.id
    WHERE l.id = $1
  `, [id])

  if (result.rows.length === 0) return notFound()
  const loan = result.rows[0]

  // Peminjam hanya boleh melihat peminjamannya sendiri;
  // kepala lab / laboran hanya untuk aset di lab-nya.
  const labId = getLabScope(session.user)
  if (labId && loan.asset_location_id !== labId) return notFound()
  if (session.user.role === 'peminjam' && loan.borrower_id !== session.user.id) return notFound()

  const status = effectiveLoanStatus(loan)

  const isManager = ['admin', 'kepala_lab'].includes(session.user.role)
  const isOperator = ['admin', 'laboran'].includes(session.user.role)
  const isOwner = loan.borrower_id === session.user.id

  return (
    <div className="min-h-screen bg-[#F4F9FC] lg:pl-64">
      <Nav user={session.user} />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 pt-16 pb-8 lg:py-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-brand-navy">Detail Peminjaman</h1>
          <Link href="/loans" className="text-brand-blue hover:underline">← Kembali</Link>
        </div>

        <Flash error={sp?.error} success={sp?.success} />

        <div className="bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6 space-y-3 text-sm">
          <p><span className="text-gray-500">Aset:</span> {loan.asset_name} ({loan.asset_code})</p>
          <p><span className="text-gray-500">Peminjam:</span> {loan.borrower_name}</p>
          <p>
            <span className="text-gray-500">Status:</span>{' '}
            <StatusBadge type="loan" value={status} />
          </p>
          <p><span className="text-gray-500">Tanggal Pinjam:</span> {formatDate(loan.loan_date)}</p>
          <p><span className="text-gray-500">Tanggal Kembali (Rencana):</span> {formatDate(loan.expected_return_date)}</p>
          <p><span className="text-gray-500">Tanggal Kembali (Aktual):</span> {formatDate(loan.actual_return_date)}</p>
          <p><span className="text-gray-500">Disetujui Oleh:</span> {loan.approver_name || '-'}</p>
          <p><span className="text-gray-500">Keperluan:</span> {loan.purpose || '-'}</p>
          {loan.notes && <p><span className="text-gray-500">Catatan:</span> {loan.notes}</p>}

          <div className="flex flex-wrap gap-2 pt-4">
            {loan.status === 'diajukan' && isManager && (
              <>
                <form action={approveLoan.bind(null, id)}>
                  <SubmitButton
                    className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 disabled:opacity-50"
                    pendingText="Memproses..."
                  >
                    Setujui
                  </SubmitButton>
                </form>
                <form action={rejectLoan.bind(null, id)}>
                  <ConfirmSubmitButton
                    message="Tolak pengajuan peminjaman ini?"
                    confirmText="Ya, tolak"
                    className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 disabled:opacity-50"
                    pendingText="Memproses..."
                  >
                    Tolak
                  </ConfirmSubmitButton>
                </form>
              </>
            )}

            {['diajukan', 'disetujui'].includes(loan.status) &&
              (isOwner || session.user.role === 'admin') && (
                <form action={cancelLoan.bind(null, id)}>
                  <ConfirmSubmitButton
                    message="Batalkan peminjaman ini?"
                    confirmText="Ya, batalkan"
                    className="bg-gray-600 text-white px-4 py-2 rounded-xl hover:bg-gray-700 disabled:opacity-50"
                    pendingText="Memproses..."
                  >
                    Batalkan Peminjaman
                  </ConfirmSubmitButton>
                </form>
              )}

            {loan.status === 'disetujui' && isOperator && (
              <form action={markLoanBorrowed.bind(null, id)}>
                <SubmitButton
                  className="bg-brand-blue text-white px-4 py-2 rounded-xl hover:bg-brand-navy disabled:opacity-50"
                  pendingText="Memproses..."
                >
                  Serahkan Aset
                </SubmitButton>
              </form>
            )}
          </div>
        </div>

        {['disetujui', 'dipinjam'].includes(loan.status) &&
          (isOwner || session.user.role === 'admin') && (
            <div className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
              <h2 className="font-semibold text-lg text-brand-navy mb-1">Perpanjang Peminjaman</h2>
              <p className="text-sm text-gray-500 mb-4">
                Tanggal kembali saat ini: <strong>{formatDate(loan.expected_return_date)}</strong>.
                Pilih tanggal baru setelah tanggal tersebut.
              </p>
              <form action={extendLoan.bind(null, id)} className="flex flex-col sm:flex-row sm:items-end gap-3">
                <div className="flex-1">
                  <label htmlFor="expected_return_date" className={labelClass}>
                    Tanggal Kembali Baru *
                  </label>
                  <input
                    id="expected_return_date"
                    name="expected_return_date"
                    type="date"
                    required
                    min={addDays(loan.expected_return_date, 1)}
                    defaultValue={addDays(loan.expected_return_date, 7)}
                    className={inputClass}
                  />
                </div>
                <SubmitButton pendingText="Menyimpan...">Simpan Perpanjangan</SubmitButton>
              </form>
            </div>
          )}

        {['dipinjam', 'terlambat'].includes(status) && isOperator && (
          <div className="mt-6 bg-white rounded-xl border border-brand-ice/60 shadow-sm p-6">
            <h2 className="font-semibold text-lg text-brand-navy mb-1">Proses Pengembalian</h2>
            <p className="text-sm text-gray-500 mb-4">
              Perbarui kondisi aset saat dikembalikan. Aset dengan kondisi baik atau rusak ringan
              akan otomatis tersedia kembali.
            </p>
            <form action={returnLoan.bind(null, id)} className="space-y-4">
              <div>
                <label htmlFor="condition" className={labelClass}>
                  Kondisi Aset Saat Kembali *
                </label>
                <select
                  id="condition"
                  name="condition"
                  required
                  defaultValue={loan.asset_condition || 'baik'}
                  className={inputClass}
                >
                  {CONDITION_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="notes" className={labelClass}>
                  Catatan Pengembalian
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows={3}
                  maxLength={1000}
                  placeholder="Opsional, misalnya kelengkapan aksesoris atau catatan kerusakan."
                  className={inputClass}
                />
              </div>
              <SubmitButton pendingText="Memproses...">Proses Pengembalian</SubmitButton>
            </form>
          </div>
        )}
      </main>
    </div>
  )
}
