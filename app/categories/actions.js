'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { categorySchema } from '@/lib/validation'

export async function createCategory(formData) {
  const session = await requireRole(['admin', 'laboran'])

  const parsed = categorySchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/categories', 'error', errorMessage(parsed.error)))
  }

  let error = null
  try {
    await pool.query(
      'INSERT INTO categories (name, description) VALUES ($1, $2)',
      [parsed.data.name, parsed.data.description ?? null]
    )
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/categories', 'error', error))

  revalidatePath('/categories')
  revalidatePath('/assets/new')
  redirect(flash('/categories', 'success', 'Kategori berhasil ditambahkan.'))
}

export async function deleteCategory(id) {
  const session = await requireRole(['admin'])

  let error = null
  try {
    const result = await pool.query('DELETE FROM categories WHERE id = $1', [id])
    if (result.rowCount === 0) error = 'Kategori tidak ditemukan.'
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/categories', 'error', error))

  revalidatePath('/categories')
  revalidatePath('/assets')
  redirect(flash('/categories', 'success', 'Kategori berhasil dihapus.'))
}
