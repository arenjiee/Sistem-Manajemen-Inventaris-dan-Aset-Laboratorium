import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { notFound } from 'next/navigation'
import pool from '@/lib/db'
import Nav from '@/components/Nav'
import Link from 'next/link'
import Flash from '@/components/Flash'
import SubmitButton from '@/components/SubmitButton'
import { effectiveLoanStatus } from '@/lib/loans'
import StatusBadge from '@/components/StatusBadge'
import { formatDate } from '@/lib/format'
import {
  approveLoan,
  rejectLoan,
  returnLoan,
  markLoanBorrowed,
  cancelLoan,
} from '@/app/loans/actions'

export default async function LoanDetailPage({ params, searchParams }) {
  const session = await getServerSession(authOptions)
  const { id } = await params
  const sp = await searchParams

  const result = await pool.query(`
    SELECT l.*, a.name as asset_name, a.asset_code,
           u.name as borrower_name, ap.name as approver_name
    FROM loans l
    JOIN assets a ON l.asset_id = a.id
    JOIN users u ON l.borrower_id = u.id
    LEFT JOIN users ap ON l.approved_by = ap.id
    WHERE l.id = $1
  `, [id])

  if (result.rows.length === 0) return notFound()
  const loan = result.rows[0]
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
                  <SubmitButton
                    className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 disabled:opacity-50"
                    pendingText="Memproses..."
                  >
                    Tolak
                  </SubmitButton>
                </form>
              </>
            )}

            {loan.status === 'diajukan' && (isOwner || session.user.role === 'admin') && (
              <form action={cancelLoan.bind(null, id)}>
                <SubmitButton
                  className="bg-gray-600 text-white px-4 py-2 rounded-xl hover:bg-gray-700 disabled:opacity-50"
                  pendingText="Memproses..."
                >
                  Batalkan Pengajuan
                </SubmitButton>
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

            {['dipinjam', 'terlambat'].includes(status) && isOperator && (
              <form action={returnLoan.bind(null, id)}>
                <SubmitButton
                  className="bg-brand-blue text-white px-4 py-2 rounded-xl hover:bg-brand-navy disabled:opacity-50"
                  pendingText="Memproses..."
                >
                  Proses Pengembalian
                </SubmitButton>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
