'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { locationSchema } from '@/lib/validation'

export async function createLocation(formData) {
  const session = await requireRole(['admin', 'laboran'])

  const parsed = locationSchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/locations', 'error', errorMessage(parsed.error)))
  }

  const data = parsed.data
  let error = null
  try {
    await pool.query(
      'INSERT INTO locations (name, building, floor, description) VALUES ($1, $2, $3, $4)',
      [data.name, data.building ?? null, data.floor ?? null, data.description ?? null]
    )
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/locations', 'error', error))

  revalidatePath('/locations')
  revalidatePath('/assets/new')
  redirect(flash('/locations', 'success', 'Lokasi berhasil ditambahkan.'))
}

export async function deleteLocation(id) {
  const session = await requireRole(['admin'])

  let error = null
  try {
    const result = await pool.query('DELETE FROM locations WHERE id = $1', [id])
    if (result.rowCount === 0) error = 'Lokasi tidak ditemukan.'
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/locations', 'error', error))

  revalidatePath('/locations')
  revalidatePath('/assets')
  redirect(flash('/locations', 'success', 'Lokasi berhasil dihapus.'))
}
