'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import pool from '@/lib/db'
import { requireRole, formToObject, flash, errorMessage } from '@/lib/action-utils'
import { categorySchema } from '@/lib/validation'
import { auditLog } from '@/lib/audit'

export async function createCategory(formData) {
  const session = await requireRole(['admin', 'laboran'])

  const parsed = categorySchema.safeParse(formToObject(formData))
  if (!parsed.success) {
    redirect(flash('/categories', 'error', errorMessage(parsed.error)))
  }

  let error = null
  let categoryId = null
  try {
    const result = await pool.query(
      'INSERT INTO categories (name, description) VALUES ($1, $2) RETURNING id',
      [parsed.data.name, parsed.data.description ?? null]
    )
    categoryId = result.rows[0].id
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/categories', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'category',
    entity: 'category',
    entityId: categoryId,
    newValues: { name: parsed.data.name, description: parsed.data.description ?? null },
  })

  revalidatePath('/categories')
  revalidatePath('/assets/new')
  redirect(flash('/categories', 'success', 'Kategori berhasil ditambahkan.'))
}

export async function deleteCategory(id) {
  const session = await requireRole(['admin'])

  let error = null
  let deletedCategory = null
  try {
    const existing = await pool.query('SELECT name FROM categories WHERE id = $1', [id])
    deletedCategory = existing.rows[0] ?? null

    const result = await pool.query('DELETE FROM categories WHERE id = $1', [id])
    if (result.rowCount === 0) error = 'Kategori tidak ditemukan.'
  } catch (err) {
    error = errorMessage(err)
  }

  if (error) redirect(flash('/categories', 'error', error))

  await auditLog({
    userId: session.user.id,
    action: 'delete',
    entity: 'category',
    entityId: id,
    oldValues: deletedCategory,
  })

  revalidatePath('/categories')
  revalidatePath('/assets')
  redirect(flash('/categories', 'success', 'Kategori berhasil dihapus.'))
}
