'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, requireSession, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { loanSchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'

const ACTIVE_STATUSES = "'diajukan', 'disetujui', 'dipinjam', 'terlambat'"

export async function createLoan(formData) {
  const session = await requireSession()

  const parsed = loanSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/loans/new', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null

  try {
    const asset = await pool.query(
      'SELECT id, is_available, condition FROM assets WHERE id = $1',
      [data.asset_id]
    )

    if (!asset.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else if (!asset.rows[0].is_available) {
      error = 'Aset sedang tidak tersedia untuk dipinjam.'
    } else if (['rusak_berat', 'hilang', 'dihapuskan'].includes(asset.rows[0].condition)) {
      error = 'Aset dalam kondisi rusak dan tidak dapat dipinjam.'
    } else {
      const active = await pool.query(
        `SELECT COUNT(*) FROM loans WHERE asset_id = $1 AND status IN (${ACTIVE_STATUSES})`,
        [data.asset_id]
      )

      if (parseInt(active.rows[0].count) > 0) {
        error = 'Aset masih memiliki pengajuan atau peminjaman aktif.'
      } else {
        const loanResult = await pool.query(
          `INSERT INTO loans (asset_id, borrower_id, status, loan_date, expected_return_date, purpose)
           VALUES ($1, $2, 'diajukan', $3, $4, $5)
           RETURNING id`,
          [data.asset_id, session.user.id, data.loan_date, data.expected_return_date, data.purpose ?? null]
        )
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/loans/new', 'error', error))

  revalidatePath('/loans')
  revalidatePath('/dashboard')
  await auditLog({
    userId: session.user.id,
    action: 'create',
    entity: 'loan',
    entityId: loanResult.rows[0].id,
    newValues: {
      asset_id: data.asset_id,
      loan_date: data.loan_date,
      expected_return_date: data.expected_return_date,
      purpose: data.purpose,
    },
  })
  redirect(flash('/loans', 'success', 'Pengajuan peminjaman berhasil dikirim.'))
}

export async function approveLoan(id) {
  const session = await requireRole(['admin', 'kepala_lab'])

  let error = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const loan = await client.query(
      'SELECT status, asset_id FROM loans WHERE id = $1 FOR UPDATE',
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (loan.rows[0].status !== 'diajukan') {
      error = 'Hanya pengajuan dengan status "diajukan" yang dapat disetujui.'
    } else {
      const asset = await client.query(
        'SELECT is_available, condition FROM assets WHERE id = $1 FOR UPDATE',
        [loan.rows[0].asset_id]
      )

      if (!asset.rows[0]) {
        error = 'Aset tidak ditemukan.'
      } else if (!asset.rows[0].is_available) {
        error = 'Aset sedang tidak tersedia (kemungkinan sudah dipinjam).'
      } else if (['rusak_berat', 'hilang', 'dihapuskan'].includes(asset.rows[0].condition)) {
        error = 'Aset sedang dalam kondisi tidak layak untuk dipinjam.'
      } else {
        await client.query(
          `UPDATE loans SET status = 'disetujui', approved_by = $1, updated_at = NOW() WHERE id = $2`,
          [session.user.id, id]
        )
        await client.query(
          `UPDATE assets SET is_available = FALSE, updated_at = NOW() WHERE id = $1`,
          [loan.rows[0].asset_id]
        )
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash(`/loans/${id}`, 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'approve',
    entity: 'loan',
    entityId: id,
    newValues: { status: 'disetujui', approved_by: session.user.id },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Peminjaman disetujui.'))
}

export async function rejectLoan(id) {
  const session = await requireRole(['admin', 'kepala_lab'])

  let error = null
  try {
    const result = await pool.query(
      `UPDATE loans SET status = 'ditolak', approved_by = $1, updated_at = NOW()
       WHERE id = $2 AND status = 'diajukan'`,
      [id]
    )
    if (result.rowCount === 0) {
      error = 'Pengajuan tidak ditemukan atau sudah diproses.'
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/loans/${id}`, 'error', error))

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  await auditLog({
    userId: session.user.id,
    action: 'reject',
    entity: 'loan',
    entityId: id,
    newValues: { status: 'ditolak', approved_by: session.user.id },
  })
  redirect(flash(`/loans/${id}`, 'success', 'Pengajuan peminjaman ditolak.'))
}

export async function markLoanBorrowed(id) {
  const session = await requireRole(['admin', 'laboran'])

  let error = null
  try {
    const result = await pool.query(
      `UPDATE loans SET status = 'dipinjam', updated_at = NOW()
       WHERE id = $1 AND status = 'disetujui'`,
      [id]
    )
    if (result.rowCount === 0) {
      error = 'Peminjaman tidak ditemukan atau belum disetujui.'
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/loans/${id}`, 'error', error))

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  await auditLog({
    userId: session.user.id,
    action: 'borrow',
    entity: 'loan',
    entityId: id,
    newValues: { status: 'dipinjam' },
  })
  redirect(flash(`/loans/${id}`, 'success', 'Aset diserahkan, status peminjaman menjadi "dipinjam".'))
}

export async function returnLoan(id) {
  const session = await requireRole(['admin', 'laboran'])

  let error = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const loan = await client.query(
      'SELECT status, asset_id FROM loans WHERE id = $1 FOR UPDATE',
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (!['disetujui', 'dipinjam', 'terlambat'].includes(loan.rows[0].status)) {
      error = 'Peminjaman ini tidak sedang berjalan.'
    } else {
      await client.query(
        `UPDATE loans SET status = 'dikembalikan', actual_return_date = CURRENT_DATE, updated_at = NOW()
         WHERE id = $1`,
        [id]
      )
      await client.query(
        `UPDATE assets SET is_available = CASE
           WHEN condition IN ('baik', 'rusak_ringan') THEN TRUE
           ELSE FALSE
         END, updated_at = NOW()
         WHERE id = $1`,
        [loan.rows[0].asset_id]
      )
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash(`/loans/${id}`, 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'return',
    entity: 'loan',
    entityId: id,
    newValues: { status: 'dikembalikan', actual_return_date: new Date().toISOString().slice(0, 10) },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Pengembalian aset berhasil dicatat.'))
}

export async function cancelLoan(id) {
  const session = await requireSession()

  let error = null
  try {
    const loan = await pool.query('SELECT borrower_id, status FROM loans WHERE id = $1', [id])
    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (loan.rows[0].status !== 'diajukan') {
      error = 'Hanya pengajuan yang belum diproses yang dapat dibatalkan.'
    } else if (loan.rows[0].borrower_id !== session.user.id && session.user.role !== 'admin') {
      error = 'Anda tidak berhak membatalkan pengajuan ini.'
    } else {
      await pool.query(
        `UPDATE loans SET status = 'dibatalkan', updated_at = NOW() WHERE id = $1`,
        [id]
      )
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/loans/${id}`, 'error', error))

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  await auditLog({
    userId: session.user.id,
    action: 'cancel',
    entity: 'loan',
    entityId: id,
    newValues: { status: 'dibatalkan' },
  })
  redirect(flash(`/loans/${id}`, 'success', 'Pengajuan peminjaman dibatalkan.'))
}
