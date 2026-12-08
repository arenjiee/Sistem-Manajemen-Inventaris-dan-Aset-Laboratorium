'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { maintenanceSchema, maintenanceUpdateSchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'
import { outsideLabScope } from '@/lib/scope'

const WRITE_ROLES = ['admin', 'laboran']

export async function createMaintenance(formData) {
  const session = await requireRole(WRITE_ROLES)

  const parsed = maintenanceSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/maintenance/new', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let maintenanceId = null

  try {
    const asset = await pool.query(
      'SELECT location_id FROM assets WHERE id = $1',
      [data.asset_id]
    )

    if (!asset.rows[0]) {
      error = 'Aset tidak ditemukan.'
    } else if (outsideLabScope(session.user, asset.rows[0].location_id)) {
      error = 'Aset berada di luar lab yang menjadi tanggung jawab Anda.'
    } else {
      const result = await pool.query(
        `INSERT INTO maintenances (asset_id, assigned_to, type, scheduled_date, description)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [data.asset_id, data.assigned_to ?? null, data.type, data.scheduled_date, data.description ?? null]
      )
      maintenanceId = result.rows[0].id
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/maintenance/new', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'maintain',
    entity: 'maintenance',
    entityId: maintenanceId,
    newValues: {
      asset_id: data.asset_id,
      type: data.type,
      status: 'dijadwalkan',
      scheduled_date: data.scheduled_date,
      description: data.description ?? null,
    },
  })

  revalidatePath('/maintenance')
  revalidatePath('/dashboard')
  redirect(flash('/maintenance', 'success', 'Jadwal pemeliharaan berhasil ditambahkan.'))
}

export async function updateMaintenanceStatus(id, formData) {
  const session = await requireRole(WRITE_ROLES)

  const parsed = maintenanceUpdateSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash(`/maintenance/${id}`, 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let oldStatus = null

  try {
    const current = await pool.query(
      `SELECT m.status, a.location_id
       FROM maintenances m JOIN assets a ON a.id = m.asset_id
       WHERE m.id = $1`,
      [id]
    )

    if (!current.rows[0]) {
      error = 'Data pemeliharaan tidak ditemukan.'
    } else if (outsideLabScope(session.user, current.rows[0].location_id)) {
      error = 'Pemeliharaan ini berada di luar lab yang menjadi tanggung jawab Anda.'
    } else {
      oldStatus = current.rows[0].status

      const result = await pool.query(
        `UPDATE maintenances SET status = $1::maintenance_status,
           cost = $2, notes = $3,
           completed_date = CASE
             WHEN $4::text = 'selesai' THEN COALESCE(completed_date, CURRENT_DATE)
             WHEN $4::text IN ('dijadwalkan', 'dalam_proses') THEN NULL
             ELSE completed_date
           END,
           updated_at = NOW()
         WHERE id = $5`,
        [data.status, data.cost ?? null, data.notes ?? null, data.status, id]
      )

      if (result.rowCount === 0) error = 'Data pemeliharaan tidak ditemukan.'
    }
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash(`/maintenance/${id}`, 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'maintain_update',
    entity: 'maintenance',
    entityId: id,
    oldValues: { status: oldStatus },
    newValues: { status: data.status, cost: data.cost ?? null, notes: data.notes ?? null },
  })

  revalidatePath('/maintenance')
  revalidatePath(`/maintenance/${id}`)
  revalidatePath('/dashboard')
  redirect(flash(`/maintenance/${id}`, 'success', 'Status pemeliharaan diperbarui.'))
}
