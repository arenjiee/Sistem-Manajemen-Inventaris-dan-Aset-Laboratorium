import { formatDate, todayString } from '@/lib/format'

export const loanStatusColors = {
  diajukan: 'bg-blue-100 text-blue-700',
  disetujui: 'bg-green-100 text-green-700',
  ditolak: 'bg-red-100 text-red-700',
  dibatalkan: 'bg-gray-100 text-gray-700',
  dipinjam: 'bg-yellow-100 text-yellow-700',
  dikembalikan: 'bg-gray-100 text-gray-700',
  terlambat: 'bg-red-100 text-red-700',
}

export function effectiveLoanStatus(loan) {
  if (
    loan.status === 'dipinjam' &&
    loan.expected_return_date &&
    formatDate(loan.expected_return_date) < todayString()
  ) {
    return 'terlambat'
  }
  return loan.status
}
