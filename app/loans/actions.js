'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, requireSession, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { loanSchema, loanExtensionSchema, loanReturnSchema } from '@/lib/validation'
import { formatDate } from '@/lib/format'
import { auditLog } from '@/lib/audit'
import { outsideLabScope } from '@/lib/scope'

const ACTIVE_STATUSES = "'diajukan', 'disetujui', 'dipinjam', 'terlambat'"

export async function createLoan(formData) {
  const session = await requireSession()

  if (session.user.role === 'admin') {
    redirect(flash('/loans', 'error', 'Admin tidak dapat mengajukan peminjaman.'))
  }

  const parsed = loanSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/loans/new', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let loanId = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const asset = await client.query(
      'SELECT id, is_available, condition FROM assets WHERE id = $1 FOR UPDATE',
      [data.asset_id]
    )

    if (!asset.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else if (!asset.rows[0].is_available) {
      error = 'Aset sedang tidak tersedia untuk dipinjam.'
    } else if (['rusak_berat', 'hilang', 'dihapuskan'].includes(asset.rows[0].condition)) {
      error = 'Aset dalam kondisi rusak dan tidak dapat dipinjam.'
    } else {
      const active = await client.query(
        `SELECT COUNT(*) FROM loans WHERE asset_id = $1 AND status IN (${ACTIVE_STATUSES})`,
        [data.asset_id]
      )

      if (parseInt(active.rows[0].count) > 0) {
        error = 'Aset masih memiliki pengajuan atau peminjaman aktif.'
      } else {
        const loanResult = await client.query(
          `INSERT INTO loans (asset_id, borrower_id, status, loan_date, expected_return_date, purpose)
           VALUES ($1, $2, 'diajukan', $3, $4, $5)
           RETURNING id`,
          [data.asset_id, session.user.id, data.loan_date, data.expected_return_date, data.purpose ?? null]
        )
        loanId = loanResult.rows[0].id
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash('/loans/new', 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'create',
    entity: 'loan',
    entityId: loanId,
    newValues: {
      asset_id: data.asset_id,
      status: 'diajukan',
      loan_date: data.loan_date,
      expected_return_date: data.expected_return_date,
      purpose: data.purpose ?? null,
    },
  })

  revalidatePath('/loans')
  revalidatePath('/dashboard')
  redirect(flash('/loans', 'success', 'Pengajuan peminjaman berhasil dikirim.'))
}

export async function approveLoan(id) {
  const session = await requireRole(['admin', 'kepala_lab'])

  let error = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const loan = await client.query(
      `SELECT l.status, l.asset_id, a.location_id
       FROM loans l JOIN assets a ON a.id = l.asset_id
       WHERE l.id = $1 FOR UPDATE`,
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (outsideLabScope(session.user, loan.rows[0].location_id)) {
      error = 'Peminjaman ini berada di luar lab yang menjadi tanggung jawab Anda.'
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
    oldValues: { status: 'diajukan' },
    newValues: { status: 'disetujui' },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Peminjaman disetujui.'))
}

export async function rejectLoan(id) {
  const session = await requireRole(['admin', 'kepala_lab'])

  let error = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const loan = await client.query(
      `SELECT l.status, a.location_id
       FROM loans l JOIN assets a ON a.id = l.asset_id
       WHERE l.id = $1 FOR UPDATE`,
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Pengajuan tidak ditemukan.'
    } else if (outsideLabScope(session.user, loan.rows[0].location_id)) {
      error = 'Pengajuan ini berada di luar lab yang menjadi tanggung jawab Anda.'
    } else if (loan.rows[0].status !== 'diajukan') {
      error = 'Hanya pengajuan dengan status "diajukan" yang dapat ditolak.'
    } else {
      await client.query(
        `UPDATE loans SET status = 'ditolak', approved_by = $1, updated_at = NOW() WHERE id = $2`,
        [session.user.id, id]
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
    action: 'reject',
    entity: 'loan',
    entityId: id,
    oldValues: { status: 'diajukan' },
    newValues: { status: 'ditolak' },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Pengajuan peminjaman ditolak.'))
}

export async function markLoanBorrowed(id) {
  const session = await requireRole(['admin', 'laboran'])

  let error = null
  try {
    const loan = await pool.query(
      `SELECT l.status, a.location_id
       FROM loans l JOIN assets a ON a.id = l.asset_id
       WHERE l.id = $1`,
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (outsideLabScope(session.user, loan.rows[0].location_id)) {
      error = 'Peminjaman ini berada di luar lab yang menjadi tanggung jawab Anda.'
    } else {
      const result = await pool.query(
        `UPDATE loans SET status = 'dipinjam', updated_at = NOW()
         WHERE id = $1 AND status = 'disetujui'`,
        [id]
      )
      if (result.rowCount === 0) {
        error = 'Peminjaman tidak ditemukan atau belum disetujui.'
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/loans/${id}`, 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'borrow',
    entity: 'loan',
    entityId: id,
    oldValues: { status: 'disetujui' },
    newValues: { status: 'dipinjam' },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  redirect(flash(`/loans/${id}`, 'success', 'Aset diserahkan, status peminjaman menjadi "dipinjam".'))
}

export async function extendLoan(id, formData) {
  const session = await requireSession()

  const parsed = loanExtensionSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash(`/loans/${id}`, 'error', errorMessage(parsed.error)))
  }

  const newReturnDate = parsed.data.expected_return_date
  let error = null
  let oldReturnDate = null

  try {
    const loan = await pool.query(
      'SELECT borrower_id, status, expected_return_date FROM loans WHERE id = $1',
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (loan.rows[0].borrower_id !== session.user.id) {
      error = 'Anda tidak berhak memperpanjang peminjaman ini.'
    } else if (!['disetujui', 'dipinjam'].includes(loan.rows[0].status)) {
      error =
        'Perpanjangan hanya dapat dilakukan untuk peminjaman yang disetujui atau sedang dipinjam.'
    } else {
      oldReturnDate = formatDate(loan.rows[0].expected_return_date)
      if (newReturnDate <= oldReturnDate) {
        error = 'Tanggal kembali baru harus setelah tanggal kembali saat ini.'
      } else {
        await pool.query(
          'UPDATE loans SET expected_return_date = $1, updated_at = NOW() WHERE id = $2',
          [newReturnDate, id]
        )
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/loans/${id}`, 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'update',
    entity: 'loan',
    entityId: id,
    oldValues: { expected_return_date: oldReturnDate },
    newValues: { expected_return_date: newReturnDate },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Perpanjangan peminjaman berhasil dicatat.'))
}

export async function returnLoan(id, formData) {
  const session = await requireRole(['admin', 'laboran'])

  const parsed = loanReturnSchema.safeParse(formData ? formToObject(formData) : {})
  if (!parsed.success) {
    redirect(flash(`/loans/${id}`, 'error', errorMessage(parsed.error)))
  }

  const input = parsed.data
  let error = null
  let oldCondition = null
  let newCondition = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const loan = await client.query(
      `SELECT l.status, l.asset_id, a.location_id
       FROM loans l JOIN assets a ON a.id = l.asset_id
       WHERE l.id = $1 FOR UPDATE`,
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (outsideLabScope(session.user, loan.rows[0].location_id)) {
      error = 'Peminjaman ini berada di luar lab yang menjadi tanggung jawab Anda.'
    } else if (!['disetujui', 'dipinjam', 'terlambat'].includes(loan.rows[0].status)) {
      error = 'Peminjaman ini tidak sedang berjalan.'
    } else {
      const asset = await client.query(
        'SELECT condition FROM assets WHERE id = $1 FOR UPDATE',
        [loan.rows[0].asset_id]
      )

      oldCondition = asset.rows[0]?.condition ?? null
      newCondition = input.condition ?? oldCondition ?? 'baik'

      await client.query(
        `UPDATE loans SET status = 'dikembalikan', actual_return_date = CURRENT_DATE,
           notes = COALESCE($2, notes), updated_at = NOW()
         WHERE id = $1`,
        [id, input.notes ?? null]
      )
      await client.query(
        `UPDATE assets SET condition = $2::asset_condition,
           is_available = CASE
             WHEN $2::text IN ('baik', 'rusak_ringan') THEN TRUE
             ELSE FALSE
           END,
           updated_at = NOW()
         WHERE id = $1`,
        [loan.rows[0].asset_id, newCondition]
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
    oldValues: { status: 'dipinjam', condition: oldCondition },
    newValues: { status: 'dikembalikan', condition: newCondition },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Pengembalian aset berhasil dicatat.'))
}

export async function cancelLoan(id) {
  const session = await requireSession()

  let error = null
  let previousStatus = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const loan = await client.query(
      'SELECT borrower_id, status, asset_id FROM loans WHERE id = $1 FOR UPDATE',
      [id]
    )

    if (!loan.rows[0]) {
      error = 'Peminjaman tidak ditemukan.'
    } else if (!['diajukan', 'disetujui'].includes(loan.rows[0].status)) {
      error = 'Hanya pengajuan yang belum diserahkan yang dapat dibatalkan.'
    } else if (loan.rows[0].borrower_id !== session.user.id && session.user.role !== 'admin') {
      error = 'Anda tidak berhak membatalkan pengajuan ini.'
    } else {
      previousStatus = loan.rows[0].status

      await client.query(
        `UPDATE loans SET status = 'dibatalkan', updated_at = NOW() WHERE id = $1`,
        [id]
      )

      if (previousStatus === 'disetujui') {
        await client.query(
          `UPDATE assets SET is_available = CASE
             WHEN condition IN ('baik', 'rusak_ringan') THEN TRUE
             ELSE FALSE
           END, updated_at = NOW()
           WHERE id = $1`,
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
    action: 'cancel',
    entity: 'loan',
    entityId: id,
    oldValues: { status: previousStatus },
    newValues: { status: 'dibatalkan' },
  })

  revalidatePath('/loans')
  revalidatePath(`/loans/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/loans/${id}`, 'success', 'Pengajuan peminjaman dibatalkan.'))
}
