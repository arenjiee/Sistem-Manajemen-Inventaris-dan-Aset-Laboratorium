'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { locationSchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'

export async function createLocation(formData) {
  const session = await requireRole(['admin', 'laboran'])

  const parsed = locationSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/locations', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  let locationId = null
  try {
    const result = await pool.query(
      'INSERT INTO locations (name, building, floor, description) VALUES ($1, $2, $3, $4) RETURNING id',
      [data.name, data.building ?? null, data.floor ?? null, data.description ?? null]
    )
    locationId = result.rows[0].id
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/locations', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'location',
    entity: 'location',
    entityId: locationId,
    newValues: {
      name: data.name,
      building: data.building ?? null,
      floor: data.floor ?? null,
    },
  })

  revalidatePath('/locations')
  revalidatePath('/assets/new')
  redirect(flash('/locations', 'success', 'Lokasi berhasil ditambahkan.'))
}

export async function deleteLocation(id) {
  const session = await requireRole(['admin'])

  let error = null
  let deletedLocation = null
  try {
    const existing = await pool.query('SELECT name, building, floor FROM locations WHERE id = $1', [id])
    deletedLocation = existing.rows[0] ?? null

    const result = await pool.query('DELETE FROM locations WHERE id = $1', [id])
    if (result.rowCount === 0) error = 'Lokasi tidak ditemukan.'
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/locations', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'delete',
    entity: 'location',
    entityId: id,
    oldValues: deletedLocation,
  })

  revalidatePath('/locations')
  revalidatePath('/assets')
  redirect(flash('/locations', 'success', 'Lokasi berhasil dihapus.'))
}
