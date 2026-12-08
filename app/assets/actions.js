'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import crypto from 'crypto'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { assetSchema, assetMoveSchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'
import { getLabScope, outsideLabScope } from '@/lib/scope'

const WRITE_ROLES = ['admin', 'laboran']

function assetValues(data) {
  return [
    data.asset_code,
    data.name,
    data.category_id ?? null,
    data.location_id ?? null,
    data.brand ?? null,
    data.model ?? null,
    data.serial_number ?? null,
    data.specifications ?? null,
    data.acquisition_date ?? null,
    data.acquisition_cost ?? 0,
    data.residual_value ?? 0,
    data.useful_life_years ?? 5,
    data.condition ?? 'baik',
    data.notes ?? null,
  ]
}

export async function createAsset(formData) {
  const session = await requireRole(WRITE_ROLES)

  const parsed = assetSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/assets/new', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  const labScope = getLabScope(session.user)

  // Laboran dengan lokasi lab hanya boleh menambah aset di lab-nya.
  if (labScope) {
    if (data.location_id && data.location_id !== labScope) {
      redirect(flash('/assets/new', 'error', 'Anda hanya dapat menambahkan aset di lab Anda.'))
    }
    data.location_id = labScope
  }

  const qrToken = `QR-${data.asset_code}-${crypto.randomBytes(4).toString('hex')}`
  const isAvailable = ['baik', 'rusak_ringan'].includes(data.condition ?? 'baik')

  let error = null
  let assetId = null
  try {
    const result = await pool.query(
      `INSERT INTO assets (asset_code, name, category_id, location_id, brand, model,
        serial_number, specifications, acquisition_date, acquisition_cost, residual_value,
        useful_life_years, condition, notes, qr_token, is_available)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
       RETURNING id`,
      [...assetValues(data), qrToken, isAvailable]
    )
    assetId = result.rows[0].id
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/assets/new', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'create',
    entity: 'asset',
    entityId: assetId,
    newValues: {
      asset_code: data.asset_code,
      name: data.name,
      condition: data.condition ?? 'baik',
      location_id: data.location_id ?? null,
    },
  })

  revalidatePath('/assets')
  revalidatePath('/dashboard')
  redirect(flash('/assets', 'success', 'Aset berhasil ditambahkan.'))
}

export async function updateAsset(id, formData) {
  const session = await requireRole(WRITE_ROLES)

  const parsed = assetSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash(`/assets/${id}/edit`, 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  const labScope = getLabScope(session.user)
  let error = null
  let oldCondition = null
  let oldLocationId = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const current = await client.query('SELECT * FROM assets WHERE id = $1', [id])
    if (!current.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else if (outsideLabScope(session.user, current.rows[0].location_id)) {
      error = 'Aset berada di luar lab yang menjadi tanggung jawab Anda.'
    } else if (labScope && data.location_id && data.location_id !== labScope) {
      error = 'Anda hanya dapat memindahkan aset di lab Anda.'
    } else {
      if (labScope) data.location_id = labScope
      const previousLocationId = current.rows[0].location_id
      oldLocationId = previousLocationId
      oldCondition = current.rows[0].condition

      await client.query(
        `UPDATE assets SET asset_code = $1, name = $2, category_id = $3, location_id = $4,
           brand = $5, model = $6, serial_number = $7, specifications = $8,
           acquisition_date = $9, acquisition_cost = $10, residual_value = $11,
           useful_life_years = $12, condition = $13, notes = $14,
           is_available = CASE
             WHEN $13 IN ('rusak_berat', 'hilang', 'dihapuskan') THEN FALSE
             WHEN EXISTS (
               SELECT 1 FROM loans l
               WHERE l.asset_id = $15 AND l.status IN ('diajukan', 'disetujui', 'dipinjam', 'terlambat')
             ) THEN FALSE
             ELSE TRUE
           END,
           updated_at = NOW()
         WHERE id = $15`,
        [...assetValues(data), id]
      )

      if ((data.location_id ?? null) !== previousLocationId) {
        await client.query(
          `INSERT INTO asset_location_history (asset_id, from_location_id, to_location_id, moved_by, reason)
           VALUES ($1, $2, $3, $4, $5)`,
          [id, previousLocationId, data.location_id ?? null, session.user.id, 'Perubahan lokasi melalui edit aset']
        )
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash(`/assets/${id}/edit`, 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'update',
    entity: 'asset',
    entityId: id,
    oldValues: { condition: oldCondition, location_id: oldLocationId },
    newValues: {
      asset_code: data.asset_code,
      name: data.name,
      condition: data.condition ?? 'baik',
      location_id: data.location_id ?? null,
    },
  })

  revalidatePath('/assets')
  revalidatePath(`/assets/${id}`)
  redirect(flash(`/assets/${id}`, 'success', 'Aset berhasil diperbarui.'))
}

export async function moveAsset(id, formData) {
  const session = await requireRole(WRITE_ROLES)

  const parsed = assetMoveSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash(`/assets/${id}`, 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  const labScope = getLabScope(session.user)
  let error = null
  let oldLocationId = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const asset = await client.query(
      'SELECT location_id FROM assets WHERE id = $1 FOR UPDATE',
      [id]
    )

    if (!asset.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else if (outsideLabScope(session.user, asset.rows[0].location_id)) {
      error = 'Aset berada di luar lab yang menjadi tanggung jawab Anda.'
    } else if (labScope && data.location_id !== labScope) {
      error = 'Anda hanya dapat memindahkan aset di lab Anda.'
    } else {
      oldLocationId = asset.rows[0].location_id

      if (oldLocationId === data.location_id) {
        error = 'Lokasi tujuan sama dengan lokasi aset saat ini.'
      } else {
        const location = await client.query(
          'SELECT name FROM locations WHERE id = $1',
          [data.location_id]
        )

        if (!location.rows[0]) {
          error = 'Lokasi tujuan tidak ditemukan.'
        } else {
          await client.query(
            'UPDATE assets SET location_id = $1, updated_at = NOW() WHERE id = $2',
            [data.location_id, id]
          )
          await client.query(
            `INSERT INTO asset_location_history (asset_id, from_location_id, to_location_id, moved_by, reason)
             VALUES ($1, $2, $3, $4, $5)`,
            [id, oldLocationId, data.location_id, session.user.id, data.reason]
          )
        }
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash(`/assets/${id}`, 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'update',
    entity: 'asset',
    entityId: id,
    oldValues: { location_id: oldLocationId },
    newValues: { location_id: data.location_id },
  })

  revalidatePath('/assets')
  revalidatePath(`/assets/${id}`)
  revalidatePath('/locations')
  redirect(flash(`/assets/${id}`, 'success', 'Lokasi aset berhasil dipindahkan.'))
}

export async function deleteAsset(id) {
  const session = await requireRole(['admin'])

  let error = null
  let deletedAsset = null
  try {
    const asset = await pool.query(
      'SELECT asset_code, name FROM assets WHERE id = $1',
      [id]
    )

    if (!asset.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else {
      deletedAsset = asset.rows[0]

      const history = await pool.query(
        `SELECT
           (SELECT COUNT(*) FROM loans WHERE asset_id = $1) AS loans,
           (SELECT COUNT(*) FROM damages WHERE asset_id = $1) AS damages,
           (SELECT COUNT(*) FROM maintenances WHERE asset_id = $1) AS maintenances`,
        [id]
      )

      const row = history.rows[0]
      const hasHistory =
        parseInt(row.loans) > 0 || parseInt(row.damages) > 0 || parseInt(row.maintenances) > 0

      if (hasHistory) {
        error =
          'Aset memiliki riwayat peminjaman/kerusakan/pemeliharaan sehingga tidak boleh dihapus. ' +
          'Ubah kondisi aset menjadi "Dihapuskan" untuk mengarsipkannya.'
      } else {
        const result = await pool.query('DELETE FROM assets WHERE id = $1', [id])
        if (result.rowCount === 0) error = 'Aset tidak ditemukan.'
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/assets/${id}`, 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'delete',
    entity: 'asset',
    entityId: id,
    oldValues: deletedAsset,
  })

  revalidatePath('/assets')
  revalidatePath('/dashboard')
  redirect(flash('/assets', 'success', 'Aset berhasil dihapus.'))
}
