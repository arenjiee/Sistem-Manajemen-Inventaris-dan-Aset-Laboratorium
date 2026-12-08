'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, requireSession, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { damageSchema, damageResolutionSchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'
import { outsideLabScope } from '@/lib/scope'

export async function createDamage(formData) {
  const session = await requireSession()

  if (!['peminjam', 'kepala_lab'].includes(session.user.role)) {
    redirect(flash('/damages', 'error', 'Hanya peminjam dan kepala lab yang dapat melaporkan kerusakan.'))
  }

  const parsed = damageSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/damages/new', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let damageId = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const asset = await client.query(
      'SELECT location_id FROM assets WHERE id = $1',
      [data.asset_id]
    )

    if (!asset.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else if (outsideLabScope(session.user, asset.rows[0].location_id)) {
      error = 'Aset berada di luar lab yang menjadi tanggung jawab Anda.'
    } else {
      const inserted = await client.query(
        `INSERT INTO damages (asset_id, reported_by, severity, description)
         VALUES ($1, $2, $3, $4)
         RETURNING id`,
        [data.asset_id, session.user.id, data.severity, data.description]
      )
      damageId = inserted.rows[0].id

      if (data.severity === 'berat') {
        await client.query(
          `UPDATE assets SET condition = 'rusak_berat', is_available = FALSE, updated_at = NOW()
           WHERE id = $1`,
          [data.asset_id]
        )
      } else {
        await client.query(
          `UPDATE assets SET condition = 'rusak_ringan', updated_at = NOW()
           WHERE id = $1 AND condition = 'baik'`,
          [data.asset_id]
        )
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash('/damages/new', 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'report',
    entity: 'damage',
    entityId: damageId,
    newValues: {
      asset_id: data.asset_id,
      severity: data.severity,
      description: data.description,
    },
  })

  revalidatePath('/damages')
  revalidatePath('/assets')
  revalidatePath('/dashboard')
  redirect(flash('/damages', 'success', 'Laporan kerusakan berhasil dicatat.'))
}

export async function resolveDamage(id, formData) {
  const session = await requireRole(['admin', 'laboran'])

  const parsed = damageResolutionSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash(`/damages/${id}`, 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let resolvedAssetId = null
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const damage = await client.query(
      `SELECT d.asset_id, d.is_resolved, a.location_id
       FROM damages d JOIN assets a ON a.id = d.asset_id
       WHERE d.id = $1 FOR UPDATE`,
      [id]
    )

    if (!damage.rows[0]) {
      error = 'Data kerusakan tidak ditemukan.'
    } else if (outsideLabScope(session.user, damage.rows[0].location_id)) {
      error = 'Kerusakan ini berada di luar lab yang menjadi tanggung jawab Anda.'
    } else if (damage.rows[0].is_resolved) {
      error = 'Kerusakan ini sudah diselesaikan sebelumnya.'
    } else {
      resolvedAssetId = damage.rows[0].asset_id

      await client.query(
        `UPDATE damages SET is_resolved = TRUE, resolved_date = CURRENT_DATE,
           repair_cost = $1, resolution_notes = $2 WHERE id = $3`,
        [data.repair_cost ?? 0, data.resolution_notes ?? null, id]
      )

      const remaining = await client.query(
        'SELECT COUNT(*) FROM damages WHERE asset_id = $1 AND is_resolved = FALSE',
        [damage.rows[0].asset_id]
      )

      if (parseInt(remaining.rows[0].count) === 0) {
        await client.query(
          `UPDATE assets SET condition = 'baik',
             is_available = NOT EXISTS (
               SELECT 1 FROM loans l
               WHERE l.asset_id = $1 AND l.status IN ('diajukan', 'disetujui', 'dipinjam', 'terlambat')
             ),
             updated_at = NOW()
           WHERE id = $1 AND condition IN ('rusak_ringan', 'rusak_berat')`,
          [damage.rows[0].asset_id]
        )
      }
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) {
    await client.query('ROLLBACK').catch(() => {})
    client.release()
    redirect(flash(`/damages/${id}`, 'error', error))
  }

  await client.query('COMMIT')
  client.release()

  await auditLog({
    userId: session.user.id,
    action: 'resolve',
    entity: 'damage',
    entityId: id,
    oldValues: { is_resolved: false, asset_id: resolvedAssetId },
    newValues: {
      is_resolved: true,
      repair_cost: data.repair_cost ?? 0,
      resolution_notes: data.resolution_notes ?? null,
    },
  })

  revalidatePath('/damages')
  revalidatePath(`/damages/${id}`)
  revalidatePath('/assets')
  revalidatePath('/dashboard')
  redirect(flash(`/damages/${id}`, 'success', 'Kerusakan berhasil ditandai selesai.'))
}
